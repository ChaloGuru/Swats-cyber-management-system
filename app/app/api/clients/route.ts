import { NextResponse } from "next/server";
import { db } from "@/db";
import { clients } from "@/db/schema";
import { or, ilike, desc } from "drizzle-orm";
import { requireUser } from "@/lib/session";

export async function GET(req: Request) {
  try {
    await requireUser();
  } catch (res) {
    return res as Response;
  }

  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.trim();
  if (!search) return NextResponse.json([]);

  const rows = await db
    .select()
    .from(clients)
    .where(or(ilike(clients.name, `%${search}%`), ilike(clients.phone, `%${search}%`)))
    .orderBy(desc(clients.createdAt))
    .limit(10);

  return NextResponse.json(rows);
}
