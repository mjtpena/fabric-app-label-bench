import { boolean, date, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
@role('authenticated', 'update')
@role('authenticated', 'delete')
export class Ingredient {
  @uuid() id!: string;
  @text({ min: 1, max: 80 }) name!: string;
  @text({ max: 120 }) allergens!: string;
  @boolean() compound!: boolean;
  @text({ max: 100, optional: true }) supplierSpec?: string;
  @date({ optional: true }) verifiedAt?: Date;
  @text({ max: 100, optional: true }) verifiedBy?: string;
}
