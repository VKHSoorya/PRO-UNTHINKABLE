"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, MapPin, Package, RefreshCw, ShieldCheck, Truck } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TrackingTimeline } from "@/components/customer/TrackingTimeline";
import { money, dateTime } from "@/lib/utils/format";

const statuses = ["CREATED", "CONFIRMED", "ASSIGNED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "FAILED", "RESCHEDULED", "CANCELLED"];

export function AdminOrderDetail({ id }: { id: string }) {
  const [order, setOrder] = useState<any>(null);
  const [agents, setAgents] = useState<any[]>([]);
  const [agentId, setAgentId] = useState("");
  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [orderResponse, agentResponse] = await Promise.all([
      fetch(`/api/admin/orders/${id}`),
      fetch("/api/admin/agents"),
    ]);
    const orderJson = await orderResponse.json();
    const agentJson = await agentResponse.json();
    if (orderJson.success) { setOrder(orderJson.data); setStatus(orderJson.data.status); }
    else setError(orderJson.error?.message || "Unable to load order");
    if (agentJson.success) setAgents(agentJson.data);
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  async function action(url: string, method: string, data?: unknown) {
    setError(""); setMessage("");
    const response = await fetch(url, { method, headers: { "content-type": "application/json" }, body: data ? JSON.stringify(data) : undefined });
    const json = await response.json();
    if (!json.success) { setError(json.error?.message || "Operation failed"); return; }
    setMessage("Order updated successfully");
    await load();
  }

  if (error && !order) return <div className="p-8 text-rose-600">{error}</div>;
  if (!order) return <div className="p-8 text-slate-500">Loading order…</div>;
  const activeAssignment = order.assignments.find((assignment: any) => !assignment.unassignedAt);

  return <div className="p-5 sm:p-8">
    <Link href="/admin/orders" className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-500"><ArrowLeft size={16} /> Back to orders</Link>
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-widest text-coral">admin order detail</p><div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="text-3xl font-black">{order.trackingNumber}</h1><StatusBadge status={order.status} /></div><p className="mt-2 text-sm text-slate-500">Created {dateTime(order.createdAt)} · {order.orderType} · {order.paymentType}</p></div><button className="btn-secondary" onClick={() => void load()}><RefreshCw size={16} /> Refresh</button></div>
    {message && <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}{error && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-6"><section className="card"><div className="mb-5 flex items-center gap-2"><Truck size={18} className="text-coral" /><h2 className="font-bold">Immutable tracking history</h2></div><TrackingTimeline events={order.trackingEvents} /></section><section className="card"><div className="mb-5 flex items-center gap-2"><ShieldCheck size={18} className="text-coral" /><h2 className="font-bold">Assignment history</h2></div><div className="space-y-3">{order.assignments.map((assignment: any) => <div key={assignment.id} className="rounded-xl bg-slate-50 p-3 text-sm"><div className="flex justify-between gap-3"><span className="font-semibold">{assignment.agent.user.name} · {assignment.method}</span><span className="text-xs text-slate-500">{dateTime(assignment.assignedAt)}</span></div><p className="mt-1 text-xs text-slate-500">{assignment.unassignedAt ? `Unassigned ${dateTime(assignment.unassignedAt)}` : "Currently assigned"}</p></div>)}{!order.assignments.length && <p className="text-sm text-slate-500">No assignment history.</p>}</div></section></div>
      <div className="space-y-6"><section className="card"><h2 className="mb-4 font-bold">Operational controls</h2><label className="label">Assign or reassign agent<select className="input mt-1 normal-case tracking-normal" value={agentId} onChange={event => setAgentId(event.target.value)}><option value="">Select eligible agent…</option>{agents.map(agent => <option key={agent.id} value={agent.id}>{agent.agentCode} · {agent.user.name} · {agent.availability} · {agent._count?.assignments ?? 0}/{agent.capacity}</option>)}</select></label><button className="btn-secondary mt-3 w-full" disabled={!agentId} onClick={() => void action(`/api/admin/orders/${id}/assign`, "POST", { agentId })}>Manual assign</button><button className="btn-secondary mt-2 w-full" onClick={() => void action(`/api/admin/orders/${id}/auto-assign`, "POST")}>Auto-assign nearest eligible</button><div className="my-5 border-t border-slate-100" /><label className="label">Admin status override<select className="input mt-1 normal-case tracking-normal" value={status} onChange={event => setStatus(event.target.value)}>{statuses.map(value => <option key={value}>{value}</option>)}</select></label><input className="input mt-3" placeholder="Required override reason" value={reason} onChange={event => setReason(event.target.value)} /><button className="btn-primary mt-3 w-full" disabled={reason.trim().length < 3} onClick={() => void action(`/api/admin/orders/${id}/status`, "PATCH", { status, overrideReason: reason })}>Save status override</button><p className="mt-3 text-xs text-slate-500">Current assignment: {activeAssignment ? `${activeAssignment.agent.user.name} (${activeAssignment.agent.availability})` : "Unassigned"}</p></section><section className="card"><div className="mb-4 flex items-center gap-2"><MapPin size={17} className="text-coral" /><h2 className="font-bold">Route and customer</h2></div><Address label="Pickup" address={order.pickupAddress} zone={order.pickupZone.name} /><div className="my-4 border-l border-dashed border-slate-300 pl-5" /><Address label="Drop" address={order.dropAddress} zone={order.dropZone.name} /><div className="mt-5 border-t border-slate-100 pt-4 text-sm"><p className="font-semibold">{order.customer.user.name}</p><p className="text-slate-500">{order.customer.user.email} · {order.customer.user.phone || "No phone"}</p></div></section><section className="card"><div className="mb-4 flex items-center gap-2"><Package size={17} className="text-coral" /><h2 className="font-bold">Package and pricing snapshot</h2></div><p className="text-sm text-slate-500">{order.lengthCm} × {order.breadthCm} × {order.heightCm} cm · {order.actualWeightKg} kg actual · {order.billableWeightKg} kg billable</p><div className="mt-4 space-y-2 text-sm"><Line label="Rate card" value={order.pricingSnapshot.rateCardLabel} /><Line label="Base charge" value={money(order.pricingSnapshot.baseCharge)} /><Line label="Weight charge" value={money(order.pricingSnapshot.weightCharge)} /><Line label="COD surcharge" value={money(order.pricingSnapshot.codSurcharge)} /><Line label="Total" value={money(order.pricingSnapshot.totalCharge)} /></div></section></div>
    </div>
  </div>;
}

function Address({ label, address, zone }: { label: string; address: any; zone: string }) { return <div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">{label} · {zone}</p><p className="mt-2 text-sm font-semibold">{[address.line1, address.line2, address.locality, address.city, address.state, address.postalCode].filter(Boolean).join(", ")}</p></div>; }
function Line({ label, value }: { label: string; value: string }) { return <div className="flex justify-between gap-3 text-slate-500"><span>{label}</span><span className="text-right font-semibold text-ink">{value}</span></div>; }
