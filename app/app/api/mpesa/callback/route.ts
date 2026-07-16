import { NextResponse } from "next/server";
import { db } from "@/db";
import { mpesaRequests, transactions } from "@/db/schema";
import { eq } from "drizzle-orm";

// TODO: point your Daraja app's CallBackURL at this route once deployed
// (DARAJA_CALLBACK_URL in .env). Safaricom calls this server-to-server;
// there is no user session here.
export async function POST(req: Request) {
  const body = await req.json();
  const callback = body?.Body?.stkCallback;
  if (!callback?.CheckoutRequestID) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: "Malformed callback" }, { status: 400 });
  }

  const [mpesaReq] = await db
    .select()
    .from(mpesaRequests)
    .where(eq(mpesaRequests.checkoutRequestId, callback.CheckoutRequestID));

  if (!mpesaReq) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  const success = callback.ResultCode === 0;
  const items: { Name: string; Value: string | number }[] =
    callback.CallbackMetadata?.Item ?? [];
  const receipt = items.find((i) => i.Name === "MpesaReceiptNumber")?.Value as
    | string
    | undefined;

  await db
    .update(mpesaRequests)
    .set({
      status: success ? "success" : "failed",
      rawCallback: body,
    })
    .where(eq(mpesaRequests.id, mpesaReq.id));

  await db
    .update(transactions)
    .set({
      status: success ? "completed" : "failed",
      mpesaCode: success ? receipt : undefined,
    })
    .where(eq(transactions.id, mpesaReq.transactionId));

  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
