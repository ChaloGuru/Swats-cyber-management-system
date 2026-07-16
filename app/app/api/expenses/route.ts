import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { expenses } from "@/db/schema";
import { desc, gte, lte, and } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  category: z.string().min(1),
  amount: z.coerce.number().positive(),
  description: z.string().optional(),
  date: z.coerce.date().optional(),
  receiptUrl: z.string().url().optional().or(z.literal("")),
});

export async function GET(req: Request) {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }

  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const conditions = [];
  if (from) conditions.push(gte(expenses.date, new Date(from)));
  if (to) conditions.push(lte(expenses.date, new Date(to)));

  const all = await db
    .select()
    .from(expenses)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(expenses.date));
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
    .insert(expenses)
    .values({
      category: parsed.data.category,
      amount: String(parsed.data.amount),
      description: parsed.data.description,
      date: parsed.data.date ?? new Date(),
      adminId: user.id,
      receiptUrl: parsed.data.receiptUrl || undefined,
    })
    .returning();

  await logAudit({
    adminId: user.id,
    action: "create",
    entity: "expense",
    entityId: created.id,
    after: created,
  });

  return NextResponse.json(created, { status: 201 });
}
