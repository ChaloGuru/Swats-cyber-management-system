import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { inventoryItems, inventoryMoves } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  type: z.enum(["in", "out"]),
  quantity: z.coerce.number().positive(),
  reason: z.string().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch (res) {
    return res as Response;
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const [item] = await db.select().from(inventoryItems).where(eq(inventoryItems.id, id));
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (parsed.data.type === "out" && Number(item.quantityInStock) < parsed.data.quantity) {
    return NextResponse.json({ error: "Not enough stock on hand." }, { status: 400 });
  }

  const delta = parsed.data.type === "in" ? parsed.data.quantity : -parsed.data.quantity;

  const [updated] = await db
    .update(inventoryItems)
    .set({ quantityInStock: sql`${inventoryItems.quantityInStock} + ${delta}` })
    .where(eq(inventoryItems.id, id))
    .returning();

  const [move] = await db
    .insert(inventoryMoves)
    .values({
      itemId: id,
      type: parsed.data.type,
      quantity: String(parsed.data.quantity),
      reason: parsed.data.reason,
      adminId: user.id,
    })
    .returning();

  await logAudit({
    adminId: user.id,
    action: `stock-${parsed.data.type}`,
    entity: "inventory_item",
    entityId: id,
    before: item,
    after: updated,
  });

  return NextResponse.json({ item: updated, move }, { status: 201 });
}
