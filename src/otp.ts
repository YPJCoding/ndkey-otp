import { sm3Words } from "./sm3.ts";

export interface ParsedToken {
	seed: string;
	crypto: 1 | 2;
	timeStep: number;
	passwordLength: number;
	serial?: string;
	companyName?: string;
	serviceId?: string;
	expireTime?: number;
}

export interface OtpResult {
	otp: string;
	nextOtp: string;
	remain: number;
	timeStep: number;
	counter: number;
	crypto: 1 | 2;
	digits: number;
	serial?: string;
	companyName?: string;
	expired: boolean;
	expireTime?: number;
}

export class TokenParseError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "TokenParseError";
	}
}

const POWERS_OF_10 = [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9];
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function hexToBytes(hex: string): Uint8Array {
	const clean = hex.trim();
	if (clean.length === 0 || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
		throw new TokenParseError("seed 必须是偶长度的十六进制字符串");
	}
	const out = new Uint8Array(clean.length / 2);
	for (let i = 0; i < out.length; i++) {
		out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
	}
	return out;
}

function bytesToHex(bytes: Uint8Array): string {
	let hex = "";
	for (let i = 0; i < bytes.length; i++) {
		hex += bytes[i].toString(16).padStart(2, "0");
	}
	return hex;
}

function base32ToHex(base32: string): string {
	const clean = base32.toUpperCase().replace(/[\s=-]+/g, "");
	let bits = 0;
	let value = 0;
	const out: number[] = [];

	for (let i = 0; i < clean.length; i++) {
		const idx = BASE32_ALPHABET.indexOf(clean[i]);
		if (idx === -1) {
			throw new TokenParseError("无效的 Base32 密钥");
		}
		value = (value << 5) | idx;
		bits += 5;
		if (bits >= 8) {
			bits -= 8;
			out.push((value >>> bits) & 0xff);
		}
	}

	if (out.length === 0) {
		throw new TokenParseError("密钥不能为空");
	}
	return bytesToHex(new Uint8Array(out));
}

function decodeBase64UrlToUtf8(b64: string): string {
	const normalized = b64.trim().replace(/-/g, "+").replace(/_/g, "/");
	const padLen = (4 - (normalized.length % 4)) % 4;
	const padded = normalized + "=".repeat(padLen);

	let binary: string;
	try {
		binary = atob(padded);
	} catch {
		throw new TokenParseError("激活码 Base64 解码失败");
	}

	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	return new TextDecoder().decode(bytes);
}

function validateAndNormalize(raw: Record<string, unknown>): ParsedToken {
	const activationMethod = raw.activationMethod;
	if (typeof activationMethod === "number" && activationMethod !== 1) {
		throw new TokenParseError(
			`暂不支持在线激活模式 (activationMethod=${activationMethod})，仅支持内置种子的离线激活二维码`,
		);
	}

	const tokenObj =
		raw.token && typeof raw.token === "object" ? (raw.token as Record<string, unknown>) : raw;

	const seed = typeof tokenObj.seed === "string" ? tokenObj.seed.trim() : "";
	if (
		!seed ||
		seed.length < 16 ||
		seed.length > 200 ||
		seed.length % 2 !== 0 ||
		!/^[0-9a-fA-F]+$/.test(seed)
	) {
		throw new TokenParseError("未找到有效的令牌 seed（需为偶长度十六进制字符串）");
	}

	const rawCrypto = tokenObj.crypto ?? 1;
	if (rawCrypto !== 1 && rawCrypto !== 2) {
		throw new TokenParseError(
			`不支持的加密算法类型: ${JSON.stringify(rawCrypto)}（仅支持 1=HMAC-SHA1, 2=SM3）`,
		);
	}

	const timeStep = Number(tokenObj.timeStep ?? 60);
	if (!Number.isInteger(timeStep) || timeStep < 10 || timeStep > 86400) {
		throw new TokenParseError("timeStep 无效（需在 10~86400 秒之间）");
	}

	const passwordLength = Number(tokenObj.passwordLength ?? (rawCrypto === 2 ? 8 : 6));
	if (!Number.isInteger(passwordLength) || passwordLength < 3 || passwordLength > 9) {
		throw new TokenParseError("passwordLength 无效（需在 3~9 位之间）");
	}

	const expireTime =
		typeof tokenObj.expireTime === "number" && Number.isFinite(tokenObj.expireTime)
			? tokenObj.expireTime
			: undefined;

	return {
		seed: seed.toLowerCase(),
		crypto: rawCrypto,
		timeStep,
		passwordLength,
		serial: typeof tokenObj.serial === "string" ? tokenObj.serial : undefined,
		companyName: typeof raw.companyName === "string" ? raw.companyName : undefined,
		serviceId: typeof raw.serviceId === "string" ? raw.serviceId : undefined,
		expireTime,
	};
}

function parseOtpAuthUri(uri: string): ParsedToken {
	let parsed: URL;
	try {
		parsed = new URL(uri);
	} catch {
		throw new TokenParseError("无效的 otpauth URI");
	}
	if (parsed.hostname.toLowerCase() !== "totp") {
		throw new TokenParseError("仅支持 otpauth://totp 类型");
	}
	const secret = parsed.searchParams.get("secret");
	if (!secret) {
		throw new TokenParseError("otpauth URI 缺少 secret 参数");
	}
	const period = Number(parsed.searchParams.get("period") ?? "30");
	const digits = Number(parsed.searchParams.get("digits") ?? "6");
	const issuer = parsed.searchParams.get("issuer") ?? undefined;
	const label = decodeURIComponent(parsed.pathname.replace(/^\/+/, "")) || undefined;

	return validateAndNormalize({
		companyName: issuer ?? label,
		serial: label,
		seed: base32ToHex(secret),
		crypto: 1,
		timeStep: period,
		passwordLength: digits,
	});
}

export function parseTokenInput(input: unknown): ParsedToken {
	if (input && typeof input === "object" && !Array.isArray(input)) {
		const obj = input as Record<string, unknown>;
		if (typeof obj.qr === "string") {
			return parseTokenInput(obj.qr);
		}
		return validateAndNormalize(obj);
	}

	if (typeof input !== "string") {
		throw new TokenParseError("请提供二维码链接、激活码文本或令牌参数");
	}

	const trimmed = input.trim();
	if (!trimmed) {
		throw new TokenParseError("输入内容不能为空");
	}

	if (/^otpauth:\/\//i.test(trimmed)) {
		return parseOtpAuthUri(trimmed);
	}

	if (trimmed.startsWith("{")) {
		let obj: unknown;
		try {
			obj = JSON.parse(trimmed);
		} catch {
			throw new TokenParseError("JSON 解析失败");
		}
		return parseTokenInput(obj);
	}

	// Extract fragment after '#' if present (e.g. https://mtc.ndkey.com/...#<base64url>)
	let payload = trimmed;
	const hashIdx = trimmed.indexOf("#");
	if (hashIdx !== -1) {
		payload = trimmed.slice(hashIdx + 1).replace(/#.*$/, "");
	}

	const decoded = decodeBase64UrlToUtf8(payload);
	let jsonObj: unknown;
	try {
		jsonObj = JSON.parse(decoded);
	} catch {
		throw new TokenParseError("二维码内容不是有效的宁盾令牌格式");
	}
	return parseTokenInput(jsonObj);
}

/**
 * Ningdun SM3 OTP (crypto = 2)
 * Matches mini-program FC59EA47D3B4B9CF9A3F82405E586374.js
 */
export function generateSm3Otp(seedHex: string, counter: number, digits: number): string {
	const tHex = counter.toString(16).padStart(16, "0");
	const input = hexToBytes(`${seedHex}${tHex}0000000000000000`);
	const words = sm3Words(input);

	let sum = 0;
	for (let i = 0; i < 8; i++) {
		sum = (sum + words[i]) >>> 0;
	}

	const code = sum % POWERS_OF_10[digits];
	return String(code).padStart(digits, "0");
}

/**
 * Standard RFC 6238 HMAC-SHA1 TOTP (crypto = 1)
 * Matches mini-program 232E7315D3B4B9CF45481B1225586374.js
 */
export async function generateHmacSha1Otp(
	seedHex: string,
	counter: number,
	digits: number,
): Promise<string> {
	const keyBytes = hexToBytes(seedHex);
	const msg = new Uint8Array(8);
	const dv = new DataView(msg.buffer);
	dv.setUint32(0, Math.floor(counter / 0x100000000) >>> 0, false);
	dv.setUint32(4, counter >>> 0, false);

	const cryptoKey = await crypto.subtle.importKey(
		"raw",
		keyBytes,
		{ name: "HMAC", hash: "SHA-1" },
		false,
		["sign"],
	);
	const sig = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, msg));

	const offset = sig[sig.length - 1] & 0x0f;
	const binary =
		((sig[offset] & 0x7f) << 24) |
		((sig[offset + 1] & 0xff) << 16) |
		((sig[offset + 2] & 0xff) << 8) |
		(sig[offset + 3] & 0xff);

	const code = binary % POWERS_OF_10[digits];
	return String(code).padStart(digits, "0");
}

export async function computeOtp(token: ParsedToken, nowMs = Date.now()): Promise<OtpResult> {
	const nowSec = Math.floor(nowMs / 1000);
	const counter = Math.floor(nowSec / token.timeStep);
	const remain = (counter + 1) * token.timeStep - nowSec;
	const expired = Boolean(token.expireTime && token.expireTime > 0 && token.expireTime < nowMs);

	const [otp, nextOtp] =
		token.crypto === 2
			? [
					generateSm3Otp(token.seed, counter, token.passwordLength),
					generateSm3Otp(token.seed, counter + 1, token.passwordLength),
				]
			: await Promise.all([
					generateHmacSha1Otp(token.seed, counter, token.passwordLength),
					generateHmacSha1Otp(token.seed, counter + 1, token.passwordLength),
				]);

	return {
		otp,
		nextOtp,
		remain,
		timeStep: token.timeStep,
		counter,
		crypto: token.crypto,
		digits: token.passwordLength,
		serial: token.serial,
		companyName: token.companyName,
		expired,
		expireTime: token.expireTime,
	};
}
