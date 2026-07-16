import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { transactions, transactionItems, services, clients, serviceProviders, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const schema = z.object({ mpesaCode: z.string().optional() });

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }

  const { id } = await params;
  const [tx] = await db
    .select({
      id: transactions.id,
      date: transactions.date,
      adminName: users.name,
      clientName: clients.name,
      clientPhone: clients.phone,
      serviceProviderName: serviceProviders.name,
      paymentMethod: transactions.paymentMethod,
      mpesaCode: transactions.mpesaCode,
      subtotal: transactions.subtotal,
      total: transactions.total,
      status: transactions.status,
    })
    .from(transactions)
    .innerJoin(users, eq(transactions.adminId, users.id))
    .leftJoin(clients, eq(transactions.clientId, clients.id))
    .leftJoin(serviceProviders, eq(transactions.serviceProviderId, serviceProviders.id))
    .where(eq(transactions.id, id));

  if (!tx) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const items = await db
    .select({
      id: transactionItems.id,
      serviceName: services.name,
      quantity: transactionItems.quantity,
      unitPrice: transactionItems.unitPrice,
      lineTotal: transactionItems.lineTotal,
    })
    .from(transactionItems)
    .innerJoin(services, eq(transactionItems.serviceId, services.id))
    .where(eq(transactionItems.transactionId, id));

  return NextResponse.json({ ...tx, items });
}

// Manual M-Pesa code fallback: only allowed while a transaction is pending
// (STK push failed, or the client paid via Paybill/send-money directly).
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch (res) {
    return res as Response;
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const [before] = await db.select().from(transactions).where(eq(transactions.id, id));
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (before.status !== "pending_mpesa") {
    return NextResponse.json(
      { error: "Only pending M-Pesa transactions can have a manual code applied." },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(transactions)
    .set({ mpesaCode: parsed.data.mpesaCode || undefined, status: "completed" })
    .where(eq(transactions.id, id))
    .returning();

  await logAudit({
    adminId: user.id,
    action: "manual-mpesa-confirm",
    entity: "transaction",
    entityId: id,
    before,
    after: updated,
  });

  return NextResponse.json(updated);
}

// Permanently removes a transaction from operational views. Only allowed on
// already-voided transactions (voiding is the reversible/auditable first
// step) and only by the recording admin or a superadmin -- same permission
// boundary as void itself. A full snapshot (header + every line item) is
// written to audit_logs as the "before" state, so the data is never truly
// lost even though the row disappears from History.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch (res) {
    return res as Response;
  }

  const { id } = await params;
  const [before] = await db.select().from(transactions).where(eq(transactions.id, id));
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (before.status !== "voided") {
    return NextResponse.json(
      { error: "Only voided transactions can be deleted. Void it first." },
      { status: 400 }
    );
  }

  if (user.role !== "superadmin" && before.adminId !== user.id) {
    return NextResponse.json(
      { error: "Only the admin who recorded this transaction, or a Super Admin, can delete it." },
      { status: 403 }
    );
  }

  const items = await db
    .select()
    .from(transactionItems)
    .where(eq(transactionItems.transactionId, id));

  await logAudit({
    adminId: user.id,
    action: "delete",
    entity: "transaction",
    entityId: id,
    before: { ...before, items },
    after: null,
  });

  await db.delete(transactionItems).where(eq(transactionItems.transactionId, id));
  await db.delete(transactions).where(eq(transactions.id, id));

  return NextResponse.json({ ok: true });
}
