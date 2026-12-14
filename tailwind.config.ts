import type { Config } from "tailwindcss";

// Tailwind v3 on purpose: v4 output (@layer, color-mix, lab(), @property)
// needs Chrome 111+ and renders completely unstyled in older Chrome /
// Android WebViews. v3 output works in far older browsers.
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [],
} satisfies Config;
