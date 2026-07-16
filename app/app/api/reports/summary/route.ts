import { NextResponse } from "next/server";
import { db } from "@/db";
import { transactions, transactionItems, services, expenses, users } from "@/db/schema";
import { and, eq, gte, lte, sql } from "drizzle-orm";
import { requireUser } from "@/lib/session";
import { startOfBusinessDay, endOfBusinessDay, todayBusinessDateStringServer } from "@/lib/date-range";

export async function GET(req: Request) {
  let user;
  try {
    user = await requireUser();
  } catch (res) {
    return res as Response;
  }

  const url = new URL(req.url);
  const today = todayBusinessDateStringServer();
  const from = startOfBusinessDay(url.searchParams.get("from") ?? today);
  const to = endOfBusinessDay(url.searchParams.get("to") ?? today);
  const adminId = url.searchParams.get("adminId");

  const txConditions = [
    gte(transactions.date, from),
    lte(transactions.date, to),
    eq(transactions.status, "completed"),
  ];
  if (adminId) txConditions.push(eq(transactions.adminId, adminId));

  const [incomeRow] = await db
    .select({
      total: sql<string>`coalesce(sum(${transactions.total}), 0)`,
      cash: sql<string>`coalesce(sum(${transactions.total}) filter (where ${transactions.paymentMethod} = 'cash'), 0)`,
      mpesa: sql<string>`coalesce(sum(${transactions.total}) filter (where ${transactions.paymentMethod} = 'mpesa'), 0)`,
      count: sql<number>`count(*)`,
    })
    .from(transactions)
    .where(and(...txConditions));

  const expenseConditions = [gte(expenses.date, from), lte(expenses.date, to)];
  if (adminId) expenseConditions.push(eq(expenses.adminId, adminId));
  const [expenseRow] = await db
    .select({ total: sql<string>`coalesce(sum(${expenses.amount}), 0)` })
    .from(expenses)
    .where(and(...expenseConditions));

  const topServices = await db
    .select({
      serviceId: transactionItems.serviceId,
      name: services.name,
      revenue: sql<string>`sum(${transactionItems.lineTotal})`,
      quantity: sql<string>`sum(${transactionItems.quantity})`,
    })
    .from(transactionItems)
    .innerJoin(transactions, eq(transactionItems.transactionId, transactions.id))
    .innerJoin(services, eq(transactionItems.serviceId, services.id))
    .where(and(...txConditions))
    .groupBy(transactionItems.serviceId, services.name)
    .orderBy(sql`sum(${transactionItems.lineTotal}) desc`)
    .limit(10);

  let byAdmin: unknown[] = [];
  if (user.role === "superadmin") {
    byAdmin = await db
      .select({
        adminId: transactions.adminId,
        adminName: users.name,
        total: sql<string>`coalesce(sum(${transactions.total}), 0)`,
        count: sql<number>`count(*)`,
      })
      .from(transactions)
      .innerJoin(users, eq(transactions.adminId, users.id))
      .where(and(gte(transactions.date, from), lte(transactions.date, to), eq(transactions.status, "completed")))
      .groupBy(transactions.adminId, users.name)
      .orderBy(sql`sum(${transactions.total}) desc`);
  }

  const income = Number(incomeRow?.total ?? 0);
  const expenseTotal = Number(expenseRow?.total ?? 0);

  return NextResponse.json({
    from,
    to,
    income,
    cash: Number(incomeRow?.cash ?? 0),
    mpesa: Number(incomeRow?.mpesa ?? 0),
    transactionCount: incomeRow?.count ?? 0,
    expenses: expenseTotal,
    netProfit: income - expenseTotal,
    topServices,
    byAdmin,
  });
}
