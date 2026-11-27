/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'safety-lead', name: 'Hannah Lindholm', email: 'hannah@fairkitchen.example', isAdmin: true, role: 'Food safety lead' },
  { sub: 'baker-1', name: 'Omar Farooq', email: 'omar@fairkitchen.example', isAdmin: false, role: 'Baker' },
  { sub: 'baker-2', name: 'Mei-Ling Zhou', email: 'meiling@fairkitchen.example', isAdmin: false, role: 'Baker' },
];

export const config: AppConfig<Schema> = {
  appId: 'label-bench',
  title: 'Label Bench',
  tagline: 'Allergen labels & cross-contact kitchen map',
  accent: 'coral',
  logoPaths: [
    'M4 7a2 2 0 0 1 2-2h7.6a2 2 0 0 1 1.4.6l5 5a2 2 0 0 1 0 2.8l-5.6 5.6a2 2 0 0 1-2.8 0l-5-5A2 2 0 0 1 4 12.6V7z',
    'M8.5 9.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Thread map', end: true },
    { to: '/press', label: 'Label press' },
    { to: '/pantry', label: 'Pantry spec' },
    { to: '/signoff', label: 'Sign-off desk' },
    { to: '/matrix', label: 'Contact matrix' },
    { to: '/about', label: 'About' },
  ],
};
