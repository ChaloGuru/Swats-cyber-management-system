import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireSuperadmin } from "@/lib/session";
import { logAudit } from "@/lib/audit";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  let superadmin;
  try {
    superadmin = await requireSuperadmin();
  } catch (res) {
    return res as Response;
  }

  const { id } = await params;
  const [target] = await db.select().from(users).where(eq(users.id, id));
  if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (target.role === "superadmin") {
    return NextResponse.json({ error: "Cannot reset a Super Admin's password here." }, { status: 400 });
  }

  const tempPassword = randomBytes(6).toString("base64url");
  const passwordHash = await bcrypt.hash(tempPassword, 12);

  await db
    .update(users)
    .set({ passwordHash, mustResetPassword: true })
    .where(eq(users.id, id));

  await logAudit({
    adminId: superadmin.id,
    action: "reset-password",
    entity: "user",
    entityId: id,
  });

  return NextResponse.json({ tempPassword });
}
