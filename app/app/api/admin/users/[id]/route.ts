import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireSuperadmin } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { SAFE_USER_COLUMNS } from "@/lib/user-columns";

const schema = z.object({ status: z.enum(["active", "disabled"]) });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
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
    return NextResponse.json({ error: "Cannot modify a Super Admin account." }, { status: 400 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const [updated] = await db
    .update(users)
    .set({ status: parsed.data.status })
    .where(eq(users.id, id))
    .returning(SAFE_USER_COLUMNS);

  await logAudit({
    adminId: superadmin.id,
    action: parsed.data.status === "disabled" ? "disable" : "enable",
    entity: "user",
    entityId: id,
    before: { status: target.status },
    after: { status: updated.status },
  });

  return NextResponse.json(updated);
}
