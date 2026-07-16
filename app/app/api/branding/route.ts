import { NextResponse } from "next/server";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";

// Public/unauthenticated on purpose -- the login page (pre-auth) and printed
// receipts need the company logo. Only the logo URL is exposed, nothing else.
export async function GET() {
  const [row] = await db.select({ companyLogoUrl: systemSettings.companyLogoUrl }).from(systemSettings).limit(1);
  return NextResponse.json({ companyLogoUrl: row?.companyLogoUrl ?? null });
}
