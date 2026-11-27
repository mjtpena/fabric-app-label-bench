import { decimal, entity, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create')
@role('authenticated', 'update')
@role('authenticated', 'delete')
export class IngredientPart {
  @uuid() id!: string;
  @uuid() ingredientId!: string;
  @text({ min: 1, max: 80 }) partName!: string;
  @text({ max: 120 }) allergens!: string;
  @decimal() pct!: number;
}
