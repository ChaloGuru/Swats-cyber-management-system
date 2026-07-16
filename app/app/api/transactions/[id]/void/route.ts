import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const schema = z.object({ reason: z.string().min(3, "A reason is required to void a transaction.") });

// Transactions are never hard-deleted -- voiding keeps the row (for audit
// trail and historical accuracy) but excludes it from revenue/report totals
// (those queries filter on status = 'completed').
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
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

  if (before.status === "voided") {
    return NextResponse.json({ error: "This transaction is already voided." }, { status: 400 });
  }

  if (user.role !== "superadmin" && before.adminId !== user.id) {
    return NextResponse.json(
      { error: "Only the admin who recorded this transaction, or a Super Admin, can void it." },
      { status: 403 }
    );
  }

  const [updated] = await db
    .update(transactions)
    .set({
      status: "voided",
      voidReason: parsed.data.reason,
      voidedBy: user.id,
      voidedAt: new Date(),
    })
    .where(eq(transactions.id, id))
    .returning();

  await logAudit({
    adminId: user.id,
    action: "void",
    entity: "transaction",
    entityId: id,
    before: { status: before.status, total: before.total },
    after: { status: "voided", reason: parsed.data.reason, originalAmount: before.total },
  });

  return NextResponse.json(updated);
}
