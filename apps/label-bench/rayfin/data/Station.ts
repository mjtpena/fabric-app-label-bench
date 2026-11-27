import { entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type StationKind = 'mixer' | 'bench' | 'oven' | 'rack' | 'packing';
export type CleaningKind = 'wet' | 'dry-only';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
@role('authenticated', 'update')
@role('authenticated', 'delete')
export class Station {
  @uuid() id!: string;
  @text({ min: 1, max: 40 }) name!: string;
  @set('mixer', 'bench', 'oven', 'rack', 'packing') kind!: StationKind;
  @int() x!: number;
  @int() y!: number;
  @set('wet', 'dry-only') cleaning!: CleaningKind;
}
