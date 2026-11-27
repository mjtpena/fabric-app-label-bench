import { useMemo, useState } from 'react';

import { useAsync } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  InlineError,
  PageHeader,
  Section,
  Select,
  Table,
  TableWrap,
  Td,
  Th,
  Tr,
} from '@x10/shared/ui';

import { ALLERGEN_LABELS, type AllergenCode } from '../domain/config';
import { carryOver, productOwnAllergens } from '../domain/labels';
import { loadKitchen, toggleRunCleaned } from '../domain/store';
import type { Schema } from '../model';
import { useKitchenSelection } from '../state/useKitchenState';

export function ContactMatrixPage() {
  const { store, me } = useApp<Schema>();
  const kitchen = useAsync(() => loadKitchen(store), [store]);
  const sel = useKitchenSelection();
  const [err, setErr] = useState<string | null>(null);

  const data = kitchen.data;
  const days = useMemo(() => Array.from(new Set((data?.runs ?? []).map((r) => r.day.slice(0, 10)))).sort(), [data?.runs]);
  const activeDay = sel.day ?? days[Math.min(1, days.length - 1)] ?? '';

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
      <PageHeader
        title="Contact matrix"
        actions={
          <Select aria-label="Day" value={activeDay} onChange={(e) => sel.setDay(e.target.value)} className="w-40">
            {days.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        }
      />

      {err && <InlineError error={err} className="mb-4" />}

      <DataState state={kitchen}>
        {(snap) => {
          const prodById = new Map(snap.products.map((p) => [p.id, p]));
          const stById = new Map(snap.stations.map((s) => [s.id, s]));
          const dayRuns = snap.runs.filter((r) => r.day.slice(0, 10) === activeDay);

          return (
            <div className="space-y-6">
              <Section title={`Cross-contact carry-over paths (${co.hits.length})`}>
                <TableWrap>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Station</Th>
                        <Th>From product</Th>
                        <Th>To product</Th>
                        <Th>Carried allergens</Th>
                        <Th>Cause</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {co.hits.map((h, i) => (
                        <Tr key={i}>
                          <Td className="font-medium">{h.stationName}</Td>
                          <Td>{prodById.get(h.fromProductId)?.name ?? h.fromProductId}</Td>
                          <Td>{prodById.get(h.toProductId)?.name ?? h.toProductId}</Td>
                          <Td className="text-xs">
                            {h.allergens.map((a) => ALLERGEN_LABELS[a]).join(', ')}
                          </Td>
                          <Td>
                            <Badge tone="bad">{h.reason}</Badge>
                          </Td>
                        </Tr>
                      ))}
                      {co.hits.length === 0 && (
                        <Tr>
                          <Td colSpan={5} className="text-muted text-center">
                            No cross-contact carry-over on {activeDay}.
                          </Td>
                        </Tr>
                      )}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>

              <Section title={`Station runs on ${activeDay}`}>
                <TableWrap>
                  <Table>
                    <thead>
                      <tr>
                        <Th>Station</Th>
                        <Th>Cleaning</Th>
                        <Th numeric>Seq</Th>
                        <Th>Product</Th>
                        <Th>Cleaned after</Th>
                        <Th />
                      </tr>
                    </thead>
                    <tbody>
                      {dayRuns.map((r) => {
                        const st = stById.get(r.stationId);
                        const prod = prodById.get(r.productId);
                        return (
                          <Tr key={r.id}>
                            <Td className="font-medium">{st?.name ?? r.stationId}</Td>
                            <Td>
                              <Badge tone={st?.cleaning === 'dry-only' ? 'warn' : 'neutral'}>
                                {st?.cleaning ?? 'wet'}
                              </Badge>
                            </Td>
                            <Td numeric>#{r.seq}</Td>
                            <Td>{prod?.name ?? r.productId}</Td>
                            <Td>
                              <Badge tone={r.cleanedAfter ? 'ok' : 'bad'}>
                                {r.cleanedAfter ? 'Cleaned' : 'Not cleaned'}
                              </Badge>
                            </Td>
                            <Td numeric>
                              {(r.ownerSub === me.sub || me.isAdmin) && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={async () => {
                                    setErr(null);
                                    try {
                                      await toggleRunCleaned(store, me, r);
                                      kitchen.reload();
                                    } catch (e) {
                                      setErr(e instanceof Error ? e.message : 'Could not update run.');
                                    }
                                  }}
                                >
                                  {r.cleanedAfter ? 'Mark uncleaned' : 'Mark wet-cleaned'}
                                </Button>
                              )}
                            </Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </TableWrap>
              </Section>
            </div>
          );
        }}
      </DataState>
    </AppShell>
  );
}
