import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { CleaningKind, ProductStatus, Schema, StationKind } from './model';

interface IngSeed {
  key: string;
  name: string;
  allergens: string;
  compound?: boolean;
  spec?: string;
  stale?: boolean;
  parts?: { partName: string; allergens: string; pct: number }[];
}

const INGREDIENTS: IngSeed[] = [
  { key: 'wheat-flour', name: 'Wheat flour', allergens: 'gluten', spec: 'MILL-WF-01' },
  { key: 'rye-flour', name: 'Rye flour', allergens: 'gluten', spec: 'MILL-RF-02' },
  { key: 'gf-oat-flour', name: 'Certified oat flour', allergens: '', spec: 'OAT-GF-03' },
  { key: 'butter', name: 'Unsalted butter', allergens: 'milk', spec: 'DAIRY-BT-04' },
  { key: 'olive-oil', name: 'Olive oil', allergens: '', spec: 'OIL-EV-05' },
  { key: 'coconut-oil', name: 'Refined coconut oil', allergens: '', spec: 'OIL-CO-06' },
  { key: 'caster-sugar', name: 'Caster sugar', allergens: '', spec: 'SUG-CS-07' },
  { key: 'brown-sugar', name: 'Soft brown sugar', allergens: '', spec: 'SUG-BS-08' },
  { key: 'eggs', name: 'Free-range eggs', allergens: 'eggs', spec: 'FARM-EG-09' },
  { key: 'whole-milk', name: 'Whole milk', allergens: 'milk', spec: 'DAIRY-MK-10' },
  { key: 'oat-milk', name: 'Oat drink', allergens: '', spec: 'PLANT-OM-11' },
  { key: 'pecans', name: 'Toasted pecans', allergens: 'tree-nuts', spec: 'NUT-PC-12' },
  { key: 'almonds', name: 'Flaked almonds', allergens: 'tree-nuts', spec: 'NUT-AL-13' },
  { key: 'hazelnuts', name: 'Roasted hazelnuts', allergens: 'tree-nuts', spec: 'NUT-HZ-14' },
  { key: 'peanuts', name: 'Roasted peanuts', allergens: 'peanuts', spec: 'NUT-PN-15', stale: true },
  { key: 'sesame', name: 'Toasted sesame seeds', allergens: 'sesame', spec: 'SEED-SS-16' },
  { key: 'cocoa', name: 'Dutch cocoa powder', allergens: '', spec: 'COC-DP-17' },
  { key: 'cinnamon', name: 'Ceylon cinnamon', allergens: '', spec: 'SPC-CN-18' },
  { key: 'ginger', name: 'Ground ginger', allergens: '', spec: 'SPC-GN-19' },
  { key: 'sea-salt', name: 'Fine sea salt', allergens: '', spec: 'SLT-FS-20' },
  { key: 'baking-soda', name: 'Sodium bicarbonate', allergens: '', spec: 'LEV-SB-21' },
  { key: 'yeast', name: 'Instant dry yeast', allergens: '', spec: 'LEV-YD-22' },
  { key: 'sultanas', name: 'Golden sultanas', allergens: 'sulphites', spec: 'FRT-SL-23', stale: true },
  { key: 'orange-zest', name: 'Orange zest', allergens: '', spec: 'CIT-OZ-24' },
  // 6 compound ingredients
  {
    key: 'dark-choc',
    name: 'Dark chocolate chips',
    allergens: '',
    compound: true,
    spec: 'CHOC-DC-25',
    parts: [
      { partName: 'cocoa mass', allergens: '', pct: 60 },
      { partName: 'sugar', allergens: '', pct: 39 },
      { partName: 'soy lecithin', allergens: 'soy', pct: 1 },
    ],
  },
  {
    key: 'milk-choc',
    name: 'Milk chocolate chunks',
    allergens: '',
    compound: true,
    spec: 'CHOC-MC-26',
    parts: [
      { partName: 'sugar', allergens: '', pct: 45 },
      { partName: 'whole milk powder', allergens: 'milk', pct: 25 },
      { partName: 'cocoa butter', allergens: '', pct: 29 },
      { partName: 'soy lecithin', allergens: 'soy', pct: 1 },
    ],
  },
  {
    key: 'marzipan',
    name: 'Almond marzipan',
    allergens: '',
    compound: true,
    spec: 'PST-MZ-27',
    parts: [
      { partName: 'blanched almonds', allergens: 'tree-nuts', pct: 52 },
      { partName: 'icing sugar', allergens: '', pct: 46 },
      { partName: 'water', allergens: '', pct: 2 },
    ],
  },
  {
    key: 'praline',
    name: 'Hazelnut praline paste',
    allergens: '',
    compound: true,
    spec: 'PST-PR-28',
    parts: [
      { partName: 'roasted hazelnuts', allergens: 'tree-nuts', pct: 50 },
      { partName: 'caramelised sugar', allergens: '', pct: 49 },
      { partName: 'soy lecithin', allergens: 'soy', pct: 1 },
    ],
  },
  {
    key: 'vegan-spread',
    name: 'Plant baking block',
    allergens: '',
    compound: true,
    spec: 'FAT-VB-29',
    parts: [
      { partName: 'shea oil', allergens: '', pct: 55 },
      { partName: 'rapeseed oil', allergens: '', pct: 35 },
      { partName: 'water', allergens: '', pct: 10 },
    ],
  },
  {
    key: 'baking-powder',
    name: 'Baking powder',
    allergens: '',
    compound: true,
    spec: 'LEV-BP-30',
    parts: [
      { partName: 'cornflour', allergens: '', pct: 50 },
      { partName: 'sodium bicarbonate', allergens: '', pct: 25 },
      { partName: 'cream of tartar', allergens: '', pct: 25 },
    ],
  },
];

const STATIONS: { key: string; name: string; kind: StationKind; x: number; y: number; cleaning: CleaningKind }[] = [
  { key: 'mix-1', name: 'Spiral Mixer 1', kind: 'mixer', x: 130, y: 120, cleaning: 'wet' },
  { key: 'mix-2', name: 'Planetary Mixer 2', kind: 'mixer', x: 130, y: 290, cleaning: 'wet' },
  { key: 'bench-a', name: 'Rolling Bench A', kind: 'bench', x: 340, y: 120, cleaning: 'wet' },
  { key: 'bench-b', name: 'Pastry Bench B', kind: 'bench', x: 340, y: 290, cleaning: 'dry-only' },
  { key: 'oven-1', name: 'Deck Oven 1', kind: 'oven', x: 540, y: 120, cleaning: 'dry-only' },
  { key: 'oven-2', name: 'Convection Oven 2', kind: 'oven', x: 540, y: 290, cleaning: 'dry-only' },
  { key: 'rack-1', name: 'Cooling Rack North', kind: 'rack', x: 710, y: 120, cleaning: 'wet' },
  { key: 'rack-2', name: 'Cooling Rack South', kind: 'rack', x: 710, y: 290, cleaning: 'wet' },
  { key: 'pack-1', name: 'Packing Table', kind: 'packing', x: 840, y: 205, cleaning: 'wet' },
];

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const dayStr = (offsetDays: number) =>
    new Date(ctx.now.getTime() + offsetDays * 86_400_000).toISOString().slice(0, 10);
  const daysAgoIso = (n: number) => new Date(ctx.now.getTime() - n * 86_400_000).toISOString();

  const ingIds: Record<string, string> = {};
  for (const spec of INGREDIENTS) {
    const ing = await store.repo('Ingredient').create({
      name: spec.name,
      allergens: spec.allergens,
      compound: !!spec.compound,
      supplierSpec: spec.spec ?? null,
      verifiedAt: spec.stale ? daysAgoIso(410) : daysAgoIso(45),
      verifiedBy: 'Hannah Lindholm',
    });
    ingIds[spec.key] = ing.id;
    for (const p of spec.parts ?? []) {
      await store.repo('IngredientPart').create({
        ingredientId: ing.id,
        partName: p.partName,
        allergens: p.allergens,
        pct: p.pct,
      });
    }
  }

  const stIds: Record<string, string> = {};
  for (const s of STATIONS) {
    const st = await store.repo('Station').create({
      name: s.name,
      kind: s.kind,
      x: s.x,
      y: s.y,
      cleaning: s.cleaning,
    });
    stIds[s.key] = st.id;
  }

  const prodSpecs: {
    key: string;
    name: string;
    ownerSub: string;
    ownerName: string;
    claims: string;
    status: ProductStatus;
    approvedBy?: string;
    approvalCleared?: boolean;
    lines: [string, number][];
  }[] = [
    {
      key: 'pecan-shortbread',
      name: 'Pecan Butter Shortbread',
      ownerSub: 'baker-1',
      ownerName: 'Omar Farooq',
      claims: '',
      status: 'approved',
      approvedBy: 'Hannah Lindholm',
      lines: [['wheat-flour', 280], ['butter', 180], ['caster-sugar', 95], ['pecans', 70], ['sea-salt', 3]],
    },
    {
      key: 'nutfree-choc',
      name: 'Dark Chocolate Chip Cookie',
      ownerSub: 'baker-2',
      ownerName: 'Mei-Ling Zhou',
      claims: 'nut-free',
      status: 'labelled',
      lines: [['wheat-flour', 300], ['butter', 150], ['brown-sugar', 140], ['dark-choc', 120], ['eggs', 50], ['baking-soda', 4]],
    },
    {
      key: 'vegan-ginger',
      name: 'Spiced Ginger Biscuit',
      ownerSub: 'baker-1',
      ownerName: 'Omar Farooq',
      claims: 'vegan, nut-free',
      status: 'labelled',
      lines: [['wheat-flour', 320], ['vegan-spread', 130], ['brown-sugar', 120], ['oat-milk', 60], ['ginger', 8], ['cinnamon', 4]],
    },
    {
      key: 'stollen',
      name: 'Marzipan Holiday Stollen',
      ownerSub: 'safety-lead',
      ownerName: 'Hannah Lindholm',
      claims: '',
      status: 'draft',
      lines: [['wheat-flour', 450], ['butter', 150], ['whole-milk', 160], ['marzipan', 120], ['sultanas', 140], ['yeast', 8]],
    },
    {
      key: 'oat-bar',
      name: 'Cinnamon Oat Bar',
      ownerSub: 'baker-2',
      ownerName: 'Mei-Ling Zhou',
      claims: 'nut-free, dairy-free',
      status: 'draft',
      approvalCleared: true, // Approval cleared by a recipe change
      lines: [['gf-oat-flour', 240], ['olive-oil', 110], ['brown-sugar', 110], ['cinnamon', 6], ['sea-salt', 3]],
    },
    {
      key: 'praline-tart',
      name: 'Hazelnut Praline Tart',
      ownerSub: 'baker-1',
      ownerName: 'Omar Farooq',
      claims: '',
      status: 'approved',
      approvedBy: 'Hannah Lindholm',
      lines: [['wheat-flour', 220], ['butter', 110], ['praline', 140], ['milk-choc', 100], ['eggs', 50]],
    },
    {
      key: 'sesame-rye',
      name: 'Toasted Sesame Rye Cracker',
      ownerSub: 'baker-2',
      ownerName: 'Mei-Ling Zhou',
      claims: 'vegan',
      status: 'approved',
      approvedBy: 'Hannah Lindholm',
      lines: [['rye-flour', 260], ['olive-oil', 55], ['sesame', 45], ['sea-salt', 5]],
    },
    {
      key: 'peanut-fudge',
      name: 'Peanut Cocoa Brownie',
      ownerSub: 'baker-1',
      ownerName: 'Omar Farooq',
      claims: '',
      status: 'labelled',
      lines: [['wheat-flour', 140], ['butter', 150], ['caster-sugar', 210], ['cocoa', 55], ['peanuts', 85], ['eggs', 100]],
    },
    {
      key: 'orange-polenta',
      name: 'Orange Almond Loaf',
      ownerSub: 'baker-2',
      ownerName: 'Mei-Ling Zhou',
      claims: '',
      status: 'approved',
      approvedBy: 'Hannah Lindholm',
      lines: [['almonds', 180], ['wheat-flour', 120], ['olive-oil', 140], ['caster-sugar', 160], ['eggs', 150], ['orange-zest', 10], ['baking-powder', 8]],
    },
    {
      key: 'milk-choc-bar',
      name: 'Milk Chocolate Flapjack',
      ownerSub: 'baker-1',
      ownerName: 'Omar Farooq',
      claims: '',
      status: 'labelled',
      lines: [['gf-oat-flour', 260], ['butter', 130], ['brown-sugar', 110], ['milk-choc', 95], ['sea-salt', 2]],
    },
    {
      key: 'coconut-macaroon',
      name: 'Coconut Citrus Cookie',
      ownerSub: 'baker-2',
      ownerName: 'Mei-Ling Zhou',
      claims: 'vegan',
      status: 'approved',
      approvedBy: 'Hannah Lindholm',
      lines: [['gf-oat-flour', 200], ['coconut-oil', 90], ['caster-sugar', 100], ['orange-zest', 8]],
    },
    {
      key: 'hearth-loaf',
      name: 'Country Hearth Loaf',
      ownerSub: 'baker-1',
      ownerName: 'Omar Farooq',
      claims: 'vegan',
      status: 'approved',
      approvedBy: 'Hannah Lindholm',
      lines: [['wheat-flour', 500], ['rye-flour', 80], ['sea-salt', 11], ['yeast', 5]],
    },
  ];

  const prodIds: Record<string, string> = {};
  for (const p of prodSpecs) {
    const rec = await store.repo('Product').create({
      name: p.name,
      ownerSub: p.ownerSub,
      ownerName: p.ownerName,
      claims: p.claims,
      status: p.status,
      approvedBy: p.approvedBy ?? null,
      approvedAt: p.approvedBy ? daysAgoIso(2) : null,
      labelText: null,
      labelHash: null,
      producerName: 'Fair Community Kitchen',
      producerAddress: '12 Market Lane, Northfield',
      bestBefore: dayStr(7),
      approvalCleared: p.approvalCleared ?? false,
    });
    prodIds[p.key] = rec.id;

    for (const [ingKey, grams] of p.lines) {
      await store.repo('ProductLine').create({
        productId: rec.id,
        ownerSub: p.ownerSub,
        ingredientId: ingIds[ingKey]!,
        grams,
      });
    }
  }

  // Three days of runs including TWO carry-overs that block a nut-free claim on today (day 0)
  const today = dayStr(0);
  const tomorrow = dayStr(1);
  const yesterday = dayStr(-1);

  const runSpecs: [string, string, string, string, number, boolean][] = [
    // Today: Pecan Shortbread -> Rolling Bench A (NOT cleaned) -> Dark Chocolate Chip Cookie (nut-free BLOCKED!)
    ['pecan-shortbread', 'baker-1', 'mix-1', today, 1, true],
    ['pecan-shortbread', 'baker-1', 'bench-a', today, 1, false],
    ['pecan-shortbread', 'baker-1', 'oven-1', today, 1, true],
    ['pecan-shortbread', 'baker-1', 'pack-1', today, 1, true],

    ['nutfree-choc', 'baker-2', 'mix-1', today, 2, true],
    ['nutfree-choc', 'baker-2', 'bench-a', today, 2, true],
    ['nutfree-choc', 'baker-2', 'oven-2', today, 1, true],
    ['nutfree-choc', 'baker-2', 'pack-1', today, 2, true],

    // Today: Peanut Cocoa Brownie -> Pastry Bench B (dry-only!) -> Spiced Ginger Biscuit (vegan, nut-free BLOCKED!)
    ['peanut-fudge', 'baker-1', 'mix-2', today, 1, false],
    ['peanut-fudge', 'baker-1', 'bench-b', today, 1, true],
    ['peanut-fudge', 'baker-1', 'rack-2', today, 1, true],

    ['vegan-ginger', 'baker-1', 'bench-b', today, 2, true],
    ['vegan-ginger', 'baker-1', 'oven-2', today, 2, true],
    ['vegan-ginger', 'baker-1', 'rack-1', today, 1, true],
    ['vegan-ginger', 'baker-1', 'pack-1', today, 3, true],

    // Tomorrow: Clean schedule
    ['sesame-rye', 'baker-2', 'mix-1', tomorrow, 1, true],
    ['sesame-rye', 'baker-2', 'bench-a', tomorrow, 1, true],
    ['hearth-loaf', 'baker-1', 'oven-1', tomorrow, 1, true],

    // Yesterday: Historical runs
    ['praline-tart', 'baker-1', 'mix-2', yesterday, 1, true],
    ['orange-polenta', 'baker-2', 'oven-2', yesterday, 1, true],
  ];

  for (const [pKey, ownerSub, sKey, day, seq, cleanedAfter] of runSpecs) {
    await store.repo('Run').create({
      productId: prodIds[pKey]!,
      ownerSub,
      stationId: stIds[sKey]!,
      day,
      seq,
      cleanedAfter,
    });
  }
}
