import { boolean, date, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Run {
  @uuid() id!: string;
  @uuid() productId!: string;
  @text({ max: 120 }) ownerSub!: string;
  @uuid() stationId!: string;
  @date() day!: Date;
  @int() seq!: number;
  @boolean() cleanedAfter!: boolean;
}
