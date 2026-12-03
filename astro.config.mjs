import svelte from "@astrojs/svelte";
import icon from "astro-icon";
import { defineConfig } from "astro/config";

// 部署在子路径时（例如 https://blog.attilio.cc/wows/）设置 BASE_PATH=/wows
const base = process.env.BASE_PATH || "/";

export default defineConfig({
	site: process.env.SITE_URL || "https://wows.attilio.cc",
	base,
	trailingSlash: "ignore",
	integrations: [
		svelte(),
		icon({
			include: {
				"material-symbols": [
					"anchor",
					"calendar-month",
					"workspace-premium",
					"sailing",
					"schedule",
					"swords",
					"percent",
					"destruction",
					"local-fire-department",
					"military-tech",
				],
			},
		}),
	],
	build: {
		inlineStylesheets: "auto",
	},
	compressHTML: true,
	devToolbar: { enabled: false },
});
