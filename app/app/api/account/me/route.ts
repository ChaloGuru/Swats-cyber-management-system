import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

// Selecting only safe columns explicitly -- password_hash must never be
// serialized in any API response, even accidentally via a wildcard select.
const SAFE_COLUMNS = {
  id: users.id,
  name: users.name,
  email: users.email,
  phone: users.phone,
  role: users.role,
  status: users.status,
  avatarUrl: users.avatarUrl,
  lastLoginAt: users.lastLoginAt,
  createdAt: users.createdAt,
};

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  // Data URI or hosted URL. Capped well under Postgres's practical text
  // comfort zone -- ~2MB base64 covers a compressed profile photo.
  avatarUrl: z.string().max(2_800_000).optional(),
});

export async function GET() {
  let user;
  try {
    user = await requireUser();
  } catch (res) {
    return res as Response;
  }

  const [row] = await db.select(SAFE_COLUMNS).from(users).where(eq(users.id, user.id));
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function PATCH(req: Request) {
  let user;
  try {
    user = await requireUser();
  } catch (res) {
    return res as Response;
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const [before] = await db.select(SAFE_COLUMNS).from(users).where(eq(users.id, user.id));

  try {
    const [updated] = await db
      .update(users)
      .set({
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.email !== undefined && { email: parsed.data.email.toLowerCase() }),
        ...(parsed.data.phone !== undefined && { phone: parsed.data.phone }),
        ...(parsed.data.avatarUrl !== undefined && { avatarUrl: parsed.data.avatarUrl }),
      })
      .where(eq(users.id, user.id))
      .returning(SAFE_COLUMNS);

    await logAudit({
      adminId: user.id,
      action: "update-profile",
      entity: "user",
      entityId: user.id,
      before: { name: before.name, email: before.email, phone: before.phone },
      after: { name: updated.name, email: updated.email, phone: updated.phone },
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "That email is already in use." }, { status: 409 });
  }
}
