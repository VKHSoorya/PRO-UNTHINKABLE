import { NextRequest, NextResponse } from "next/server";
export function middleware(request:NextRequest){const pathname=request.nextUrl.pathname;if(["/customer","/admin","/agent"].some(p=>pathname===p||pathname.startsWith(p+"/"))&&!request.cookies.has("pro_session"))return NextResponse.redirect(new URL("/login",request.url));return NextResponse.next();}
export const config={matcher:["/customer/:path*","/admin/:path*","/agent/:path*"]};
