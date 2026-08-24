import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ok, fail } from "@/lib/utils/api";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  try {
    await requireRole(["ADMIN"]);
    const order = await prisma.order.findUnique({
      where: { id: params.id },
      include: {
        customer: { include: { user: { select: { id: true, name: true, email: true, phone: true, active: true } } } },
        pickupAddress: true,
        dropAddress: true,
        pickupZone: true,
        dropZone: true,
        pricingSnapshot: true,
        trackingEvents: { orderBy: { createdAt: "asc" }, include: { actor: { select: { name: true, role: true } } } },
        assignments: {
          orderBy: { assignedAt: "desc" },
          include: {
            agent: { include: { user: { select: { id: true, name: true, email: true, phone: true, active: true } } } },
            assignedBy: { select: { name: true, role: true } },
          },
        },
        attempts: { orderBy: { attemptNumber: "asc" } },
      },
    });
    if (!order) throw new Error("Order not found");
    return ok(order);
  } catch (error) {
    return fail(error);
  }
}
