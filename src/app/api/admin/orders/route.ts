import { requireRole } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { ok, fail } from "@/lib/utils/api";

export async function GET(request: Request) {
  try {
    await requireRole(["ADMIN"]);
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const search = url.searchParams.get("search")?.trim();
    const where: any = {};
    if (status) where.status = status;
    if (search) where.OR = [
      { trackingNumber: { contains: search, mode: "insensitive" } },
      { customer: { user: { name: { contains: search, mode: "insensitive" } } } },
      { customer: { user: { email: { contains: search, mode: "insensitive" } } } },
    ];
    return ok(await prisma.order.findMany({
      where,
      include: {
        customer: { include: { user: { select: { id: true, name: true, email: true, phone: true, active: true } } } },
        pickupZone: true,
        dropZone: true,
        pricingSnapshot: true,
        assignments: { where: { unassignedAt: null }, include: { agent: { include: { user: { select: { id: true, name: true, email: true, phone: true, active: true } } } } } },
      },
      orderBy: { createdAt: "desc" },
    }));
  } catch (error) {
    return fail(error);
  }
}
