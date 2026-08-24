import { hash } from "bcryptjs";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ok, fail, body } from "@/lib/utils/api";

const agentSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().email(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(8),
  agentCode: z.string().trim().min(2).max(30),
  zoneId: z.string().nullable().optional(),
  availability: z.enum(["AVAILABLE", "BUSY", "OFFLINE"]),
  capacity: z.number().int().positive().max(100),
  active: z.boolean(),
});

const agentSelect = { id: true, name: true, email: true, phone: true, active: true, role: true } as const;

export async function GET() {
  try {
    await requireRole(["ADMIN"]);
    return ok(await prisma.deliveryAgentProfile.findMany({ include: { user: { select: agentSelect }, currentZone: true, _count: { select: { assignments: { where: { unassignedAt: null } } } } }, orderBy: { agentCode: "asc" } }));
  } catch (error) { return fail(error); }
}

export async function POST(request: Request) {
  try {
    await requireRole(["ADMIN"]);
    const input = agentSchema.parse(await body(request));
    if (input.zoneId && !(await prisma.zone.findFirst({ where: { id: input.zoneId, active: true } }))) throw new Error("Select an active zone");
    const passwordHash = await hash(input.password, 12);
    const created = await prisma.$transaction(async tx => {
      const user = await tx.user.create({ data: { name: input.name, email: input.email.toLowerCase(), phone: input.phone || null, passwordHash, role: "DELIVERY_AGENT", active: input.active } });
      return tx.deliveryAgentProfile.create({ data: { userId: user.id, agentCode: input.agentCode, currentZoneId: input.zoneId || null, availability: input.availability, capacity: input.capacity }, include: { user: { select: agentSelect }, currentZone: true, _count: { select: { assignments: { where: { unassignedAt: null } } } } } });
    });
    return ok(created, 201);
  } catch (error) { return fail(error); }
}
