"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";

export function AdminOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (query) params.set("search", query);
    const response = await fetch(`/api/admin/orders?${params}`);
    const json = await response.json();
    if (json.success) setOrders(json.data);
    else setMessage(json.error?.message || "Unable to load orders");
  }, [query, status]);

  useEffect(() => { const timer = window.setTimeout(() => void load(), 150); return () => window.clearTimeout(timer); }, [load]);

  async function autoAssign(id: string) {
    const response = await fetch(`/api/admin/orders/${id}/auto-assign`, { method: "POST" });
    const json = await response.json();
    setMessage(json.success ? (json.data?.message || "Order updated") : json.error?.message || "Unable to auto-assign");
    await load();
  }

  return <div className="p-5 sm:p-8">
    <PageHeader eyebrow="admin workspace" title="Orders management" description="Filter, assign, and audit operational work from one queue." action={<Link href="/admin" className="btn-secondary"><ArrowLeft size={16} /> Control tower</Link>} />
    {message && <p className="mb-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    <div className="card mb-5 flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search size={15} className="absolute left-3 top-2.5 text-slate-400" /><input className="input pl-9" placeholder="Search tracking or customer" value={query} onChange={event => setQuery(event.target.value)} /></label><select className="input w-full normal-case tracking-normal sm:w-52" value={status} onChange={event => setStatus(event.target.value)}><option value="">All statuses</option>{["CREATED", "CONFIRMED", "ASSIGNED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED", "RESCHEDULED", "CANCELLED"].map(value => <option key={value}>{value}</option>)}</select></div>
    <div className="card overflow-x-auto p-0"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="p-4">Order</th><th className="p-4">Route</th><th className="p-4">Status</th><th className="p-4">Agent</th><th className="p-4">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{orders.map(order => <tr key={order.id}><td className="p-4"><Link href={`/admin/orders/${order.id}`} className="font-bold hover:text-coral">{order.trackingNumber}</Link><p className="text-xs text-slate-400">{order.customer.user.name}</p></td><td className="p-4 text-slate-500">{order.pickupZone.name} → {order.dropZone.name}</td><td className="p-4"><StatusBadge status={order.status} /></td><td className="p-4 text-slate-500">{order.assignments[0]?.agent.user.name || "Unassigned"}</td><td className="p-4"><div className="flex flex-wrap gap-2"><Link href={`/admin/orders/${order.id}`} className="btn-secondary px-3 py-1.5 text-xs">Open detail</Link>{!order.assignments[0] && <button className="btn-secondary px-3 py-1.5 text-xs" onClick={() => void autoAssign(order.id)}>Auto-assign</button>}</div></td></tr>)}{!orders.length && <tr><td colSpan={5} className="p-8 text-center text-sm text-slate-500">No orders match these filters.</td></tr>}</tbody></table></div>
  </div>;
}
