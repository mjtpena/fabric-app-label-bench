import { useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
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

import type { AllergenCode } from '../domain/config';
import { carryOver, evaluateClaims, productOwnAllergens } from '../domain/labels';
import { approveProduct, loadKitchen } from '../domain/store';
import type { Schema } from '../model';
import { useKitchenSelection } from '../state/useKitchenState';

export function SignOffDeskPage() {
  const { store, me } = useApp<Schema>();
  const kitchen = useAsync(() => loadKitchen(store), [store]);
  const sel = useKitchenSelection();
  const [err, setErr] = useState<string | null>(null);

  const data = kitchen.data;
  const activeDay = sel.day ?? data?.runs[0]?.day.slice(0, 10) ?? '';

  const ownByProd = useMemo(() => {
    const map: Record<string, AllergenCode[]> = {};
    if (!data) return map;
    for (const p of data.products) {
      map[p.id] = productOwnAllergens(p.id, data.lines, data.ingredients, data.parts);
    }
    return map;
  }, [data]);

  const co = useMemo(() => {
    if (!data || !activeDay) return { carriedByProduct: {}, mayContainByProduct: {}, hits: [], stationDust: {} };
    return carryOver(data.runs, data.stations, ownByProd, activeDay);
  }, [data, activeDay, ownByProd]);

  return (
    <AppShell>
      <PageHeader title="Sign-off desk" />

      {err && <InlineError error={err} className="mb-4" />}

      <DataState state={kitchen}>
        {(snap) => (
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <Th>Product</Th>
                  <Th>Owner</Th>
                  <Th>Claims</Th>
                  <Th>Status</Th>
                  <Th>Approved by</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {snap.products.map((p) => {
                  const evals = evaluateClaims(p, ownByProd[p.id] ?? [], co.carriedByProduct[p.id] ?? []);
                  const blocked = evals.some((e) => e.blocked);
                  const isOwn = p.ownerSub === me.sub;
                  return (
                    <Tr key={p.id}>
                      <Td className="font-medium">{p.name}</Td>
                      <Td>{p.ownerName}</Td>
                      <Td>
                        {p.claims ? (
                          <Badge tone={blocked ? 'bad' : 'ok'}>
                            {p.claims} {blocked ? '(blocked)' : ''}
                          </Badge>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </Td>
                      <Td>
                        <Badge tone={p.status === 'approved' ? 'ok' : p.status === 'labelled' ? 'info' : 'neutral'}>
                          {p.status}
                        </Badge>
                      </Td>
                      <Td className="text-muted text-xs">{p.approvedBy ?? '—'}</Td>
                      <Td numeric>
                        {p.status !== 'approved' && (
                          <Button
                            size="sm"
                            variant="primary"
                            data-testid={`approve-${p.id}`}
                            onClick={async () => {
                              setErr(null);
                              try {
                                await approveProduct(store, me, snap, p);
                                kitchen.reload();
                              } catch (e) {
                                setErr(e instanceof Error ? e.message : 'Approval blocked.');
                              }
                            }}
                          >
                            {isOwn ? 'Approve (own)' : 'Approve'}
                          </Button>
                        )}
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
