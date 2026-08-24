import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { AdminOrderDetail } from "@/components/admin/AdminOrderDetail";

export default async function AdminOrderDetailPage({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/login");
  return <DashboardShell role="ADMIN"><AdminOrderDetail id={params.id} /></DashboardShell>;
}
