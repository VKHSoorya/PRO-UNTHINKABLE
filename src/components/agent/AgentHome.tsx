"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Navigation, Package, Truck, XCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { MetricCard } from "@/components/ui/MetricCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { dateTime } from "@/lib/utils/format";

const nextStatus: Record<string, string | undefined> = { ASSIGNED: "PICKED_UP", PICKED_UP: "IN_TRANSIT", IN_TRANSIT: "OUT_FOR_DELIVERY" };
type FailureDraft = { orderId: string; trackingNumber: string; reason: string; note: string };

export function AgentHome() {
  const [orders, setOrders] = useState<any[]>([]), [name, setName] = useState(""), [error, setError] = useState(""), [notice, setNotice] = useState(""), [failure, setFailure] = useState<FailureDraft | null>(null);
  const load = useCallback(async () => {
    const [ordersResponse, meResponse] = await Promise.all([fetch("/api/agent/orders"), fetch("/api/me")]);
    const ordersJson = await ordersResponse.json(), meJson = await meResponse.json();
    if (ordersJson.success) setOrders(ordersJson.data); else setError(ordersJson.error?.message || "Unable to load assigned orders");
    if (meJson.success) setName(meJson.data.name || "");
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function update(orderId: string, status: string, reason?: string, note?: string) {
    setError("");
    const response = await fetch(`/api/agent/orders/${orderId}/status`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ status, failureReason: reason, note }) });
    const json = await response.json();
    if (!json.success) setError(json.error?.message || "Unable to update order");
    else { setNotice(`Order updated to ${status.replaceAll("_", " ").toLowerCase()}`); setFailure(null); await load(); }
  }

  const active = orders.filter(order => !["DELIVERED", "FAILED"].includes(order.status)).length;
  return <div className="p-5 sm:p-8"><PageHeader eyebrow="delivery agent" title={`Your route${name ? `, ${name.split(" ")[0]}` : ""}`} description="View assigned deliveries and move each parcel through its allowed status lifecycle." />
    {error && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{notice && <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
    <div className="grid gap-4 sm:grid-cols-2"><MetricCard label="Assigned now" value={active} icon={Navigation} /><MetricCard label="Completed" value={orders.filter(order => order.status === "DELIVERED").length} icon={CheckCircle2} accent="bg-emerald-600" /></div>
    <div className="mt-8 grid gap-6 lg:grid-cols-2">{orders.length === 0 ? <div className="card text-center"><Package className="mx-auto text-slate-300" /><p className="mt-3 font-bold">No assigned deliveries</p><p className="mt-1 text-sm text-slate-500">Dispatch will appear here when an order is assigned.</p></div> : orders.map(order => <div className="card" key={order.id}><div className="flex items-start justify-between gap-3"><div><Link href={`/agent/orders/${order.id}`} className="text-lg font-black hover:text-coral">{order.trackingNumber}</Link><p className="mt-1 text-sm text-slate-500">Customer: {order.customer.user.name} · {order.customer.user.phone || "No phone"}</p></div><StatusBadge status={order.status} /></div><div className="mt-5 grid gap-3 border-y border-slate-100 py-4 text-sm"><Address label="Pick up" address={order.pickupAddress} zone={order.pickupZone.name} /><Address label="Deliver to" address={order.dropAddress} zone={order.dropZone.name} /></div><p className="mt-4 text-xs text-slate-500">Package: {order.lengthCm} × {order.breadthCm} × {order.heightCm} cm · {order.actualWeightKg} kg actual</p>{nextStatus[order.status] && <button className="btn-primary mt-4" onClick={() => void update(order.id, nextStatus[order.status]!)}><CheckCircle2 size={16} /> Mark {nextStatus[order.status]!.replaceAll("_", " ").toLowerCase()}</button>}{order.status === "OUT_FOR_DELIVERY" && <div className="mt-4 flex flex-wrap gap-2"><button className="btn-primary" onClick={() => void update(order.id, "DELIVERED")}><Truck size={16} /> Mark delivered</button><button className="btn-secondary" onClick={() => setFailure({ orderId: order.id, trackingNumber: order.trackingNumber, reason: "", note: "" })}><XCircle size={16} /> Report failed</button></div>}<p className="mt-4 text-xs text-slate-400">Last update {order.trackingEvents[0] ? dateTime(order.trackingEvents[0].createdAt) : "—"}</p></div>)}</div>
    {failure && <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-5"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-xl font-black">Report failed delivery</h2><p className="mt-1 text-sm text-slate-500">{failure.trackingNumber} will retain this attempt in its history.</p><label className="label mt-5">Failure reason<input autoFocus className="input mt-1 normal-case tracking-normal" value={failure.reason} onChange={event => setFailure({ ...failure, reason: event.target.value })} placeholder="Recipient unavailable" /></label><label className="label mt-4">Optional note<textarea className="input mt-1 normal-case tracking-normal" rows={3} value={failure.note} onChange={event => setFailure({ ...failure, note: event.target.value })} placeholder="Add delivery context" /></label><div className="mt-5 flex justify-end gap-2"><button className="btn-secondary" onClick={() => setFailure(null)}>Cancel</button><button className="btn-primary" disabled={!failure.reason.trim()} onClick={() => void update(failure.orderId, "FAILED", failure.reason, failure.note)}>Submit failure</button></div></div></div>}
  </div>;
}

function Address({ label, address, zone }: { label: string; address: any; zone: string }) { return <div className="flex gap-3"><span className="mt-0.5 shrink-0 text-xs font-bold uppercase tracking-wide text-coral">{label}</span><div><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{zone}</p><p className="mt-1 text-sm font-semibold">{[address.line1, address.line2, address.locality, address.city, address.state, address.postalCode].filter(Boolean).join(", ")}</p></div></div>; }
