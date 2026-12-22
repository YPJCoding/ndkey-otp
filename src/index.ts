import { renderHomePage } from "./html.ts";
import { computeOtp, parseTokenInput, TokenParseError } from "./otp.ts";

const COMMON_SECURITY_HEADERS: Record<string, string> = {
	"Cache-Control": "no-store, no-cache, must-revalidate",
	Pragma: "no-cache",
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "no-referrer",
};

const JSON_SECURITY_HEADERS: Record<string, string> = {
	...COMMON_SECURITY_HEADERS,
	"Content-Type": "application/json; charset=utf-8",
};

const TEXT_SECURITY_HEADERS: Record<string, string> = {
	...COMMON_SECURITY_HEADERS,
	"Content-Type": "text/plain; charset=utf-8",
};

const HTML_SECURITY_HEADERS: Record<string, string> = {
	"Content-Type": "text/html; charset=utf-8",
	"Cache-Control": "no-store",
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "no-referrer",
	"Content-Security-Policy":
		"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src blob: data:; base-uri 'none'; form-action 'none';",
};

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: JSON_SECURITY_HEADERS,
	});
}

function textResponse(body: string, status = 200): Response {
	return new Response(body, {
		status,
		headers: TEXT_SECURITY_HEADERS,
	});
}

function formatOtpText(otp: string, nextOtp: string, remain: number, expired: boolean): string {
	const currentLine = expired
		? `当前：${otp}（剩余 ${remain} 秒，令牌已过期）`
		: `当前：${otp}（剩余 ${remain} 秒）`;
	return `${currentLine}\n下一组：${nextOtp}`;
}

async function handleOtpRequest(request: Request, url: URL): Promise<Response> {
	const format = (url.searchParams.get("format") ?? "text").toLowerCase();
	const wantJson = format === "json";
	const wantCode = format === "code";

	const replyError = (message: string, status: number): Response =>
		wantJson ? jsonResponse({ ok: false, error: message }, status) : textResponse(message, status);

	const contentType = request.headers.get("content-type") ?? "";
	const rawText = await request.text();

	if (!rawText.trim()) {
		return replyError("请求体不能为空，请传入二维码链接或 JSON", 400);
	}

	let payload: unknown = rawText;
	if (contentType.includes("application/json") || rawText.trim().startsWith("{")) {
		try {
			payload = JSON.parse(rawText);
		} catch {
			return replyError("JSON 格式错误", 400);
		}
	}

	try {
		const token = parseTokenInput(payload);
		const result = await computeOtp(token);
		const text = formatOtpText(result.otp, result.nextOtp, result.remain, result.expired);

		if (wantJson) {
			return jsonResponse({ ok: true, text, ...result }, 200);
		}
		if (wantCode) {
			return textResponse(result.otp, 200);
		}
		return textResponse(text, 200);
	} catch (error) {
		if (error instanceof TokenParseError) {
			return replyError(error.message, 400);
		}
		return replyError("计算动态码失败", 500);
	}
}

export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);
		const { pathname } = url;

		if (request.method === "GET" && (pathname === "/" || pathname === "/index.html")) {
			return new Response(renderHomePage(url.origin), {
				status: 200,
				headers: HTML_SECURITY_HEADERS,
			});
		}

		if (request.method === "GET" && pathname === "/health") {
			return jsonResponse({ ok: true });
		}

		if (pathname === "/api/otp") {
			if (request.method === "POST") {
				return handleOtpRequest(request, url);
			}
			return textResponse("请使用 POST 方法调用 /api/otp", 405);
		}

		return jsonResponse({ ok: false, error: "Not Found" }, 404);
	},
} satisfies ExportedHandler;
