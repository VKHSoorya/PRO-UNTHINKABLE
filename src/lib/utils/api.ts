import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/auth/session";
export function ok<T>(data: T, status = 200) { return NextResponse.json({ success: true, data }, { status }); }
export function fail(error: unknown) { const status = error instanceof AuthError ? error.status : error instanceof ZodError ? 400 : 500; const message = error instanceof ZodError ? error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(", ") : error instanceof Error ? error.message : "Unexpected server error"; return NextResponse.json({ success: false, error: { message } }, { status }); }
export async function body(request: Request) { return request.json().catch(() => { throw new Error("Request body must be valid JSON"); }); }
