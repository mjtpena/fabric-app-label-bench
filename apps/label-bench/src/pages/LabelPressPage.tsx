import { useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  Field,
  InlineError,
  Input,
  PageHeader,
  Section,
  Select,
  Stat,
  StatStrip,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { ALLERGEN_LABELS, type AllergenCode } from '../domain/config';
import { carryOver, evaluateClaims, generateLabel, productOwnAllergens } from '../domain/labels';
import { addProductLine, loadKitchen, removeProductLine } from '../domain/store';
import type { Schema } from '../model';
import { useKitchenSelection } from '../state/useKitchenState';

function renderBoldMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={idx} className="font-bold text-fg">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export function LabelPressPage() {
  const { store, me } = useApp<Schema>();
  const kitchen = useAsync(() => loadKitchen(store), [store]);
  const { data, reload } = kitchen;
  const sel = useKitchenSelection();

  const [ingId, setIngId] = useState('');
  const [grams, setGrams] = useState('50');
  const [formErr, setFormErr] = useState<string | null>(null);

  const products = data?.products ?? [];
  const activeProduct = products.find((p) => p.id === sel.productId) ?? products[0] ?? null;

  const ownByProd = useMemo(() => {
    const map: Record<string, AllergenCode[]> = {};
    if (!data) return map;
    for (const p of data.products) {
      map[p.id] = productOwnAllergens(p.id, data.lines, data.ingredients, data.parts);
    }
    return map;
  }, [data]);

  const activeDay = sel.day ?? data?.runs[0]?.day.slice(0, 10) ?? '';
  const co = useMemo(() => {
    if (!data || !activeDay) return { carriedByProduct: {}, mayContainByProduct: {}, hits: [], stationDust: {} };
    return carryOver(data.runs, data.stations, ownByProd, activeDay);
  }, [data, activeDay, ownByProd]);

  const label = useMemo(() => {
    if (!data || !activeProduct) return null;
    const may = co.mayContainByProduct[activeProduct.id] ?? [];
    return generateLabel(activeProduct, data.lines, data.ingredients, data.parts, may);
  }, [data, activeProduct, co.mayContainByProduct]);

  const claimsEval = useMemo(() => {
    if (!activeProduct) return [];
    return evaluateClaims(
      activeProduct,
      ownByProd[activeProduct.id] ?? [],
      co.carriedByProduct[activeProduct.id] ?? [],
    );
  }, [activeProduct, ownByProd, co.carriedByProduct]);

  const handleAddLine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProduct) return;
    const targetIng = ingId || data?.ingredients[0]?.id;
    if (!targetIng) return;
    setFormErr(null);
    try {
      await addProductLine(store, me, activeProduct, targetIng, Number(grams));
      reload();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Could not add ingredient.');
    }
  };

  return (
    <AppShell>
      <PageHeader
        title="Label press"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Product"
              value={activeProduct?.id ?? ''}
              onChange={(e) => sel.setProductId(e.target.value)}
              className="w-56"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Button variant="primary" onClick={() => window.print()}>
              Print A6 label
            </Button>
          </div>
        }
      />

      <DataState state={kitchen} isEmpty={() => !activeProduct}>
        {(snap) => {
          const prod = activeProduct!;
          const pLines = snap.lines.filter((l) => l.productId === prod.id).sort((a, b) => b.grams - a.grams);
          const ingById = new Map(snap.ingredients.map((i) => [i.id, i]));
          return (
            <div className="space-y-6">
              <StatStrip columns={4}>
                <Stat label="Status" value={prod.status} />
                <Stat label="Net weight" value={`${Math.round(label?.netGrams ?? 0)} g`} />
                <Stat label="Own allergens" value={`${label?.ownAllergens.length ?? 0}`} />
                <Stat
                  label="May contain"
                  value={`${(co.mayContainByProduct[prod.id] ?? []).length}`}
                />
              </StatStrip>

              {prod.approvalCleared && (
                <Badge tone="warn">Approval cleared by recipe edit — requires re-approval</Badge>
              )}

              {/* A6 Label Preview */}
              <Section title="A6 Label Preview (EU 2% compound expansion & bold allergens)">
                <div
                  className="border border-border rounded-xl p-5 bg-surface max-w-xl space-y-2 text-sm leading-relaxed"
                  data-testid="a6-label-preview"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-fg">{prod.name}</h3>
                    <div className="flex gap-1.5">
                      {claimsEval.map((c) => (
                        <Badge key={c.claim} tone={c.blocked ? 'bad' : 'ok'}>
                          {c.claim} {c.blocked ? '(blocked)' : ''}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <p className="text-fg">
                    <span className="font-semibold">Ingredients: </span>
                    {renderBoldMarkdown(label?.ingredientStatement ?? '')}.
                  </p>
                  {label?.mayContainLine && (
                    <p className="text-fg" data-testid="may-contain-line">
                      {renderBoldMarkdown(label.mayContainLine)}
                    </p>
                  )}
                  <div className="pt-2 border-t border-border text-xs text-muted flex flex-wrap justify-between gap-2">
                    <span>Net weight: {Math.round(label?.netGrams ?? 0)} g</span>
                    <span>Best before: {prod.bestBefore?.slice(0, 10) ?? 'TBD'}</span>
                    <span>
                      {prod.producerName}, {prod.producerAddress}
                    </span>
                  </div>
                </div>
              </Section>

              <Section title="Recipe lines (editing an approved product returns it to draft)">
                {formErr && <InlineError error={formErr} />}
                <TableWrap>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Ingredient</Th>
                        <Th numeric>Grams</Th>
                        <Th>Allergens</Th>
                        <Th />
                      </tr>
                    </thead>
                    <tbody>
                      {pLines.map((l) => {
                        const ing = ingById.get(l.ingredientId);
                        return (
                          <Tr key={l.id}>
                            <Td className="font-medium">{ing?.name ?? 'Unknown'}</Td>
                            <Td numeric>{l.grams} g</Td>
                            <Td className="text-xs text-muted">
                              {ing?.allergens
                                ? ing.allergens
                                    .split(',')
                                    .map((a) => ALLERGEN_LABELS[a.trim() as AllergenCode] ?? a)
                                    .join(', ')
                                : ing?.compound
                                  ? 'Compound'
                                  : 'None'}
                            </Td>
                            <Td numeric>
                              {(prod.ownerSub === me.sub || me.isAdmin) && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={async () => {
                                    await removeProductLine(store, me, prod, l.id);
                                    reload();
                                  }}
                                >
                                  Remove
                                </Button>
                              )}
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </TableWrap>

                <form onSubmit={handleAddLine} className="mt-4 flex flex-wrap gap-3 items-end">
                  <Field label="Ingredient" htmlFor="add-line-ing" className="w-64">
                    <Select
                      id="add-line-ing"
                      value={ingId || snap.ingredients[0]?.id || ''}
                      onChange={(e) => setIngId(e.target.value)}
                    >
                      {snap.ingredients.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Grams" htmlFor="add-line-grams" className="w-28">
                    <Input
                      id="add-line-grams"
                      type="number"
                      min="1"
                      value={grams}
                      onChange={(e) => setGrams(e.target.value)}
                      required
                    />
                  </Field>
                  <Button type="submit" variant="secondary">
                    Add line
                  </Button>
                </form>
              </Section>
            </div>
          );
        }}
      </DataState>
    </AppShell>
  );
}
