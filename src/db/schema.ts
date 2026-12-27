import { sql } from "drizzle-orm";
import { numeric, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid().defaultRandom().primaryKey(),
  name: text(),
  email: text().notNull().unique("users_email_key"),
  password: text().notNull(),
});

export const orderPaymentStatus = pgEnum("order_payment_status", [
  "UNPAID", "PENDING", "COMPLETED", "FAILED",
]);

export const paymentStatus = pgEnum("payment_status", [
  "PENDING", "COMPLETED", "FAILED",
]);

export const orders = pgTable("orders", {
  id: uuid().defaultRandom().primaryKey(),
  productName: text("product_name").notNull(),
  userId: uuid("user_id").notNull().references(() => users.id),
  amount: numeric({ precision: 12, scale: 2 }).notNull(),
  paymentStatus: orderPaymentStatus("payment_status").notNull().default("UNPAID"),
  paymentId: uuid("payment_id").references((): AnyPgColumn => payments.id),
});

export const payments = pgTable("payments", {
  id: uuid().defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => orders.id),
  merchantOrderId: uuid("merchant_order_id").notNull().unique(),
  providerOrderId: text("provider_order_id").unique(),
  amount: numeric({ precision: 12, scale: 2 }).notNull(),
  status: paymentStatus().notNull().default("PENDING"),
  checkoutUrl: text("checkout_url"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [
  uniqueIndex("payments_one_pending_per_order")
    .on(table.orderId)
    .where(sql`${table.status} = 'PENDING'`),
]);
