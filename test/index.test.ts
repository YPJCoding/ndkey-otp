import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vite-plus/test";
import { computeOtp, generateHmacSha1Otp, generateSm3Otp, parseTokenInput } from "../src/otp.ts";
import { sm3Hex } from "../src/sm3.ts";

const TEST_SEED = "0123456789abcdef0123456789abcdef01234567";

function toBase64Url(str: string): string {
	const bytes = new TextEncoder().encode(str);
	let bin = "";
	for (const b of bytes) bin += String.fromCharCode(b);
	return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

describe("SM3 (GM/T 0004-2012)", () => {
	it("matches official SM3 test vector for 'abc'", () => {
		const digest = sm3Hex(new TextEncoder().encode("abc"));
		expect(digest).toBe("66c7f0f462eeedd9d1f2d46bdc10e4e24167c4875cf2f7a2297da02b8f4ba8e0");
	});
});

describe("OTP algorithms", () => {
	it("matches Ningdun SM3 (crypto=2) reference vectors", () => {
		expect(generateSm3Otp(TEST_SEED, 0, 8)).toBe("13547179");
		expect(generateSm3Otp(TEST_SEED, 1, 8)).toBe("33345524");
		expect(generateSm3Otp(TEST_SEED, 12345678, 8)).toBe("08311223");
		expect(generateSm3Otp(TEST_SEED, 29964044, 8)).toBe("34395236");
		expect(generateSm3Otp(TEST_SEED, 29964044, 6)).toBe("395236");
	});

	it("matches RFC 6238 HMAC-SHA1 (crypto=1) test vectors", async () => {
		// RFC 6238 Appendix B: ASCII "12345678901234567890"
		const rfcSeed = "3132333435363738393031323334353637383930";
		expect(await generateHmacSha1Otp(rfcSeed, 1, 8)).toBe("94287082");
		expect(await generateHmacSha1Otp(rfcSeed, 37037036, 8)).toBe("07081804");
		expect(await generateHmacSha1Otp(rfcSeed, 37037037, 8)).toBe("14050471");
		expect(await generateHmacSha1Otp(rfcSeed, 41152263, 8)).toBe("89005924");
	});
});

describe("Token parsing", () => {
	it("parses full Ningdun QR URL", async () => {
		const payload = {
			version: 1,
			serviceId: "TEST_SERVICE",
			companyName: "测试企业",
			activationMethod: 1,
			token: {
				serial: "0000000001",
				crypto: 2,
				seed: TEST_SEED,
				timeStep: 60,
				passwordLength: 8,
			},
		};
		const url = `https://mtc.ndkey.com/mtc/appDownload/index.html#${toBase64Url(JSON.stringify(payload))}`;
		const parsed = parseTokenInput(url);
		expect(parsed.companyName).toBe("测试企业");
		expect(parsed.crypto).toBe(2);
		expect(parsed.passwordLength).toBe(8);

		const result = await computeOtp(parsed, 29964044 * 60 * 1000 + 15_000);
		expect(result.otp).toBe("34395236");
		expect(result.nextOtp).toBe(generateSm3Otp(TEST_SEED, 29964045, 8));
		expect(result.remain).toBe(45);
	});

	it("parses otpauth://totp URI", () => {
		const parsed = parseTokenInput(
			"otpauth://totp/Example:alice@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Example&digits=6&period=30",
		);
		expect(parsed.crypto).toBe(1);
		expect(parsed.timeStep).toBe(30);
		expect(parsed.passwordLength).toBe(6);
		expect(parsed.companyName).toBe("Example");
	});

	it("rejects online activationMethod != 1", () => {
		const b64 = toBase64Url(JSON.stringify({ activationMethod: 2, serviceId: "X" }));
		expect(() => parseTokenInput(`https://mtc.ndkey.com/#${b64}`)).toThrow("在线激活模式");
	});
});

describe("Worker HTTP endpoints", () => {
	it("serves PWA home page with security headers", async () => {
		const res = await SELF.fetch("https://example.com/");
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toContain("text/html");
		expect(res.headers.get("cache-control")).toContain("no-store");
		const html = await res.text();
		expect(html).toContain("宁盾动态令牌");
		expect(html).toContain("https://example.com/api/otp");
	});

	it("returns formatted text by default via POST /api/otp", async () => {
		const b64 = toBase64Url(
			JSON.stringify({
				activationMethod: 1,
				companyName: "Demo Corp",
				token: {
					serial: "123456",
					crypto: 2,
					seed: TEST_SEED,
					timeStep: 60,
					passwordLength: 8,
				},
			}),
		);
		const res = await SELF.fetch("https://example.com/api/otp", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ qr: `https://mtc.ndkey.com/index.html#${b64}` }),
		});
		expect(res.status).toBe(200);
		expect(res.headers.get("content-type")).toContain("text/plain");
		expect(res.headers.get("cache-control")).toContain("no-store");
		const text = await res.text();
		expect(text).toMatch(/^当前：\d{8}（剩余 \d+ 秒）\n下一组：\d{8}$/);
	});

	it("supports ?format=code and ?format=json on POST /api/otp", async () => {
		const b64 = toBase64Url(
			JSON.stringify({
				activationMethod: 1,
				token: {
					crypto: 2,
					seed: TEST_SEED,
					timeStep: 60,
					passwordLength: 8,
				},
			}),
		);
		const qr = `https://mtc.ndkey.com/index.html#${b64}`;

		const codeRes = await SELF.fetch("https://example.com/api/otp?format=code", {
			method: "POST",
			headers: { "content-type": "text/plain" },
			body: qr,
		});
		expect(codeRes.status).toBe(200);
		expect(await codeRes.text()).toMatch(/^\d{8}$/);

		const jsonRes = await SELF.fetch("https://example.com/api/otp?format=json", {
			method: "POST",
			headers: { "content-type": "text/plain" },
			body: qr,
		});
		expect(jsonRes.status).toBe(200);
		const data = (await jsonRes.json()) as {
			ok: boolean;
			otp: string;
			nextOtp: string;
			text: string;
			crypto: number;
		};
		expect(data.ok).toBe(true);
		expect(data.otp).toMatch(/^\d{8}$/);
		expect(data.nextOtp).toMatch(/^\d{8}$/);
		expect(data.text).toContain(data.otp);
		expect(data.text).toContain(data.nextOtp);
		expect(data.crypto).toBe(2);
	});

	it("returns 400 on invalid input and 405 on GET /api/otp", async () => {
		const getRes = await SELF.fetch("https://example.com/api/otp");
		expect(getRes.status).toBe(405);

		const badRes = await SELF.fetch("https://example.com/api/otp", {
			method: "POST",
			body: "not-a-valid-qr",
		});
		expect(badRes.status).toBe(400);
	});
});
