import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { DashboardShell } from "@/components/shared/DashboardShell";
import { AdminOrders } from "@/components/admin/AdminOrders";
import { AdminOrderDetail } from "@/components/admin/AdminOrderDetail";

export default async function Orders({ searchParams }: { searchParams: { id?: string } }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/login");
  return <DashboardShell role="ADMIN">{searchParams.id ? <AdminOrderDetail id={searchParams.id} /> : <AdminOrders />}</DashboardShell>;
}
