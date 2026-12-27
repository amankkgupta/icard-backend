import { and, eq } from "drizzle-orm";
import { db } from "../config/database.ts";
import { product } from "../config/payments.ts";
import { orders, users } from "../db/schema.ts";

export async function createOrder(userId: string) {
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.id, userId));
  if (!user) {
    throw Object.assign(new Error("User account is unavailable"), { statusCode: 401 });
  }

  const [order] = await db.insert(orders).values({
    productName: product.name,
    userId: user.id,
    amount: product.amount,
  }).returning();

  return order;
}

export async function findOrder(orderId: string, userId: string) {
  const [order] = await db.select().from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)));
  return order;
}
