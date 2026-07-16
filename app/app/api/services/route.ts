import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { services } from "@/db/schema";
import { desc } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  pricingType: z.enum(["fixed", "per_page", "per_hour", "per_unit"]),
  price: z.coerce.number().nonnegative(),
});

export async function GET() {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }
  const all = await db.select().from(services).orderBy(desc(services.createdAt));
  return NextResponse.json(all);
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

  const [created] = await db
    .insert(services)
    .values({
      name: parsed.data.name,
      category: parsed.data.category,
      pricingType: parsed.data.pricingType,
      price: String(parsed.data.price),
      createdBy: user.id,
    })
    .returning();

  await logAudit({
    adminId: user.id,
    action: "create",
    entity: "service",
    entityId: created.id,
    after: created,
  });

  return NextResponse.json(created, { status: 201 });
}
