import { NextResponse } from "next/server";
import { db } from "@/db";
import { mpesaRequests, transactions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ checkoutRequestId: string }> }
) {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }

  const { checkoutRequestId } = await params;
  const [mpesaReq] = await db
    .select()
    .from(mpesaRequests)
    .where(eq(mpesaRequests.checkoutRequestId, checkoutRequestId));

  if (!mpesaReq) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [tx] = await db.select().from(transactions).where(eq(transactions.id, mpesaReq.transactionId));

  return NextResponse.json({ mpesaStatus: mpesaReq.status, transactionStatus: tx?.status });
}
