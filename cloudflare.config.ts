import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "ndkey-otp",
		compatibilityDate: "2026-11-17",
		entrypoint,
		domains: ["ndkey-otp.ypjcoding.com"],
	},
});
