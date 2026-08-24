import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pro Unthinkable | Last-mile control", description: "A practical delivery operations platform." };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
