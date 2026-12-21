import { renderHomePage } from "./html.ts";
import { computeOtp, parseTokenInput, TokenParseError } from "./otp.ts";

const JSON_SECURITY_HEADERS: Record<string, string> = {
	"Content-Type": "application/json; charset=utf-8",
	"Cache-Control": "no-store, no-cache, must-revalidate",
	Pragma: "no-cache",
	"X-Content-Type-Options": "nosniff",
	"Referrer-Policy": "no-referrer",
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

async function handleOtpRequest(request: Request): Promise<Response> {
	const contentType = request.headers.get("content-type") ?? "";
	const rawText = await request.text();

	if (!rawText.trim()) {
		return jsonResponse({ ok: false, error: "请求体不能为空，请传入二维码链接或 JSON" }, 400);
	}

	let payload: unknown = rawText;
	if (contentType.includes("application/json") || rawText.trim().startsWith("{")) {
		try {
			payload = JSON.parse(rawText);
		} catch {
			return jsonResponse({ ok: false, error: "JSON 格式错误" }, 400);
		}
	}

	try {
		const token = parseTokenInput(payload);
		const result = await computeOtp(token);
		return jsonResponse({ ok: true, ...result }, 200);
	} catch (error) {
		if (error instanceof TokenParseError) {
			return jsonResponse({ ok: false, error: error.message }, 400);
		}
		return jsonResponse({ ok: false, error: "计算动态码失败" }, 500);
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
				return handleOtpRequest(request);
			}
			return jsonResponse({ ok: false, error: "请使用 POST 方法调用 /api/otp" }, 405);
		}

		return jsonResponse({ ok: false, error: "Not Found" }, 404);
	},
} satisfies ExportedHandler;
