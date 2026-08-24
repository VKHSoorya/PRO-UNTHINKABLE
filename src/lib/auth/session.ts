import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

const COOKIE = "pro_session";
const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET || "development-only-secret-change-me-please");
export type SessionUser = { id: string; email: string; name: string; role: Role };

export async function createSession(user: SessionUser) {
  const token = await new SignJWT(user).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret());
  cookies().set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export function clearSession() { cookies().set(COOKIE, "", { httpOnly: true, expires: new Date(0), path: "/" }); }
export async function getSession(): Promise<SessionUser | null> {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, secret()); return { id: String(payload.id), email: String(payload.email), name: String(payload.name), role: payload.role as Role }; }
  catch { return null; }
}
export async function requireUser() { const session = await getSession(); if (!session) throw new AuthError("Authentication required", 401); return session; }
export async function requireRole(roles: Role[]) { const user = await requireUser(); if (!roles.includes(user.role)) throw new AuthError("You do not have permission for this action", 403); return user; }
export async function getUserWithProfile(id: string) { return prisma.user.findUnique({ where: { id }, include: { customerProfile: true, agentProfile: true } }); }
export class AuthError extends Error { constructor(message: string, public status = 401) { super(message); } }
