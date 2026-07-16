import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { transactions, transactionItems, services, clients, serviceProviders, users } from "@/db/schema";
import { eq, inArray, desc, and, gte, lte, ne, ilike } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const lineItemSchema = z.object({
  serviceId: z.string().uuid(),
  quantity: z.coerce.number().positive(),
  // Optional negotiated price for this transaction only -- when omitted we
  // use the service's current catalog price. Never retroactively touches
  // the services table or any other transaction's stored unit_price.
  unitPrice: z.coerce.number().nonnegative().optional(),
});

const createSchema = z.object({
  items: z.array(lineItemSchema).min(1),
  paymentMethod: z.enum(["cash", "mpesa"]),
  mpesaCode: z.string().optional(),
  clientId: z.string().uuid().optional(),
  clientName: z.string().optional(),
  clientPhone: z.string().optional(),
  serviceProviderId: z.string().uuid().optional(),
  serviceProviderName: z.string().optional(),
  status: z.enum(["completed", "pending_mpesa"]).default("completed"),
});

export async function GET(req: Request) {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }

  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const paymentMethod = url.searchParams.get("paymentMethod");
  const status = url.searchParams.get("status");

  const conditions = [];
  if (from) conditions.push(gte(transactions.date, new Date(from)));
  if (to) conditions.push(lte(transactions.date, new Date(to)));
  if (paymentMethod === "cash" || paymentMethod === "mpesa") {
    conditions.push(eq(transactions.paymentMethod, paymentMethod));
  }
  // Voided transactions are hidden from every normal view (they don't count
  // toward revenue) and only shown when explicitly requested via the
  // "Voided" filter tab, for transparency without polluting default totals.
  if (status === "voided") {
    conditions.push(eq(transactions.status, "voided"));
  } else {
    conditions.push(ne(transactions.status, "voided"));
  }

  const rows = await db
    .select({
      id: transactions.id,
      date: transactions.date,
      adminId: transactions.adminId,
      adminName: users.name,
      clientId: transactions.clientId,
      clientName: clients.name,
      clientPhone: clients.phone,
      serviceProviderId: transactions.serviceProviderId,
      serviceProviderName: serviceProviders.name,
      paymentMethod: transactions.paymentMethod,
      mpesaCode: transactions.mpesaCode,
      subtotal: transactions.subtotal,
      total: transactions.total,
      status: transactions.status,
      voidReason: transactions.voidReason,
      voidedAt: transactions.voidedAt,
      createdAt: transactions.createdAt,
    })
    .from(transactions)
    .innerJoin(users, eq(transactions.adminId, users.id))
    .leftJoin(clients, eq(transactions.clientId, clients.id))
    .leftJoin(serviceProviders, eq(transactions.serviceProviderId, serviceProviders.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(transactions.date))
    .limit(200);

  const txIds = rows.map((r) => r.id);
  const items = txIds.length
    ? await db
        .select({
          id: transactionItems.id,
          transactionId: transactionItems.transactionId,
          serviceId: transactionItems.serviceId,
          serviceName: services.name,
          quantity: transactionItems.quantity,
          unitPrice: transactionItems.unitPrice,
          lineTotal: transactionItems.lineTotal,
        })
        .from(transactionItems)
        .innerJoin(services, eq(transactionItems.serviceId, services.id))
        .where(inArray(transactionItems.transactionId, txIds))
    : [];

  const result = rows.map((tx) => ({
    ...tx,
    items: items.filter((i) => i.transactionId === tx.id),
  }));

  return NextResponse.json(result);
}

export async function POST(req: Request) {
  let user;
  try {
    user = await requireUser();
  } catch (res) {
    return res as Response;
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  const data = parsed.data;

  // M-Pesa code is optional -- some admins collect payment confirmation
  // verbally/via SMS and don't want data entry to block completing the sale.
  const serviceIds = data.items.map((i) => i.serviceId);
  const serviceRows = await db.select().from(services).where(inArray(services.id, serviceIds));
  const serviceMap = new Map(serviceRows.map((s) => [s.id, s]));

  for (const item of data.items) {
    const service = serviceMap.get(item.serviceId);
    if (!service) {
      return NextResponse.json({ error: "Invalid service in cart." }, { status: 400 });
    }
    if (!service.active) {
      return NextResponse.json(
        { error: `"${service.name}" is no longer active and cannot be sold.` },
        { status: 400 }
      );
    }
  }

  const lineItems = data.items.map((item) => {
    const service = serviceMap.get(item.serviceId)!;
    const catalogPrice = Number(service.price);
    const unitPrice = item.unitPrice !== undefined ? item.unitPrice : catalogPrice;
    const lineTotal = unitPrice * item.quantity;
    return { ...item, unitPrice, catalogPrice, negotiated: unitPrice !== catalogPrice, lineTotal };
  });

  const total = lineItems.reduce((sum, i) => sum + i.lineTotal, 0);

  let clientId = data.clientId;
  if (!clientId && (data.clientName || data.clientPhone)) {
    const [client] = await db
      .insert(clients)
      .values({ name: data.clientName, phone: data.clientPhone })
      .returning();
    clientId = client.id;
  }

  // Service provider: pick from the dropdown (serviceProviderId) or type a
  // new/existing name (serviceProviderName). A typed name is matched
  // case-insensitively against existing providers first so re-typing an
  // existing name doesn't create a duplicate row; otherwise it's created on
  // the fly so it shows up in the dropdown for next time.
  let serviceProviderId = data.serviceProviderId;
  if (!serviceProviderId && data.serviceProviderName?.trim()) {
    const trimmedName = data.serviceProviderName.trim();
    const [existing] = await db
      .select()
      .from(serviceProviders)
      .where(ilike(serviceProviders.name, trimmedName))
      .limit(1);
    if (existing) {
      serviceProviderId = existing.id;
    } else {
      const [created] = await db
        .insert(serviceProviders)
        .values({ name: trimmedName })
        .returning();
      serviceProviderId = created.id;
    }
  }

  const [tx] = await db
    .insert(transactions)
    .values({
      adminId: user.id,
      clientId,
      paymentMethod: data.paymentMethod,
      mpesaCode: data.mpesaCode,
      serviceProviderId,
      subtotal: String(total),
      total: String(total),
      status: data.status,
    })
    .returning();

  try {
    await db.insert(transactionItems).values(
      lineItems.map((i) => ({
        transactionId: tx.id,
        serviceId: i.serviceId,
        quantity: String(i.quantity),
        unitPrice: String(i.unitPrice),
        lineTotal: String(i.lineTotal),
      }))
    );
  } catch (err) {
    // The neon-http driver can't wrap this in a real DB transaction, so on
    // partial failure we compensate by deleting the now-orphaned header row
    // rather than leaving an item-less transaction in the till.
    await db.delete(transactions).where(eq(transactions.id, tx.id));
    console.error("Failed to write transaction items, rolled back header row:", err);
    return NextResponse.json(
      { error: "Failed to save transaction items. Nothing was recorded — please try again." },
      { status: 500 }
    );
  }

  await logAudit({
    adminId: user.id,
    action: "create",
    entity: "transaction",
    entityId: tx.id,
    after: { ...tx, items: lineItems },
  });

  const negotiatedItems = lineItems.filter((i) => i.negotiated);
  if (negotiatedItems.length > 0) {
    await logAudit({
      adminId: user.id,
      action: "negotiated-price",
      entity: "transaction",
      entityId: tx.id,
      before: negotiatedItems.map((i) => ({ serviceId: i.serviceId, catalogPrice: i.catalogPrice })),
      after: negotiatedItems.map((i) => ({ serviceId: i.serviceId, unitPrice: i.unitPrice })),
    });
  }

  return NextResponse.json({ ...tx, items: lineItems }, { status: 201 });
}
