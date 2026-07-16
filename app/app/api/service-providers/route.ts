import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { serviceProviders } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";

const createSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional(),
});

export async function GET() {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }
  const all = await db.select().from(serviceProviders).where(eq(serviceProviders.active, true));
  return NextResponse.json(all);
}

export async function POST(req: Request) {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const [created] = await db
    .insert(serviceProviders)
    .values({ name: parsed.data.name, phone: parsed.data.phone })
    .returning();

  return NextResponse.json(created, { status: 201 });
}
