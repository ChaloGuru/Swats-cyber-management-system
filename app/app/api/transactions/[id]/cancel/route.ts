import { NextResponse } from "next/server";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch (res) {
    return res as Response;
  }

  const { id } = await params;
  const [before] = await db.select().from(transactions).where(eq(transactions.id, id));
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [updated] = await db
    .update(transactions)
    .set({ status: "cancelled" })
    .where(eq(transactions.id, id))
    .returning();

  await logAudit({
    adminId: user.id,
    action: "cancel",
    entity: "transaction",
    entityId: id,
    before,
    after: updated,
  });

  return NextResponse.json(updated);
}
