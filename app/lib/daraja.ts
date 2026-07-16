// TODO: fill in real Daraja credentials via env vars (see .env.example).
// Confirm with Safaricom whether 0722350372 is a Buy Goods till, Pochi la
// Biashara, or Paybill shortcode -- PartyB/TransactionType differ per type.

const BASE_URL =
  process.env.DARAJA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

export async function getDarajaAccessToken(): Promise<string> {
  const key = process.env.DARAJA_CONSUMER_KEY;
  const secret = process.env.DARAJA_CONSUMER_SECRET;
  if (!key || !secret) {
    throw new Error("DARAJA_CONSUMER_KEY / DARAJA_CONSUMER_SECRET are not set");
  }
  const auth = Buffer.from(`${key}:${secret}`).toString("base64");
  const res = await fetch(`${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  if (!res.ok) throw new Error("Failed to obtain Daraja access token");
  const data = await res.json();
  return data.access_token as string;
}

function darajaTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    now.getFullYear().toString() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds())
  );
}

export async function initiateStkPush(params: { phone: string; amount: number; accountReference: string }) {
  const shortcode = process.env.DARAJA_SHORTCODE;
  const passkey = process.env.DARAJA_PASSKEY;
  const callbackUrl = process.env.DARAJA_CALLBACK_URL;
  if (!shortcode || !passkey || !callbackUrl) {
    throw new Error("Daraja shortcode/passkey/callback URL are not configured");
  }

  const accessToken = await getDarajaAccessToken();
  const timestamp = darajaTimestamp();
  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");

  const res = await fetch(`${BASE_URL}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      // TODO: set to "CustomerBuyGoodsOnline" if 0722350372 is a Buy Goods till
      TransactionType: "CustomerPayBillOnline",
      Amount: Math.round(params.amount),
      PartyA: params.phone,
      PartyB: shortcode,
      PhoneNumber: params.phone,
      CallBackURL: callbackUrl,
      AccountReference: params.accountReference,
      TransactionDesc: "Swats Cyber Services payment",
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.errorMessage ?? "STK push request failed");
  }
  return data as { CheckoutRequestID: string; MerchantRequestID: string };
}
