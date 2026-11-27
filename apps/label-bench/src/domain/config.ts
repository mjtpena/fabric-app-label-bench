/**
 * Domain constants and thresholds for Label Bench (Day 4.2).
 */

/** EU 2% rule: compound ingredients above this percentage of finished weight are expanded into parts. */
export const COMPOUND_EXPAND_PCT = 2;

/** Ingredient specs older than 12 months are flagged for re-verification. */
export const SPEC_STALE_DAYS = 365;

/** The 14 major food allergens (EU Regulation 1169/2011). */
export const ALLERGENS_14 = [
  'gluten',
  'crustaceans',
  'eggs',
  'fish',
  'peanuts',
  'soy',
  'milk',
  'tree-nuts',
  'celery',
  'mustard',
  'sesame',
  'sulphites',
  'lupin',
  'molluscs',
] as const;

export type AllergenCode = (typeof ALLERGENS_14)[number];

export const ALLERGEN_LABELS: Record<AllergenCode, string> = {
  gluten: 'Gluten',
  crustaceans: 'Crustaceans',
  eggs: 'Eggs',
  fish: 'Fish',
  peanuts: 'Peanuts',
  soy: 'Soy',
  milk: 'Milk',
  'tree-nuts': 'Tree nuts',
  celery: 'Celery',
  mustard: 'Mustard',
  sesame: 'Sesame',
  sulphites: 'Sulphites',
  lupin: 'Lupin',
  molluscs: 'Molluscs',
};

/** Maps free-from claim tokens to the allergen codes that block them. */
export const CLAIM_ALLERGENS: Record<string, AllergenCode[]> = {
  'nut-free': ['tree-nuts', 'peanuts'],
  vegan: ['milk', 'eggs', 'fish', 'crustaceans', 'molluscs'],
  'gluten-free': ['gluten'],
  'dairy-free': ['milk'],
  'egg-free': ['eggs'],
  'sesame-free': ['sesame'],
};
