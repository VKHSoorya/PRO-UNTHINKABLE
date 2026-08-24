import { hash } from "bcryptjs";
import { z } from "zod";
import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ok, fail, body } from "@/lib/utils/api";

const updateSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().email(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(8).optional().or(z.literal("")),
  agentCode: z.string().trim().min(2).max(30),
  zoneId: z.string().nullable().optional(),
  availability: z.enum(["AVAILABLE", "BUSY", "OFFLINE"]),
  capacity: z.number().int().positive().max(100),
  active: z.boolean(),
});

const agentSelect = { id: true, name: true, email: true, phone: true, active: true, role: true } as const;

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  try {
    await requireRole(["ADMIN"]);
    const input = updateSchema.parse(await body(request));
    if (input.zoneId && !(await prisma.zone.findFirst({ where: { id: input.zoneId, active: true } }))) throw new Error("Select an active zone");
    const updated = await prisma.$transaction(async tx => {
      const agent = await tx.deliveryAgentProfile.findUnique({ where: { id: params.id } });
      if (!agent) throw new Error("Agent not found");
      const passwordHash = input.password ? await hash(input.password, 12) : undefined;
      await tx.user.update({ where: { id: agent.userId }, data: { name: input.name, email: input.email.toLowerCase(), phone: input.phone || null, active: input.active, ...(passwordHash ? { passwordHash } : {}) } });
      return tx.deliveryAgentProfile.update({ where: { id: params.id }, data: { agentCode: input.agentCode, currentZoneId: input.zoneId || null, availability: input.availability, capacity: input.capacity }, include: { user: { select: agentSelect }, currentZone: true, _count: { select: { assignments: { where: { unassignedAt: null } } } } } });
    });
    return ok(updated);
  } catch (error) { return fail(error); }
}
