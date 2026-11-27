import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAsync, usePolling } from '@x10/shared/lib';
import { AppShell, useApp } from '@x10/shared/runtime';
import {
  Badge,
  Button,
  DataState,
  FloatingPanel,
  Legend,
  LensBar,
  Select,
  StagePage,
  Table,
  TableWrap,
  Td,
  Th,
  TodayPanel,
  Tr,
  ViewAsSwitch,
  ViewToggle,
  useHotkeys,
  type LegendItem,
  type TodayItem,
} from '@x10/shared/ui';

import { ThreadMap, type MapLens } from '../centrepiece/ThreadMap';
import { ALLERGENS_14, ALLERGEN_LABELS, type AllergenCode } from '../domain/config';
import { carryOver, evaluateClaims, isSpecStale, productOwnAllergens } from '../domain/labels';
import { loadKitchen } from '../domain/store';
import type { Schema } from '../model';
import { useKitchenSelection } from '../state/useKitchenState';

const LENSES: { value: MapLens; label: string; key: string }[] = [
  { value: 'allergen', label: 'Allergen', key: '1' },
  { value: 'carryover', label: 'Carry-over', key: '2' },
  { value: 'claims', label: 'Claims', key: '3' },
  { value: 'approval', label: 'Approval', key: '4' },
  { value: 'load', label: 'Station load', key: '5' },
];

const LEGEND_ITEMS: LegendItem[] = [
  { label: 'Product route thread', color: '#d95d47' },
  { label: 'Flour-dust carry-over', color: 'var(--accent-9)' },
  { label: 'Uncleaned run pin', color: 'var(--bad)' },
  { label: 'Blocked free-from claim', color: 'var(--warn)' },
];

export function HomePage() {
  const { store, me } = useApp<Schema>();
  const navigate = useNavigate();
  const kitchen = useAsync(() => loadKitchen(store), [store]);
  const { data, reload } = kitchen;
  usePolling(reload, 5000);

  const sel = useKitchenSelection();
  const [view, setView] = useState<'stage' | 'list'>('stage');
  const [lens, setLens] = useState<MapLens>('carryover');
  const [viewAs, setViewAs] = useState<'lead' | 'baker'>(me.isAdmin ? 'lead' : 'baker');
  const [todayFocus, setTodayFocus] = useState<string | null>(null);

  const days = useMemo(() => {
    const set = new Set((data?.runs ?? []).map((r) => r.day.slice(0, 10)));
    return Array.from(set).sort();
  }, [data?.runs]);

  useEffect(() => {
    if (!sel.day && days.length > 0) {
      // Pick the middle day (today) if 3 days are seeded
      sel.setDay(days[Math.min(1, days.length - 1)]!);
    }
  }, [days, sel]);

  const activeDay = sel.day ?? days[0] ?? '';

  const products = data?.products ?? [];
  const visibleProducts = useMemo(
    () => (viewAs === 'lead' ? products : products.filter((p) => p.ownerSub === me.sub)),
    [products, viewAs, me.sub],
  );

  useEffect(() => {
    if (!sel.productId && products.length > 0) {
      sel.setProductId(products[0]!.id);
    }
  }, [products, sel]);

  const ownAllergensByProduct = useMemo(() => {
    const map: Record<string, AllergenCode[]> = {};
    if (!data) return map;
    for (const p of data.products) {
      map[p.id] = productOwnAllergens(p.id, data.lines, data.ingredients, data.parts);
    }
    return map;
  }, [data]);

  const co = useMemo(() => {
    if (!data || !activeDay) {
      return { carriedByProduct: {}, mayContainByProduct: {}, hits: [], stationDust: {} };
    }
    return carryOver(data.runs, data.stations, ownAllergensByProduct, activeDay);
  }, [data, activeDay, ownAllergensByProduct]);

  const blockedClaimByProduct = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const p of products) {
      const evals = evaluateClaims(p, ownAllergensByProduct[p.id] ?? [], co.carriedByProduct[p.id] ?? []);
      map[p.id] = evals.some((e) => e.blocked);
    }
    return map;
  }, [products, ownAllergensByProduct, co.carriedByProduct]);

  const todayItems = useMemo<TodayItem[]>(() => {
    if (!data) return [];
    const items: TodayItem[] = [];

    for (const p of data.products) {
      if (blockedClaimByProduct[p.id]) {
        items.push({
          id: `blocked:${p.id}`,
          title: p.name,
          meta: `Free-from claim blocked (${p.claims})`,
          severity: 'bad',
        });
      }
    }

    const cleared = data.products.find((p) => p.approvalCleared);
    if (cleared) {
      items.push({
        id: `cleared:${cleared.id}`,
        title: cleared.name,
        meta: 'Approval cleared by recipe change',
        severity: 'warn',
      });
    }

    const awaiting = data.products.find((p) => p.status === 'labelled' && !blockedClaimByProduct[p.id]);
    if (awaiting) {
      items.push({
        id: `awaiting:${awaiting.id}`,
        title: awaiting.name,
        meta: 'Label awaiting Food safety sign-off',
        severity: 'info',
      });
    }

    const staleCount = data.ingredients.filter((i) => isSpecStale(i.verifiedAt, new Date())).length;
    if (staleCount > 0) {
      items.push({
        id: 'stale:pantry',
        title: `${staleCount} ingredient specs stale`,
        meta: 'Not verified in 12 months',
        severity: 'warn',
      });
    }

    return items.slice(0, 5);
  }, [data, blockedClaimByProduct]);

  const handleTodaySelect = (item: TodayItem) => {
    setTodayFocus(item.id);
    const [kind, id] = item.id.split(':');
    if (kind === 'stale') {
      navigate('/pantry');
      return;
    }
    if (id) {
      sel.setProductId(id);
      if (kind === 'blocked') setLens('claims');
    }
  };

  useHotkeys({
    '1': () => setLens('allergen'),
    '2': () => setLens('carryover'),
    '3': () => setLens('claims'),
    '4': () => setLens('approval'),
    '5': () => setLens('load'),
    v: () => setViewAs((p) => (p === 'lead' ? 'baker' : 'lead')),
  });

  const activeProduct = products.find((p) => p.id === sel.productId) ?? products[0] ?? null;

  const stageContent = (
    <DataState state={kitchen} isEmpty={() => products.length === 0}>
      {(snap) => (
        <div className="relative h-full w-full flex flex-col">
          <div className="px-4 pt-14 sm:pt-[104px] flex flex-wrap items-center gap-2 w-[calc(100%-var(--side-w,0px))]">
            <div className="w-36">
              <Select aria-label="Run day" value={activeDay} onChange={(e) => sel.setDay(e.target.value)}>
                {days.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            </div>
            <div className="w-44">
              <Select
                aria-label="Filter allergen"
                value={sel.allergenFilter}
                onChange={(e) => {
                  sel.setAllergenFilter(e.target.value as AllergenCode | 'all');
                  if (e.target.value !== 'all') setLens('allergen');
                }}
              >
                <option value="all">All 14 allergens</option>
                {ALLERGENS_14.map((a) => (
                  <option key={a} value={a}>
                    {ALLERGEN_LABELS[a]}
                  </option>
                ))}
              </Select>
            </div>
            <Button size="sm" variant="secondary" onClick={() => navigate('/press')}>
              Label press
            </Button>
            <Button size="sm" variant="ghost" onClick={() => navigate('/matrix')}>
              Contact matrix
            </Button>
          </div>

          {activeProduct && blockedClaimByProduct[activeProduct.id] && (
            <div className="px-4 pt-2 w-[calc(100%-var(--side-w,0px))]">
              <FloatingPanel className="px-3 py-1.5 inline-flex items-center gap-2 text-xs" data-testid="blocked-claim-banner">
                <Badge tone="bad">Claim blocked</Badge>
                <span className="text-muted">
                  {activeProduct.name} ({activeProduct.claims}) has cross-contact carry-over on {activeDay}.
                </span>
              </FloatingPanel>
            </div>
          )}

          <div className="flex-1 min-h-0 w-[calc(100%-var(--side-w,0px))]">
            <ThreadMap
              stations={snap.stations}
              products={visibleProducts}
              runs={snap.runs}
              day={activeDay}
              lens={lens}
              allergenFilter={sel.allergenFilter}
              selectedProductId={sel.productId}
              onSelectProduct={(id) => sel.setProductId(id)}
              ownAllergensByProduct={ownAllergensByProduct}
              carriedByProduct={co.carriedByProduct}
              mayContainByProduct={co.mayContainByProduct}
              blockedClaimByProduct={blockedClaimByProduct}
              stationDust={co.stationDust}
              hits={co.hits}
            />
          </div>
        </div>
      )}
    </DataState>
  );

  const listContent = (
    <div className="space-y-6 p-4 max-w-5xl mx-auto">
      <h2 className="text-base font-semibold">Label register ({activeDay})</h2>
      <TableWrap>
        <Table>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>Owner</Th>
              <Th>Claims</Th>
              <Th>May contain</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {visibleProducts.map((p) => {
              const may = co.mayContainByProduct[p.id] ?? [];
              const blocked = blockedClaimByProduct[p.id];
              return (
                <Tr
                  key={p.id}
                  className="cursor-pointer"
                  onClick={() => {
                    sel.setProductId(p.id);
                    setView('stage');
                  }}
                >
                  <Td className="font-medium">{p.name}</Td>
                  <Td>{p.ownerName}</Td>
                  <Td>
                    {p.claims ? (
                      <Badge tone={blocked ? 'bad' : 'ok'}>{p.claims}</Badge>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </Td>
                  <Td className="text-xs">
                    {may.length > 0 ? may.map((a) => ALLERGEN_LABELS[a]).join(', ') : 'None'}
                  </Td>
                  <Td>
                    <Badge tone={p.status === 'approved' ? 'ok' : p.status === 'labelled' ? 'info' : 'neutral'}>
                      {p.status}
                    </Badge>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </TableWrap>
    </div>
  );

  return (
    <AppShell immersive>
      <StagePage
        label="Kitchen thread map"
        view={view}
        title={activeProduct?.name ?? 'Label Bench'}
        meta={`${co.hits.length} carry-over paths on ${activeDay}`}
        breadcrumb={[
          {
            label: 'Kitchen',
            onClick: () => {
              sel.setAllergenFilter('all');
              setLens('carryover');
            },
          },
        ]}
        topRight={<ViewToggle value={view} onChange={setView} stageLabel="Map" glass={view === 'stage'} />}
        lenses={<LensBar lenses={LENSES} value={lens} onChange={setLens} />}
        legend={<Legend title="Map key" items={LEGEND_ITEMS} collapsible />}
        bottomRight={
          <ViewAsSwitch
            options={[
              { value: 'lead', label: 'Safety lead' },
              { value: 'baker', label: 'Baker' },
            ]}
            value={viewAs}
            onChange={setViewAs}
          />
        }
        side={<TodayPanel bare items={todayItems} activeId={todayFocus ?? undefined} onSelect={handleTodaySelect} />}
        sideCount={todayItems.length}
        stage={stageContent}
        list={listContent}
      />
    </AppShell>
  );
}
