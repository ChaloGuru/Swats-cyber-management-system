import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { services } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  pricingType: z.enum(["fixed", "per_page", "per_hour", "per_unit"]).optional(),
  price: z.coerce.number().nonnegative().optional(),
  active: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch (res) {
    return res as Response;
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const [before] = await db.select().from(services).where(eq(services.id, id));
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [updated] = await db
    .update(services)
    .set({
      ...(parsed.data.name !== undefined && { name: parsed.data.name }),
      ...(parsed.data.category !== undefined && { category: parsed.data.category }),
      ...(parsed.data.pricingType !== undefined && { pricingType: parsed.data.pricingType }),
      ...(parsed.data.price !== undefined && { price: String(parsed.data.price) }),
      ...(parsed.data.active !== undefined && { active: parsed.data.active }),
    })
    .where(eq(services.id, id))
    .returning();

  await logAudit({
    adminId: user.id,
    action: parsed.data.active === false ? "deactivate" : "update",
    entity: "service",
    entityId: id,
    before,
    after: updated,
  });

  return NextResponse.json(updated);
}
