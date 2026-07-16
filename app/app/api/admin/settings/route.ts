import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";
import { requireSuperadmin, requireUser } from "@/lib/session";
import { logAudit } from "@/lib/audit";

const updateSchema = z.object({
  companyLogoUrl: z.string().max(2_800_000),
});

export async function GET() {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }
  const [row] = await db.select().from(systemSettings).limit(1);
  return NextResponse.json(row ?? { companyLogoUrl: null });
}

export async function PATCH(req: Request) {
  let user;
  try {
    user = await requireSuperadmin();
  } catch (res) {
    return res as Response;
  }

  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const [existing] = await db.select().from(systemSettings).limit(1);

  const [updated] = existing
    ? await db
        .update(systemSettings)
        .set({ companyLogoUrl: parsed.data.companyLogoUrl, updatedBy: user.id, updatedAt: new Date() })
        .where(eq(systemSettings.id, existing.id))
        .returning()
    : await db
        .insert(systemSettings)
        .values({ companyLogoUrl: parsed.data.companyLogoUrl, updatedBy: user.id })
        .returning();

  await logAudit({
    adminId: user.id,
    action: "update-company-logo",
    entity: "system_settings",
    entityId: updated.id,
  });

  return NextResponse.json(updated);
}
