import {
  NotificationType,
  Prisma,
  PrismaClient,
  UserRole,
} from '@prisma/client';

type DbClient = Prisma.TransactionClient | PrismaClient;

export async function notifyShopUsers(
  db: DbClient,
  params: {
    shopId: string;
    type: NotificationType;
    title: string;
    message: string;
    data?: Prisma.InputJsonValue;
    recipients?: string[];
    includeStaff?: boolean;
  },
) {
  const recipients = new Set<string>(params.recipients ?? []);
  if (!params.recipients) {
    const shop = await db.shop.findUnique({
      where: { id: params.shopId },
      select: { ownerId: true },
    });
    if (shop) recipients.add(shop.ownerId);
    if (params.includeStaff) {
      const staff = await db.user.findMany({
        where: {
          staffShopId: params.shopId,
          role: UserRole.STAFF,
          isActive: true,
        },
        select: { id: true },
      });
      staff.forEach((member) => recipients.add(member.id));
    }
  }
  if (recipients.size === 0) return;
  await db.notification.createMany({
    data: Array.from(recipients).map((userId) => ({
      userId,
      shopId: params.shopId,
      type: params.type,
      title: params.title,
      message: params.message,
      data: params.data ?? Prisma.JsonNull,
    })),
  });
}

export async function notifyLowStock(
  db: DbClient,
  params: {
    shopId: string;
    productId: string;
    productName: string;
    stockBefore: number;
    stockAfter: number;
    minStock: number;
    unit: string;
  },
) {
  if (params.minStock <= 0) return;
  if (!(
    params.stockBefore > params.minStock && params.stockAfter <= params.minStock
  ))
    return;
  const existing = await db.notification.count({
    where: {
      shopId: params.shopId,
      type: NotificationType.low_stock,
      isRead: false,
      data: { path: '$."productId"', equals: params.productId },
    },
  });
  if (existing > 0) return;
  await notifyShopUsers(db, {
    shopId: params.shopId,
    type: NotificationType.low_stock,
    title: 'Stok menipis',
    message: `${params.productName} tersisa ${params.stockAfter} ${params.unit}.`,
    data: { productId: params.productId, source: 'auto' },
  });
}
