import { useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AdminOnly, AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  InlineError,
  PageHeader,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { ALLERGEN_LABELS, type AllergenCode } from '../domain/config';
import { ingredientAllergens, isSpecStale } from '../domain/labels';
import { loadKitchen, verifyIngredient } from '../domain/store';
import type { Schema } from '../model';

export function PantrySpecPage() {
  const { store, me } = useApp<Schema>();
  const kitchen = useAsync(() => loadKitchen(store), [store]);
  const [err, setErr] = useState<string | null>(null);

  return (
    <AppShell>
      <PageHeader title="Pantry spec" />

      {err && <InlineError error={err} className="mb-4" />}

      <DataState state={kitchen}>
        {(snap) => (
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>Ingredient</Th>
                  <Th>Type</Th>
                  <Th>Allergens</Th>
                  <Th>Supplier spec</Th>
                  <Th>Verified</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {snap.ingredients.map((ing) => {
                  const algs = ingredientAllergens(ing, snap.parts);
                  const stale = isSpecStale(ing.verifiedAt, new Date());
                  const parts = snap.parts.filter((p) => p.ingredientId === ing.id);
                  return (
                    <Tr key={ing.id}>
                      <Td>
                        <div className="font-medium">{ing.name}</div>
                        {ing.compound && parts.length > 0 && (
                          <div className="text-xs text-muted">
                            {parts.map((p) => `${p.partName} (${p.pct}%)`).join(', ')}
                          </div>
                        )}
                      </Td>
                      <Td>
                        <Badge tone={ing.compound ? 'info' : 'neutral'}>
                          {ing.compound ? 'Compound' : 'Single'}
                        </Badge>
                      </Td>
                      <Td className="text-xs">
                        {algs.length > 0 ? algs.map((a) => ALLERGEN_LABELS[a as AllergenCode]).join(', ') : 'None'}
                      </Td>
                      <Td className="font-mono text-xs">{ing.supplierSpec ?? '—'}</Td>
                      <Td>
                        <Badge tone={stale ? 'warn' : 'ok'}>
                          {stale ? 'Stale (>12m)' : ing.verifiedAt?.slice(0, 10) ?? 'Verified'}
                        </Badge>
                      </Td>
                      <Td numeric>
                        <AdminOnly>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () => {
                              setErr(null);
                              try {
                                await verifyIngredient(store, me, ing);
                                kitchen.reload();
                              } catch (e) {
                                setErr(e instanceof Error ? e.message : 'Could not verify.');
                              }
                            }}
                          >
                            Verify
                          </Button>
                        </AdminOnly>
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          </TableWrap>
        )}
      </DataState>
    </AppShell>
  );
}
