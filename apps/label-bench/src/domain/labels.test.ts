import { describe, expect, it } from 'vitest';

import { createMemoryStore } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import { defs, type Ingredient, type IngredientPart, type Product, type ProductLine, type Run, type Schema, type Station } from '../model';
import { carryOver, evaluateClaims, generateLabel } from './labels';
import { addProductLine, approveProduct, loadKitchen } from './store';

describe('Label Bench pure rules & SoD', () => {
  it('AC1: generates label in weight order with compounds > 2% expanded and allergens in bold', () => {
    const ingredients: Ingredient[] = [
      { id: 'i1', name: 'Wheat flour', allergens: 'gluten', compound: false, supplierSpec: null, verifiedAt: null, verifiedBy: null },
      { id: 'i2', name: 'Dark chocolate chips', allergens: '', compound: true, supplierSpec: null, verifiedAt: null, verifiedBy: null },
      { id: 'i3', name: 'Unsalted butter', allergens: 'milk', compound: false, supplierSpec: null, verifiedAt: null, verifiedBy: null },
      { id: 'i4', name: 'Vanilla extract', allergens: '', compound: true, supplierSpec: null, verifiedAt: null, verifiedBy: null },
    ];
    const parts: IngredientPart[] = [
      { id: 'p1', ingredientId: 'i2', partName: 'cocoa mass', allergens: '', pct: 60 },
      { id: 'p2', ingredientId: 'i2', partName: 'sugar', allergens: '', pct: 39 },
      { id: 'p3', ingredientId: 'i2', partName: 'soy lecithin', allergens: 'soy', pct: 1 },
      { id: 'p4', ingredientId: 'i4', partName: 'vanilla bean', allergens: '', pct: 100 },
    ];
    const product: Product = {
      id: 'prod-1',
      name: 'Dark Chocolate Chip Cookie',
      ownerSub: 'baker-1',
      ownerName: 'Omar Farooq',
      claims: '',
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      labelText: null,
      labelHash: null,
      producerName: 'Fair Community Kitchen',
      producerAddress: '12 Market Lane',
      bestBefore: '2026-12-05',
      approvalCleared: false,
    };
    const lines: ProductLine[] = [
      { id: 'l1', productId: 'prod-1', ownerSub: 'baker-1', ingredientId: 'i1', grams: 300 },
      { id: 'l2', productId: 'prod-1', ownerSub: 'baker-1', ingredientId: 'i3', grams: 150 },
      { id: 'l3', productId: 'prod-1', ownerSub: 'baker-1', ingredientId: 'i2', grams: 120 }, // ~21% -> expanded + QUID
      { id: 'l4', productId: 'prod-1', ownerSub: 'baker-1', ingredientId: 'i4', grams: 5 }, // < 2% -> NOT expanded
    ];

    const label = generateLabel(product, lines, ingredients, parts, []);
    expect(label.isComplete).toBe(true);
    expect(label.ingredientStatement).toBe(
      '**Wheat** flour, Unsalted **butter**, Dark chocolate chips (21%) [cocoa mass, sugar, **soy** lecithin], Vanilla extract',
    );
    expect(label.ownAllergens).toEqual(['gluten', 'soy', 'milk']);
  });

  it('AC2 & AC3: nut-free claim is blocked by carry-over, unblocked by wet-clean, and may-contain excludes own allergens', () => {
    const stations: Station[] = [
      { id: 's1', name: 'Rolling Bench A', kind: 'bench', x: 100, y: 100, cleaning: 'wet' },
    ];
    const own = {
      pecan: ['gluten', 'milk', 'tree-nuts'] as ('gluten' | 'milk' | 'tree-nuts')[],
      nutfree: ['gluten', 'milk'] as ('gluten' | 'milk')[],
    };
    const runsUncleaned: Run[] = [
      { id: 'r1', productId: 'pecan', ownerSub: 'b1', stationId: 's1', day: '2026-11-26', seq: 1, cleanedAfter: false },
      { id: 'r2', productId: 'nutfree', ownerSub: 'b2', stationId: 's1', day: '2026-11-26', seq: 2, cleanedAfter: true },
    ];

    const res1 = carryOver(runsUncleaned, stations, own, '2026-11-26');
    // AC3: gluten & milk are already in nutfree, so mayContain has ONLY tree-nuts
    expect(res1.mayContainByProduct['nutfree']).toEqual(['tree-nuts']);

    const prod: Product = {
      id: 'nutfree',
      name: 'Nut-Free Oat Cookie',
      ownerSub: 'b2',
      ownerName: 'Mei',
      claims: 'nut-free',
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      labelText: null,
      labelHash: null,
      producerName: 'Kitchen',
      producerAddress: '1 Lane',
      bestBefore: '2026-12-01',
      approvalCleared: false,
    };
    expect(evaluateClaims(prod, own.nutfree, res1.carriedByProduct['nutfree'] ?? [])[0]!.blocked).toBe(true);

    // Wet-clean between runs unblocks the claim
    const runsCleaned = runsUncleaned.map((r) => (r.id === 'r1' ? { ...r, cleanedAfter: true } : r));
    const res2 = carryOver(runsCleaned, stations, own, '2026-11-26');
    expect(res2.mayContainByProduct['nutfree']).toBeUndefined();
    expect(evaluateClaims(prod, own.nutfree, res2.carriedByProduct['nutfree'] ?? [])[0]!.blocked).toBe(false);
  });

  it('AC4 & AC5: editing an approved product clears approval, and owner cannot approve own label', async () => {
    const store = createMemoryStore<Schema>(defs);
    const admin: Person = { id: 'p-adm', sub: 'safety-lead', displayName: 'Hannah', email: 'h@x.com', isAdmin: true, createdAt: '2026-01-01T00:00:00Z' };
    const baker: Person = { id: 'p-bak', sub: 'baker-1', displayName: 'Omar', email: 'o@x.com', isAdmin: false, createdAt: '2026-01-01T00:00:00Z' };

    const ing = await store.repo('Ingredient').create({ name: 'Sugar', allergens: '', compound: false, supplierSpec: null, verifiedAt: null, verifiedBy: null });
    const ownProd = await store.repo('Product').create({
      name: 'Hannah Own Loaf',
      ownerSub: admin.sub,
      ownerName: admin.displayName,
      claims: '',
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      labelText: null,
      labelHash: null,
      producerName: 'Kitchen',
      producerAddress: '1 Lane',
      bestBefore: '2026-12-01',
      approvalCleared: false,
    });
    await store.repo('ProductLine').create({ productId: ownProd.id, ownerSub: admin.sub, ingredientId: ing.id, grams: 200 });

    // AC5: Owner (even if admin) cannot approve their own label
    const snap1 = await loadKitchen(store);
    await expect(approveProduct(store, admin, snap1, ownProd)).rejects.toThrow(/cannot approve their own label/i);

    // Baker's product approved by admin, then edited -> returns to draft
    const bakerProd = await store.repo('Product').create({
      name: 'Omar Sugar Biscuit',
      ownerSub: baker.sub,
      ownerName: baker.displayName,
      claims: '',
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      labelText: null,
      labelHash: null,
      producerName: 'Kitchen',
      producerAddress: '1 Lane',
      bestBefore: '2026-12-01',
      approvalCleared: false,
    });
    await store.repo('ProductLine').create({ productId: bakerProd.id, ownerSub: baker.sub, ingredientId: ing.id, grams: 200 });

    const snap2 = await loadKitchen(store);
    const approved = await approveProduct(store, admin, snap2, bakerProd);
    expect(approved.status).toBe('approved');
    expect(approved.approvedBy).toBe('Hannah');

    // AC4: Editing lines clears approval
    await addProductLine(store, baker, approved, ing.id, 50);
    const updated = await store.repo('Product').get(bakerProd.id);
    expect(updated?.status).toBe('draft');
    expect(updated?.approvedBy).toBeNull();
    expect(updated?.approvalCleared).toBe(true);
  });
});
