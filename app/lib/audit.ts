import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export async function logAudit(params: {
  adminId: string;
  action: string;
  entity: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
}) {
  await db.insert(auditLogs).values({
    adminId: params.adminId,
    action: params.action,
    entity: params.entity,
    entityId: params.entityId,
    beforeJson: params.before ?? null,
    afterJson: params.after ?? null,
  });
}
