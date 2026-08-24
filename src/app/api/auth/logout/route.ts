import { clearSession } from "@/lib/auth/session"; import { ok } from "@/lib/utils/api"; export async function POST(){clearSession();return ok({loggedOut:true});}
