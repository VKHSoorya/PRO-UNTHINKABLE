import { OrderType, PaymentType, ZoneRelationship } from "@prisma/client";
import { AddressInput, detectZone } from "@/lib/services/zone-detector";

export type RateCardLike = { id: string; orderType: OrderType; relationship: ZoneRelationship; minWeight: number; maxWeight: number | null; baseRate: number | { toString(): string }; perKgRate: number | { toString(): string } | null };
export type CodLike = { flatAmount: number | { toString(): string }; percentage: number | { toString(): string } | null };
export type CalculatorDeps = { detect: (address: AddressInput) => Promise<{ id: string; name: string; source: string }>; findRate: (type: OrderType, relationship: ZoneRelationship, weight: number) => Promise<RateCardLike | null>; findCod: (type: OrderType) => Promise<CodLike | null> };
export type QuoteInput = { pickup: AddressInput; drop: AddressInput; lengthCm: number; breadthCm: number; heightCm: number; actualWeightKg: number; orderType: OrderType; paymentType: PaymentType };
export type Quote = { pickupZone: { id: string; name: string; source: string }; dropZone: { id: string; name: string; source: string }; relationship: ZoneRelationship; actualWeightKg: number; volumetricWeightKg: number; billableWeightKg: number; rateCardId: string; rateCardLabel: string; baseCharge: number; weightCharge: number; codSurcharge: number; totalCharge: number };
const n = (v: number | { toString(): string } | null | undefined) => Number(v ?? 0);
export async function calculateQuote(input: QuoteInput, deps: CalculatorDeps): Promise<Quote> {
  const [pickupZone, dropZone] = await Promise.all([deps.detect(input.pickup), deps.detect(input.drop)]);
  const relationship = pickupZone.id === dropZone.id ? ZoneRelationship.INTRA_ZONE : ZoneRelationship.INTER_ZONE;
  const volumetricWeightKg = Number(((input.lengthCm * input.breadthCm * input.heightCm) / 5000).toFixed(3));
  const billableWeightKg = Math.max(input.actualWeightKg, volumetricWeightKg);
  const card = await deps.findRate(input.orderType, relationship, billableWeightKg);
  if (!card) throw new Error("No active rate card is configured for this weight and route.");
  const baseCharge = Number(n(card.baseRate).toFixed(2)), weightCharge = Number((n(card.perKgRate) * billableWeightKg).toFixed(2));
  const cod = input.paymentType === PaymentType.COD ? await deps.findCod(input.orderType) : null;
  const codSurcharge = cod ? Number((n(cod.flatAmount) + (baseCharge + weightCharge) * n(cod.percentage) / 100).toFixed(2)) : 0;
  return { pickupZone, dropZone, relationship, actualWeightKg: input.actualWeightKg, volumetricWeightKg, billableWeightKg, rateCardId: card.id, rateCardLabel: `${card.orderType} ${card.relationship} · ${card.minWeight}–${card.maxWeight ?? "∞"} kg`, baseCharge, weightCharge, codSurcharge, totalCharge: Number((baseCharge + weightCharge + codSurcharge).toFixed(2)) };
}
export const prismaCalculatorDeps: CalculatorDeps = { detect: detectZone, findRate: async (orderType, relationship, weight) => { const now = new Date(); return (await (await import("@/lib/db/prisma")).prisma.rateCard.findFirst({ where: { orderType, relationship, active: true, minWeight: { lte: weight }, OR: [{ maxWeight: null }, { maxWeight: { gt: weight } }], effectiveFrom: { lte: now }, AND: [{ OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }] }] }, orderBy: { minWeight: "desc" } })) as RateCardLike | null; }, findCod: async (orderType) => { const now = new Date(); return (await (await import("@/lib/db/prisma")).prisma.codSurcharge.findFirst({ where: { orderType, active: true, effectiveFrom: { lte: now }, OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }] }, orderBy: { createdAt: "desc" } })) as CodLike | null; } };
