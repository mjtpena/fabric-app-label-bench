import { useMemo } from 'react';

import { useThemeColors } from '@x10/shared/ui';

import { ALLERGEN_LABELS, type AllergenCode } from '../domain/config';
import type { CarryOverHit } from '../domain/labels';
import type { Product, Run, Station } from '../model';

export type MapLens = 'allergen' | 'carryover' | 'claims' | 'approval' | 'load';

interface ThreadMapProps {
  stations: Station[];
  products: Product[];
  runs: Run[];
  day: string;
  lens: MapLens;
  allergenFilter: AllergenCode | 'all';
  selectedProductId: string | null;
  onSelectProduct: (id: string) => void;
  ownAllergensByProduct: Record<string, AllergenCode[]>;
  carriedByProduct: Record<string, AllergenCode[]>;
  mayContainByProduct: Record<string, AllergenCode[]>;
  blockedClaimByProduct: Record<string, boolean>;
  stationDust: Record<string, { allergens: AllergenCode[]; uncleanedCount: number }>;
  hits: CarryOverHit[];
}

const THREAD_COLORS = [
  '#d95d47', // coral
  '#3b7a9e', // steel blue
  '#c98c2e', // ochre
  '#7c5ea6', // plum
  '#4e8a7a', // sage-teal
  '#b5637a', // rosewood
];

export function ThreadMap({
  stations,
  products,
  runs,
  day,
  lens,
  allergenFilter,
  selectedProductId,
  onSelectProduct,
  ownAllergensByProduct,
  carriedByProduct,
  mayContainByProduct,
  blockedClaimByProduct,
  stationDust,
}: ThreadMapProps) {
  const colors = useThemeColors();
  const accent = colors.accent[8] ?? '#d95d47';
  const textMain = colors.dark ? '#f4efe6' : '#1f1a14';
  const textMuted = colors.muted;
  const worktopBg = colors.dark ? '#18171a' : '#f2efe9';
  const worktopStroke = colors.dark ? '#2d2b31' : '#dcd6cb';
  const steelFill = colors.dark ? '#25262b' : '#e6e8ec';
  const steelStroke = colors.dark ? '#44464f' : '#adb3bd';

  const stationById = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations]);
  const dayRuns = useMemo(
    () => runs.filter((r) => r.day.slice(0, 10) === day.slice(0, 10)),
    [runs, day],
  );

  // Build ordered station route per product
  const routes = useMemo(() => {
    const byProd = new Map<string, Run[]>();
    for (const r of dayRuns) {
      const arr = byProd.get(r.productId) ?? [];
      arr.push(r);
      byProd.set(r.productId, arr);
    }
    const out: { product: Product; points: { x: number; y: number; run: Run }[]; color: string }[] = [];
    let idx = 0;
    for (const p of products) {
      const pRuns = byProd.get(p.id);
      if (!pRuns || pRuns.length === 0) continue;
      // Order by station x (flow through kitchen) then seq
      const sorted = [...pRuns].sort((a, b) => {
        const sa = stationById.get(a.stationId);
        const sb = stationById.get(b.stationId);
        return (sa?.x ?? 0) - (sb?.x ?? 0) || a.seq - b.seq;
      });
      const offsetY = ((idx % 3) - 1) * 9;
      const points = sorted
        .map((r) => {
          const st = stationById.get(r.stationId);
          return st ? { x: st.x, y: st.y + offsetY, run: r } : null;
        })
        .filter((pt): pt is { x: number; y: number; run: Run } => pt !== null);

      out.push({ product: p, points, color: THREAD_COLORS[idx % THREAD_COLORS.length]! });
      idx += 1;
    }
    return out;
  }, [dayRuns, products, stationById]);

  const stationLoad = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of dayRuns) counts[r.stationId] = (counts[r.stationId] ?? 0) + 1;
    return counts;
  }, [dayRuns]);

  const selectedProduct = products.find((p) => p.id === selectedProductId) ?? routes[0]?.product ?? products[0] ?? null;

  const threadOpacity = (p: Product): number => {
    if (selectedProductId && selectedProductId !== p.id) return 0.28;
    if (lens === 'allergen' && allergenFilter !== 'all') {
      const own = ownAllergensByProduct[p.id] ?? [];
      const car = carriedByProduct[p.id] ?? [];
      return own.includes(allergenFilter) || car.includes(allergenFilter) ? 1 : 0.14;
    }
    if (lens === 'carryover') {
      return (carriedByProduct[p.id]?.length ?? 0) > 0 ? 1 : 0.22;
    }
    if (lens === 'claims') {
      return blockedClaimByProduct[p.id] ? 1 : 0.25;
    }
    return 0.9;
  };

  const renderStationShape = (st: Station) => {
    const load = stationLoad[st.id] ?? 0;
    const dust = stationDust[st.id];
    const hasDust = (dust?.allergens.length ?? 0) > 0;
    const isDry = st.cleaning === 'dry-only';

    const dustRadius = hasDust ? 44 + (dust?.uncleanedCount ?? 0) * 10 + (isDry ? 8 : 0) : 0;

    return (
      <g key={st.id} transform={`translate(${st.x}, ${st.y})`}>
        {/* Soft flour-dust carry-over cloud */}
        {hasDust && (
          <circle
            r={dustRadius}
            fill="url(#dust-cloud)"
            opacity={lens === 'carryover' || lens === 'allergen' ? 0.95 : 0.65}
            data-testid={`dust-cloud-${st.id}`}
          />
        )}

        {/* Station equipment silhouette by kind */}
        {st.kind === 'mixer' && (
          <>
            <circle r="30" fill={steelFill} stroke={steelStroke} strokeWidth="2" />
            <circle r="16" fill="none" stroke={steelStroke} strokeWidth="1.2" strokeDasharray="3 2" />
            <circle r="4" fill={steelStroke} />
          </>
        )}
        {st.kind === 'bench' && (
          <>
            <rect x="-48" y="-26" width="96" height="52" rx="6" fill={steelFill} stroke={steelStroke} strokeWidth="2" />
            <line x1="-40" y1="-16" x2="40" y2="-16" stroke={colors.dark ? '#ffffff14' : '#ffffffaa'} strokeWidth="2" />
          </>
        )}
        {st.kind === 'oven' && (
          <>
            <rect x="-44" y="-28" width="88" height="56" rx="5" fill={steelFill} stroke={steelStroke} strokeWidth="2" />
            <line x1="-30" y1="18" x2="30" y2="18" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
            <rect x="-32" y="-16" width="64" height="24" rx="2" fill="none" stroke={steelStroke} strokeWidth="1.2" />
          </>
        )}
        {st.kind === 'rack' && (
          <>
            <rect x="-36" y="-28" width="72" height="56" rx="4" fill={steelFill} stroke={steelStroke} strokeWidth="1.8" />
            {[-14, 0, 14].map((ry) => (
              <line key={ry} x1="-28" y1={ry} x2="28" y2={ry} stroke={steelStroke} strokeWidth="1.2" />
            ))}
          </>
        )}
        {st.kind === 'packing' && (
          <>
            <rect x="-42" y="-34" width="84" height="68" rx="6" fill={steelFill} stroke={steelStroke} strokeWidth="2" />
            <rect x="-18" y="-14" width="36" height="28" rx="2" fill="none" stroke={accent} strokeWidth="1.3" strokeDasharray="3 2" />
          </>
        )}

        {/* Station label */}
        <text y="46" textAnchor="middle" fontSize="11" fontWeight="600" fill={textMain}>
          {st.name}
        </text>
        <text y="60" textAnchor="middle" fontSize="9.5" fontFamily="var(--font-mono, monospace)" fill={textMuted}>
          {isDry ? 'DRY-ONLY' : 'WET CLEAN'}
          {lens === 'load' ? ` · ${load} runs` : ''}
        </text>
      </g>
    );
  };

  return (
    <div className="relative h-full w-full flex items-center justify-center select-none overflow-hidden">
      <svg
        viewBox="0 0 960 440"
        className="w-full h-full max-w-[980px] max-h-[480px]"
        role="img"
        aria-label={`Kitchen cross-contact thread map for ${day}`}
      >
        <defs>
          <radialGradient id="dust-cloud" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity={colors.dark ? 0.42 : 0.34} />
            <stop offset="65%" stopColor={accent} stopOpacity={colors.dark ? 0.16 : 0.14} />
            <stop offset="100%" stopColor={accent} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Stone worktop floor plan */}
        <rect x="24" y="24" width="912" height="392" rx="18" fill={worktopBg} stroke={worktopStroke} strokeWidth="1.5" />

        {/* Subtle zone dividers */}
        {[235, 440, 625, 775].map((x) => (
          <line
            key={x}
            x1={x}
            y1="42"
            x2={x}
            y2="398"
            stroke={worktopStroke}
            strokeWidth="1"
            strokeDasharray="4 6"
            opacity="0.7"
          />
        ))}

        {/* Stations */}
        {stations.map(renderStationShape)}

        {/* Product threads pinned through stations */}
        {routes.map(({ product, points, color }) => {
          if (points.length === 0) return null;
          const d = points
            .map((pt, i) => {
              if (i === 0) return `M ${pt.x} ${pt.y}`;
              const prev = points[i - 1]!;
              const mx = (prev.x + pt.x) / 2;
              return `C ${mx} ${prev.y}, ${mx} ${pt.y}, ${pt.x} ${pt.y}`;
            })
            .join(' ');
          const isSelected = selectedProduct?.id === product.id;
          const isBlocked = blockedClaimByProduct[product.id];
          const strokeCol = lens === 'claims' && isBlocked ? colors.bad : color;

          return (
            <g
              key={product.id}
              onClick={() => onSelectProduct(product.id)}
              className="cursor-pointer"
              opacity={threadOpacity(product)}
              data-testid={`thread-${product.id}`}
            >
              <path
                d={d}
                fill="none"
                stroke={strokeCol}
                strokeWidth={isSelected ? 4 : 2.6}
                strokeLinecap="round"
                strokeDasharray={isBlocked ? '7 4' : undefined}
              />
              {points.map((pt) => (
                <circle
                  key={pt.run.id}
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 5.5 : 4}
                  fill={pt.run.cleanedAfter ? strokeCol : colors.bad}
                  stroke={worktopBg}
                  strokeWidth="1.8"
                />
              ))}
            </g>
          );
        })}

        {/* Margin paper tag for the selected product */}
        {selectedProduct && (
          <g transform="translate(46, 336)" data-testid="paper-tag">
            <rect
              x="0"
              y="0"
              width="420"
              height="66"
              rx="8"
              fill={colors.surface}
              stroke={worktopStroke}
              strokeWidth="1.2"
            />
            <circle cx="16" cy="20" r="4" fill={accent} />
            <text x="30" y="24" fontSize="12.5" fontWeight="700" fill={textMain}>
              {selectedProduct.name}
            </text>
            <text x="30" y="42" fontSize="10.5" fill={textMuted}>
              Contains:{' '}
              {(ownAllergensByProduct[selectedProduct.id] ?? [])
                .map((a) => ALLERGEN_LABELS[a])
                .join(', ') || 'None'}
            </text>
            <text
              x="30"
              y="56"
              fontSize="10.5"
              fontWeight="600"
              fill={(mayContainByProduct[selectedProduct.id]?.length ?? 0) > 0 ? colors.bad : textMuted}
            >
              {(mayContainByProduct[selectedProduct.id]?.length ?? 0) > 0
                ? `May contain: ${mayContainByProduct[selectedProduct.id]!.map((a) => ALLERGEN_LABELS[a]).join(', ')}`
                : 'No cross-contact carry-over on this day'}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
