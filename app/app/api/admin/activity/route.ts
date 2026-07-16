import { NextResponse } from "next/server";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { and, desc, eq, gte, lte } from "drizzle-orm";
import { requireSuperadmin } from "@/lib/session";

export async function GET(req: Request) {
  try {
    await requireSuperadmin();
  } catch (res) {
    return res as Response;
  }

  const url = new URL(req.url);
  const adminId = url.searchParams.get("adminId");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");

  const conditions = [];
  if (adminId) conditions.push(eq(auditLogs.adminId, adminId));
  if (from) conditions.push(gte(auditLogs.timestamp, new Date(from)));
  if (to) conditions.push(lte(auditLogs.timestamp, new Date(to)));

  const rows = await db
    .select({
      id: auditLogs.id,
      adminId: auditLogs.adminId,
      adminName: users.name,
      action: auditLogs.action,
      entity: auditLogs.entity,
      entityId: auditLogs.entityId,
      timestamp: auditLogs.timestamp,
      afterJson: auditLogs.afterJson,
    })
    .from(auditLogs)
    .innerJoin(users, eq(auditLogs.adminId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(auditLogs.timestamp))
    .limit(300);

  return NextResponse.json(rows);
}
