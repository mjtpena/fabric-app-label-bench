import type { Ingredient, IngredientPart, Product, ProductLine, Run, Station } from '../model';
import {
  ALLERGENS_14,
  ALLERGEN_LABELS,
  CLAIM_ALLERGENS,
  COMPOUND_EXPAND_PCT,
  SPEC_STALE_DAYS,
  type AllergenCode,
} from './config';

export function parseCodes(raw: string | null | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function parseAllergens(raw: string | null | undefined): AllergenCode[] {
  const valid = new Set<string>(ALLERGENS_14);
  return parseCodes(raw).filter((c): c is AllergenCode => valid.has(c));
}

export function ingredientAllergens(
  ingredient: Ingredient,
  parts: IngredientPart[],
): AllergenCode[] {
  const set = new Set<AllergenCode>(parseAllergens(ingredient.allergens));
  if (ingredient.compound) {
    for (const p of parts) {
      if (p.ingredientId === ingredient.id) {
        for (const a of parseAllergens(p.allergens)) set.add(a);
      }
    }
  }
  return ALLERGENS_14.filter((a) => set.has(a));
}

export function productOwnAllergens(
  productId: string,
  lines: ProductLine[],
  ingredients: Ingredient[],
  parts: IngredientPart[],
): AllergenCode[] {
  const ingById = new Map(ingredients.map((i) => [i.id, i]));
  const set = new Set<AllergenCode>();
  for (const line of lines) {
    if (line.productId !== productId) continue;
    const ing = ingById.get(line.ingredientId);
    if (!ing) continue;
    for (const a of ingredientAllergens(ing, parts)) set.add(a);
  }
  return ALLERGENS_14.filter((a) => set.has(a));
}

export interface CarryOverHit {
  stationId: string;
  stationName: string;
  fromProductId: string;
  toProductId: string;
  allergens: AllergenCode[];
  reason: 'uncleaned' | 'dry-only';
}

/**
 * Rule 3: Pure cross-contact carry-over calculation at each station on a given day.
 * An allergen from an earlier run reaches subsequent runs if the earlier run was not
 * `cleanedAfter`, or if the station is `dry-only` (flour dust and powders persist).
 */
export function carryOver(
  runs: Run[],
  stations: Station[],
  ownAllergensByProduct: Record<string, AllergenCode[]>,
  day: string,
): {
  carriedByProduct: Record<string, AllergenCode[]>;
  mayContainByProduct: Record<string, AllergenCode[]>;
  hits: CarryOverHit[];
  stationDust: Record<string, { allergens: AllergenCode[]; uncleanedCount: number }>;
} {
  const stationById = new Map(stations.map((s) => [s.id, s]));
  const dayRuns = runs.filter((r) => r.day.slice(0, 10) === day.slice(0, 10));

  const byStation = new Map<string, Run[]>();
  for (const r of dayRuns) {
    const arr = byStation.get(r.stationId) ?? [];
    arr.push(r);
    byStation.set(r.stationId, arr);
  }

  const carriedSets = new Map<string, Set<AllergenCode>>();
  const hits: CarryOverHit[] = [];
  const stationDust: Record<string, { allergens: AllergenCode[]; uncleanedCount: number }> = {};

  for (const [stationId, stRuns] of byStation.entries()) {
    const station = stationById.get(stationId);
    if (!station) continue;
    const sorted = [...stRuns].sort((a, b) => a.seq - b.seq);

    // Track active lingering allergens at this station: allergen -> source productId + reason
    const lingering = new Map<AllergenCode, { fromProductId: string; reason: 'uncleaned' | 'dry-only' }>();
    const dustSet = new Set<AllergenCode>();
    let uncleanedCount = 0;

    for (const run of sorted) {
      if (lingering.size > 0) {
        const carriedHere: AllergenCode[] = [];
        let firstSource = '';
        let firstReason: 'uncleaned' | 'dry-only' = 'uncleaned';

        for (const [alg, meta] of lingering.entries()) {
          if (meta.fromProductId === run.productId) continue;
          carriedHere.push(alg);
          if (!firstSource) {
            firstSource = meta.fromProductId;
            firstReason = meta.reason;
          }
          let set = carriedSets.get(run.productId);
          if (!set) {
            set = new Set();
            carriedSets.set(run.productId, set);
          }
          set.add(alg);
        }

        if (carriedHere.length > 0) {
          hits.push({
            stationId,
            stationName: station.name,
            fromProductId: firstSource,
            toProductId: run.productId,
            allergens: ALLERGENS_14.filter((a) => carriedHere.includes(a)),
            reason: firstReason,
          });
        }
      }

      const runAllergens = ownAllergensByProduct[run.productId] ?? [];
      const persists = !run.cleanedAfter || station.cleaning === 'dry-only';
      if (persists && runAllergens.length > 0) {
        if (!run.cleanedAfter) uncleanedCount += 1;
        const reason: 'uncleaned' | 'dry-only' = station.cleaning === 'dry-only' ? 'dry-only' : 'uncleaned';
        for (const a of runAllergens) {
          lingering.set(a, { fromProductId: run.productId, reason });
          dustSet.add(a);
        }
      } else if (run.cleanedAfter && station.cleaning === 'wet') {
        lingering.clear();
      }
    }

    stationDust[stationId] = {
      allergens: ALLERGENS_14.filter((a) => dustSet.has(a)),
      uncleanedCount,
    };
  }

  const carriedByProduct: Record<string, AllergenCode[]> = {};
  const mayContainByProduct: Record<string, AllergenCode[]> = {};

  for (const [pid, set] of carriedSets.entries()) {
    const carried = ALLERGENS_14.filter((a) => set.has(a));
    carriedByProduct[pid] = carried;
    const own = new Set(ownAllergensByProduct[pid] ?? []);
    mayContainByProduct[pid] = carried.filter((a) => !own.has(a));
  }

  return { carriedByProduct, mayContainByProduct, hits, stationDust };
}

/** Rule 4: Evaluate free-from claims against own allergens and cross-contact carry-over. */
export function evaluateClaims(
  product: Product,
  ownAllergens: AllergenCode[],
  carriedAllergens: AllergenCode[],
): { claim: string; blocked: boolean; blockedBy: AllergenCode[] }[] {
  const claims = parseCodes(product.claims);
  const allPresent = new Set<AllergenCode>([...ownAllergens, ...carriedAllergens]);
  return claims.map((claim) => {
    const forbidden = CLAIM_ALLERGENS[claim] ?? [];
    const blockedBy = forbidden.filter((a) => allPresent.has(a));
    return { claim, blocked: blockedBy.length > 0, blockedBy };
  });
}

function emphasizeAllergens(text: string, allergens: AllergenCode[]): string {
  if (allergens.length === 0) return text;
  const keywords: string[] = [];
  for (const a of allergens) {
    if (a === 'gluten') keywords.push('wheat', 'rye', 'barley', 'oats', 'gluten');
    else if (a === 'milk') keywords.push('milk', 'butter', 'cream', 'whey', 'lactose');
    else if (a === 'eggs') keywords.push('egg', 'eggs');
    else if (a === 'tree-nuts') keywords.push('pecan', 'pecans', 'almond', 'almonds', 'hazelnut', 'hazelnuts', 'walnut', 'walnuts', 'pistachio', 'tree-nuts');
    else if (a === 'peanuts') keywords.push('peanut', 'peanuts');
    else if (a === 'soy') keywords.push('soy', 'soya');
    else if (a === 'sesame') keywords.push('sesame');
    else keywords.push(a);
  }
  let out = text;
  let matched = false;
  for (const kw of keywords) {
    const re = new RegExp(`\\b(${kw})\\b`, 'gi');
    if (re.test(out)) {
      out = out.replace(re, '**$1**');
      matched = true;
    }
  }
  if (!matched) {
    const tags = allergens.map((a) => `**${ALLERGEN_LABELS[a]}**`).join(', ');
    return `${text} (${tags})`;
  }
  return out;
}

/**
 * Rules 1, 2, 3, and 5: Generate compliant label text and completeness check.
 */
export function generateLabel(
  product: Product,
  lines: ProductLine[],
  ingredients: Ingredient[],
  parts: IngredientPart[],
  mayContain: AllergenCode[],
): {
  netGrams: number;
  ownAllergens: AllergenCode[];
  ingredientStatement: string;
  mayContainLine: string | null;
  fullText: string;
  missingFields: string[];
  isComplete: boolean;
} {
  const ingById = new Map(ingredients.map((i) => [i.id, i]));
  const productLines = lines
    .filter((l) => l.productId === product.id)
    .sort((a, b) => b.grams - a.grams);

  const netGrams = productLines.reduce((s, l) => s + l.grams, 0);
  const ownAllergens = productOwnAllergens(product.id, productLines, ingredients, parts);
  const nameLower = product.name.toLowerCase();

  const items: string[] = [];
  for (const line of productLines) {
    const ing = ingById.get(line.ingredientId);
    if (!ing) continue;
    const pct = netGrams > 0 ? (line.grams / netGrams) * 100 : 0;
    const ingAlgs = ingredientAllergens(ing, parts);

    // Rule 2: QUID if ingredient name (or its main noun) is named in product name
    const ingTokens = ing.name.toLowerCase().split(/\s+/).filter((t) => t.length >= 4);
    const namedInTitle =
      nameLower.includes(ing.name.toLowerCase()) ||
      ingTokens.some((t) => nameLower.includes(t));
    const quid = namedInTitle ? ` (${Math.round(pct)}%)` : '';

    let entry = emphasizeAllergens(ing.name, ing.compound ? [] : ingAlgs) + quid;

    // Rule 1: EU 2% rule — expand compound ingredients > 2% into parts
    if (ing.compound && pct > COMPOUND_EXPAND_PCT) {
      const ingParts = parts
        .filter((p) => p.ingredientId === ing.id)
        .sort((a, b) => b.pct - a.pct);
      if (ingParts.length > 0) {
        const partText = ingParts
          .map((p) => emphasizeAllergens(p.partName, parseAllergens(p.allergens)))
          .join(', ');
        entry = `${ing.name}${quid} [${partText}]`;
      }
    }

    items.push(entry);
  }

  const ingredientStatement = items.join(', ');
  const mayContainLine =
    mayContain.length > 0
      ? `May contain: ${mayContain.map((a) => `**${ALLERGEN_LABELS[a]}**`).join(', ')}.`
      : null;

  const missingFields: string[] = [];
  if (!product.name.trim()) missingFields.push('Product name');
  if (productLines.length === 0) missingFields.push('Ingredients');
  if (!(netGrams > 0)) missingFields.push('Net quantity');
  if (!product.producerName?.trim()) missingFields.push('Producer name');
  if (!product.producerAddress?.trim()) missingFields.push('Producer address');
  if (!product.bestBefore) missingFields.push('Date mark');

  const linesOut = [
    product.name,
    `Ingredients: ${ingredientStatement}.`,
    ownAllergens.length > 0
      ? `Allergens: ${ownAllergens.map((a) => `**${ALLERGEN_LABELS[a]}**`).join(', ')}.`
      : 'Allergens: None declared in recipe.',
    ...(mayContainLine ? [mayContainLine] : []),
    `Net weight: ${Math.round(netGrams)} g`,
    `Best before: ${product.bestBefore ? product.bestBefore.slice(0, 10) : 'TBD'}`,
    `Producer: ${product.producerName ?? 'TBD'}, ${product.producerAddress ?? 'TBD'}`,
  ];

  return {
    netGrams,
    ownAllergens,
    ingredientStatement,
    mayContainLine,
    fullText: linesOut.join('\n'),
    missingFields,
    isComplete: missingFields.length === 0,
  };
}

export function isSpecStale(verifiedAt: string | null, now: Date): boolean {
  if (!verifiedAt) return true;
  const ageDays = (now.getTime() - new Date(verifiedAt).getTime()) / 86_400_000;
  return ageDays > SPEC_STALE_DAYS;
}
