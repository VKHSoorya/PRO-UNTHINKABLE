import type { Config } from "tailwindcss";
const config: Config = { content: ["./src/**/*.{ts,tsx}"], theme: { extend: { colors: { ink: "#10233f", mint: "#b9f5d0", coral: "#ff765d", sand: "#f7f7f2" }, boxShadow: { soft: "0 12px 30px rgba(16,35,63,.08)" } } }, plugins: [] };
export default config;
