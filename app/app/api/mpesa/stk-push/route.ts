import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";

// Daraja STK push - re-enable once credentials are configured.
// The checkout form no longer calls this route (M-Pesa payments are
// confirmed manually by the admin instead), but the endpoint is kept
// disabled-in-place rather than deleted so it's ready to wire back in.
export async function POST() {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }

  return NextResponse.json(
    { error: "M-Pesa STK push is not configured yet. Confirm payment manually instead." },
    { status: 501 }
  );

  /* Original implementation -- restore once DARAJA_* env vars are set:

  import { z } from "zod";
  import { db } from "@/db";
  import { mpesaRequests, transactions } from "@/db/schema";
  import { eq } from "drizzle-orm";
  import { initiateStkPush } from "@/lib/daraja";

  const schema = z.object({
    transactionId: z.string().uuid(),
    phone: z.string().min(9),
    amount: z.coerce.number().positive(),
  });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const { transactionId, phone, amount } = parsed.data;

  const [tx] = await db.select().from(transactions).where(eq(transactions.id, transactionId));
  if (!tx) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });

  const normalizedPhone = phone.startsWith("0")
    ? `254${phone.slice(1)}`
    : phone.startsWith("+")
    ? phone.slice(1)
    : phone;

  try {
    const result = await initiateStkPush({
      phone: normalizedPhone,
      amount,
      accountReference: transactionId,
    });

    const [mpesaReq] = await db
      .insert(mpesaRequests)
      .values({
        transactionId,
        phone: normalizedPhone,
        amount: String(amount),
        checkoutRequestId: result.CheckoutRequestID,
        status: "pending",
      })
      .returning();

    await db
      .update(transactions)
      .set({ status: "pending_mpesa" })
      .where(eq(transactions.id, transactionId));

    return NextResponse.json(mpesaReq, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "STK push failed. Enter the M-Pesa code manually instead." },
      { status: 502 }
    );
  }
  */
}
