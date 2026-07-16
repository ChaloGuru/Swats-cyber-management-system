import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { inventoryItems } from "@/db/schema";
import { desc } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  name: z.string().min(1),
  category: z.enum(["consumable", "asset", "resale"]),
  unit: z.string().min(1),
  quantityInStock: z.coerce.number().nonnegative().default(0),
  reorderLevel: z.coerce.number().nonnegative().default(0),
  unitCost: z.coerce.number().nonnegative().default(0),
  supplier: z.string().optional(),
});

export async function GET() {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }
  const all = await db.select().from(inventoryItems).orderBy(desc(inventoryItems.name));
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
    .insert(inventoryItems)
    .values({
      name: parsed.data.name,
      category: parsed.data.category,
      unit: parsed.data.unit,
      quantityInStock: String(parsed.data.quantityInStock),
      reorderLevel: String(parsed.data.reorderLevel),
      unitCost: String(parsed.data.unitCost),
      supplier: parsed.data.supplier,
    })
    .returning();

  await logAudit({
    adminId: user.id,
    action: "create",
    entity: "inventory_item",
    entityId: created.id,
    after: created,
  });

  return NextResponse.json(created, { status: 201 });
}
