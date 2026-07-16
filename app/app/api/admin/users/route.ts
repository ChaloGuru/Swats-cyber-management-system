import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { db } from "@/db";
import { users } from "@/db/schema";
import { desc } from "drizzle-orm";
import { requireSuperadmin } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const createSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
});

export async function GET() {
  try {
    await requireSuperadmin();
  } catch (res) {
    return res as Response;
  }
  const all = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      status: users.status,
      mustResetPassword: users.mustResetPassword,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));
  return NextResponse.json(all);
}

export async function POST(req: Request) {
  let superadmin;
  try {
    superadmin = await requireSuperadmin();
  } catch (res) {
    return res as Response;
  }

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const tempPassword = randomBytes(6).toString("base64url");
  const passwordHash = await bcrypt.hash(tempPassword, 12);

  const [created] = await db
    .insert(users)
    .values({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      passwordHash,
      role: "admin",
      status: "active",
      mustResetPassword: true,
      createdBy: superadmin.id,
    })
    .returning();

  await logAudit({
    adminId: superadmin.id,
    action: "create",
    entity: "user",
    entityId: created.id,
    after: { name: created.name, email: created.email, role: created.role },
  });

  return NextResponse.json({ ...created, tempPassword }, { status: 201 });
}
