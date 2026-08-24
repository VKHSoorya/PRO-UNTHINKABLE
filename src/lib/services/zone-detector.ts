import { prisma } from "@/lib/db/prisma";
import { geocodingProvider } from "@/lib/providers/geocoding";

export type AddressInput = { line1: string; line2?: string; locality?: string; postalCode?: string; city?: string; state?: string; latitude?: number; longitude?: number };
export type DetectedZone = { id: string; name: string; source: "postalCode" | "locality" | "cityState" | "coordinates" };
export type AreaMatch = { zone: { id: string; name: string }; name: string; postalCode: string | null; city: string | null; state: string | null; latitude: number | null; longitude: number | null };
const norm = (value?: string | null) => value?.trim().toLowerCase() || "";
function distance(aLat: number, aLon: number, bLat: number, bLon: number) { const r = 6371; const dLat = (bLat-aLat)*Math.PI/180; const dLon = (bLon-aLon)*Math.PI/180; const x = Math.sin(dLat/2)**2 + Math.cos(aLat*Math.PI/180)*Math.cos(bLat*Math.PI/180)*Math.sin(dLon/2)**2; return 2*r*Math.asin(Math.sqrt(x)); }
export function resolveZoneFromAreas(address: AddressInput, areas: AreaMatch[]): DetectedZone | null { const postal=norm(address.postalCode); if(postal){const hit=areas.find(a=>norm(a.postalCode)===postal);if(hit)return{id:hit.zone.id,name:hit.zone.name,source:"postalCode"};}const locality=norm(address.locality);if(locality){const hit=areas.find(a=>norm(a.name)===locality);if(hit)return{id:hit.zone.id,name:hit.zone.name,source:"locality"};}const city=norm(address.city),state=norm(address.state);if(city){const hit=areas.find(a=>norm(a.city)===city&&(!state||norm(a.state)===state));if(hit)return{id:hit.zone.id,name:hit.zone.name,source:"cityState"};}if(address.latitude!=null&&address.longitude!=null){const withCoords=areas.filter(a=>a.latitude!=null&&a.longitude!=null).sort((a,b)=>distance(address.latitude!,address.longitude!,a.latitude!,a.longitude!)-distance(address.latitude!,address.longitude!,b.latitude!,b.longitude!));if(withCoords[0])return{id:withCoords[0].zone.id,name:withCoords[0].zone.name,source:"coordinates"};}return null; }

export async function detectZone(address: AddressInput): Promise<DetectedZone> {
  const areas = await prisma.serviceArea.findMany({ where: { active: true, zone: { active: true } }, include: { zone: true } });
  const resolved = resolveZoneFromAreas(address, areas); if (resolved) return resolved;
  const coordinates = await geocodingProvider().geocode(address); if (coordinates) { const fromGeocode=resolveZoneFromAreas({...address,...coordinates},areas); if(fromGeocode)return fromGeocode; }
  throw new Error("We could not determine a supported delivery zone for this address. Add a PIN, locality, or city configured by an admin.");
}
