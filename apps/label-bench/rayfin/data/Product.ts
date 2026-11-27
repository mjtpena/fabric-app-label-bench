import { boolean, date, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ProductStatus = 'draft' | 'labelled' | 'approved';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Product {
  @uuid() id!: string;
  @text({ min: 3, max: 80 }) name!: string;
  @text({ max: 120 }) ownerSub!: string;
  @text({ max: 100 }) ownerName!: string;
  @text({ max: 120 }) claims!: string;
  @set('draft', 'labelled', 'approved') status!: ProductStatus;
  @text({ max: 100, optional: true }) approvedBy?: string;
  @date({ optional: true }) approvedAt?: Date;
  @text({ max: 1500, optional: true }) labelText?: string;
  @text({ max: 64, optional: true }) labelHash?: string;
  @text({ max: 100, optional: true }) producerName?: string;
  @text({ max: 160, optional: true }) producerAddress?: string;
  @date({ optional: true }) bestBefore?: Date;
  @boolean({ optional: true }) approvalCleared?: boolean;
}
