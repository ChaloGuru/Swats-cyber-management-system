import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { users, systemSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
import { Sidebar } from "@/components/sidebar";
import { SidebarProvider } from "@/components/sidebar-context";

export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const [profile] = await db
    .select({ avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.id, session.user.id));
  const [settings] = await db.select({ companyLogoUrl: systemSettings.companyLogoUrl }).from(systemSettings).limit(1);

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background">
        <Sidebar
          role={session.user.role}
          name={session.user.name ?? "User"}
          avatarUrl={profile?.avatarUrl}
          companyLogoUrl={settings?.companyLogoUrl}
        />
        <main className="md:ml-[260px] min-h-screen pb-20 md:pb-0 overflow-x-hidden">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
