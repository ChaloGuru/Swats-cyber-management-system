import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function requireUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    throw new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  // Re-check status live: a JWT stays valid after a Super Admin disables the
  // account, so we can't trust the token's cached status for a live till system.
  const [current] = await db
    .select({ status: users.status })
    .from(users)
    .where(eq(users.id, session.user.id));

  if (!current || current.status !== "active") {
    throw new Response(JSON.stringify({ error: "Account disabled" }), { status: 403 });
  }

  return session.user;
}

export async function requireSuperadmin() {
  const user = await requireUser();
  if (user.role !== "superadmin") {
    throw new Response(JSON.stringify({ error: "Forbidden" }), { status: 403 });
  }
  return user;
}
