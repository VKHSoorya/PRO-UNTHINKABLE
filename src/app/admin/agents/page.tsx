import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { AdminAgents } from "@/components/admin/AdminAgents";

export default async function AdminAgentsPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/login");
  return <DashboardShell role="ADMIN"><AdminAgents /></DashboardShell>;
}
