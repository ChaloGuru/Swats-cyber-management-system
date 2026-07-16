import {
  pgTable,
  uuid,
  text,
  numeric,
  boolean,
  timestamp,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["superadmin", "admin"]);
export const userStatusEnum = pgEnum("user_status", ["active", "disabled"]);
export const pricingTypeEnum = pgEnum("pricing_type", [
  "fixed",
  "per_page",
  "per_hour",
  "per_unit",
]);
export const paymentMethodEnum = pgEnum("payment_method", ["cash", "mpesa"]);
export const transactionStatusEnum = pgEnum("transaction_status", [
  "completed",
  "pending_mpesa",
  "failed",
  "cancelled",
  "voided",
]);
export const mpesaStatusEnum = pgEnum("mpesa_status", [
  "pending",
  "success",
  "failed",
  "cancelled",
]);
export const inventoryCategoryEnum = pgEnum("inventory_category", [
  "consumable",
  "asset",
  "resale",
]);
export const moveTypeEnum = pgEnum("move_type", ["in", "out"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("admin"),
  status: userStatusEnum("status").notNull().default("active"),
  mustResetPassword: boolean("must_reset_password").notNull().default(true),
  avatarUrl: text("avatar_url"),
  lastLoginAt: timestamp("last_login_at"),
  createdBy: uuid("created_by"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Single-row table holding system-wide branding (company logo etc).
export const systemSettings = pgTable("system_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  companyLogoUrl: text("company_logo_url"),
  updatedBy: uuid("updated_by").references(() => users.id),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const services = pgTable("services", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  pricingType: pricingTypeEnum("pricing_type").notNull().default("fixed"),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  active: boolean("active").notNull().default(true),
  createdBy: uuid("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const serviceProviders = pgTable("service_providers", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  phone: text("phone"),
  active: boolean("active").notNull().default(true),
});

export const clients = pgTable("clients", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  phone: text("phone"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const transactions = pgTable("transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  date: timestamp("date").notNull().defaultNow(),
  adminId: uuid("admin_id")
    .notNull()
    .references(() => users.id),
  clientId: uuid("client_id").references(() => clients.id),
  paymentMethod: paymentMethodEnum("payment_method").notNull(),
  mpesaCode: text("mpesa_code"),
  serviceProviderId: uuid("service_provider_id").references(
    () => serviceProviders.id
  ),
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
  total: numeric("total", { precision: 12, scale: 2 }).notNull(),
  status: transactionStatusEnum("status").notNull().default("completed"),
  voidReason: text("void_reason"),
  voidedBy: uuid("voided_by").references(() => users.id),
  voidedAt: timestamp("voided_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const transactionItems = pgTable("transaction_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  transactionId: uuid("transaction_id")
    .notNull()
    .references(() => transactions.id),
  serviceId: uuid("service_id")
    .notNull()
    .references(() => services.id),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
  lineTotal: numeric("line_total", { precision: 12, scale: 2 }).notNull(),
});

export const mpesaRequests = pgTable("mpesa_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  transactionId: uuid("transaction_id")
    .notNull()
    .references(() => transactions.id),
  phone: text("phone").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  checkoutRequestId: text("checkout_request_id"),
  status: mpesaStatusEnum("status").notNull().default("pending"),
  rawCallback: jsonb("raw_callback"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const inventoryItems = pgTable("inventory_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  category: inventoryCategoryEnum("category").notNull(),
  unit: text("unit").notNull(),
  quantityInStock: numeric("quantity_in_stock", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  reorderLevel: numeric("reorder_level", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  unitCost: numeric("unit_cost", { precision: 12, scale: 2 })
    .notNull()
    .default("0"),
  supplier: text("supplier"),
  active: boolean("active").notNull().default(true),
});

export const inventoryMoves = pgTable("inventory_moves", {
  id: uuid("id").primaryKey().defaultRandom(),
  itemId: uuid("item_id")
    .notNull()
    .references(() => inventoryItems.id),
  type: moveTypeEnum("type").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  reason: text("reason"),
  adminId: uuid("admin_id")
    .notNull()
    .references(() => users.id),
  date: timestamp("date").notNull().defaultNow(),
});

export const expenses = pgTable("expenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  category: text("category").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  description: text("description"),
  date: timestamp("date").notNull().defaultNow(),
  adminId: uuid("admin_id")
    .notNull()
    .references(() => users.id),
  receiptUrl: text("receipt_url"),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminId: uuid("admin_id")
    .notNull()
    .references(() => users.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id"),
  beforeJson: jsonb("before_json"),
  afterJson: jsonb("after_json"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});
