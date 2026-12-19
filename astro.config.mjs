import { defineConfig } from "astro/config";
import react from "@astrojs/react";
export default defineConfig({
  site: "https://dhananjay-dhawale.github.io",
  base: "/starry-night-in-pune/",
  integrations: [react()],
});
