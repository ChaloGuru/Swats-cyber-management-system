import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Sidebar } from "@/components/sidebar";
import { SidebarProvider } from "@/components/sidebar-context";

export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background">
        <Sidebar role={session.user.role} name={session.user.name ?? "User"} />
        <main className="md:ml-[260px] min-h-screen pb-20 md:pb-0 overflow-x-hidden">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
