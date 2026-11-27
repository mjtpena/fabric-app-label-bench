import type { DataStore } from '@x10/shared/data';
import { PermissionError, RuleError } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import {
  limits,
  type Ingredient,
  type IngredientPart,
  type Product,
  type ProductLine,
  type Run,
  type Schema,
  type Station,
} from '../model';
import { carryOver, evaluateClaims, generateLabel, productOwnAllergens } from './labels';

export interface KitchenSnapshot {
  ingredients: Ingredient[];
  parts: IngredientPart[];
  products: Product[];
  lines: ProductLine[];
  stations: Station[];
  runs: Run[];
}

export async function loadKitchen(store: DataStore<Schema>): Promise<KitchenSnapshot> {
  const [ingredients, parts, products, lines, stations, runs] = await Promise.all([
    store.repo('Ingredient').list(),
    store.repo('IngredientPart').list(),
    store.repo('Product').list(),
    store.repo('ProductLine').list(),
    store.repo('Station').list(),
    store.repo('Run').list(),
  ]);
  ingredients.sort((a, b) => a.name.localeCompare(b.name));
  products.sort((a, b) => a.name.localeCompare(b.name));
  runs.sort((a, b) => a.day.localeCompare(b.day) || a.seq - b.seq);
  return { ingredients, parts, products, lines, stations, runs };
}

export async function createProduct(
  store: DataStore<Schema>,
  user: Person,
  input: {
    name: string;
    claims: string;
    producerName: string;
    producerAddress: string;
    bestBefore: string;
  },
): Promise<Product> {
  const name = input.name.trim();
  if (name.length < limits.productName.min || name.length > limits.productName.max) {
    throw new RuleError(`Product name must be ${limits.productName.min}–${limits.productName.max} characters.`);
  }
  return store.repo('Product').create({
    name,
    ownerSub: user.sub,
    ownerName: user.displayName,
    claims: input.claims.trim().slice(0, limits.claims.max),
    status: 'draft',
    approvedBy: null,
    approvedAt: null,
    labelText: null,
    labelHash: null,
    producerName: input.producerName.trim() || null,
    producerAddress: input.producerAddress.trim() || null,
    bestBefore: input.bestBefore || null,
    approvalCleared: false,
  });
}

/** Rule 5: Any edit to a product's lines after approval clears the approval and returns it to draft. */
export async function addProductLine(
  store: DataStore<Schema>,
  user: Person,
  product: Product,
  ingredientId: string,
  grams: number,
): Promise<ProductLine> {
  if (product.ownerSub !== user.sub && !user.isAdmin) {
    throw new PermissionError('You can only edit ingredients on your own products.');
  }
  if (!(grams > 0)) throw new RuleError('Grams must be greater than zero.');

  const line = await store.repo('ProductLine').create({
    productId: product.id,
    ownerSub: product.ownerSub,
    ingredientId,
    grams: Number(grams),
  });

  if (product.status === 'approved') {
    await store.repo('Product').update(product.id, {
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      approvalCleared: true,
    });
  }
  return line;
}

export async function removeProductLine(
  store: DataStore<Schema>,
  user: Person,
  product: Product,
  lineId: string,
): Promise<void> {
  if (product.ownerSub !== user.sub && !user.isAdmin) {
    throw new PermissionError('You can only edit ingredients on your own products.');
  }
  await store.repo('ProductLine').remove(lineId);
  if (product.status === 'approved') {
    await store.repo('Product').update(product.id, {
      status: 'draft',
      approvedBy: null,
      approvedAt: null,
      approvalCleared: true,
    });
  }
}

export async function toggleRunCleaned(
  store: DataStore<Schema>,
  user: Person,
  run: Run,
): Promise<Run> {
  if (run.ownerSub !== user.sub && !user.isAdmin) {
    throw new PermissionError('Only the run owner or Food safety lead can update cleaning status.');
  }
  return store.repo('Run').update(run.id, { cleanedAfter: !run.cleanedAfter });
}

export async function verifyIngredient(
  store: DataStore<Schema>,
  user: Person,
  ingredient: Ingredient,
): Promise<Ingredient> {
  if (!user.isAdmin) {
    throw new PermissionError('Only the Food safety lead can verify ingredient specifications.');
  }
  return store.repo('Ingredient').update(ingredient.id, {
    verifiedAt: new Date().toISOString(),
    verifiedBy: user.displayName,
  });
}

/**
 * Rules 4 & 5: Approve a product label.
 * - Admin only (Food safety lead).
 * - Separation of duties: approver cannot be the product owner.
 * - Blocked if any free-from claim is blocked by own allergens or carry-over on any run day.
 * - Blocked if label is incomplete.
 */
export async function approveProduct(
  store: DataStore<Schema>,
  user: Person,
  snap: KitchenSnapshot,
  product: Product,
): Promise<Product> {
  if (!user.isAdmin) {
    throw new PermissionError('Only the Food safety lead can approve labels.');
  }
  if (product.ownerSub === user.sub) {
    throw new PermissionError('A product owner cannot approve their own label.');
  }

  const ownByProduct: Record<string, ReturnType<typeof productOwnAllergens>> = {};
  for (const p of snap.products) {
    ownByProduct[p.id] = productOwnAllergens(p.id, snap.lines, snap.ingredients, snap.parts);
  }

  // Check carry-over across all days this product runs
  const days = Array.from(new Set(snap.runs.filter((r) => r.productId === product.id).map((r) => r.day.slice(0, 10))));
  const carriedSet = new Set<ReturnType<typeof productOwnAllergens>[number]>();
  for (const d of days) {
    const co = carryOver(snap.runs, snap.stations, ownByProduct, d);
    for (const a of co.carriedByProduct[product.id] ?? []) carriedSet.add(a);
  }
  const carried = Array.from(carriedSet);
  const own = ownByProduct[product.id] ?? [];
  const mayContain = carried.filter((a) => !own.includes(a));

  const claims = evaluateClaims(product, own, carried);
  const blocked = claims.filter((c) => c.blocked);
  if (blocked.length > 0) {
    throw new RuleError(
      `Cannot approve while free-from claim is blocked: ${blocked.map((b) => `${b.claim} (${b.blockedBy.join(', ')})`).join('; ')}.`,
    );
  }

  const label = generateLabel(product, snap.lines, snap.ingredients, snap.parts, mayContain);
  if (!label.isComplete) {
    throw new RuleError(`Label is incomplete: missing ${label.missingFields.join(', ')}.`);
  }

  return store.repo('Product').update(product.id, {
    status: 'approved',
    approvedBy: user.displayName,
    approvedAt: new Date().toISOString(),
    labelText: label.fullText.slice(0, 1500),
    approvalCleared: false,
  });
}
