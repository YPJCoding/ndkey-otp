export function renderHomePage(origin: string): string {
	const apiUrl = `${origin}/api/otp`;

	return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="default" />
<meta name="apple-mobile-web-app-title" content="动态令牌" />
<title>宁盾动态令牌</title>
<style>
  :root {
    color-scheme: light dark;
    --bg: #f2f2f7;
    --card: #ffffff;
    --text: #1c1c1e;
    --muted: #6e6e73;
    --line: #e5e5ea;
    --accent: #007aff;
    --danger: #ff3b30;
    --success: #34c759;
    --input: #f2f2f7;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --bg: #000000;
      --card: #1c1c1e;
      --text: #f2f2f7;
      --muted: #8e8e93;
      --line: #2c2c2e;
      --input: #2c2c2e;
    }
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif;
    background: var(--bg);
    color: var(--text);
    min-height: 100vh;
    padding: 20px 16px 40px;
  }
  .wrap { max-width: 480px; margin: 0 auto; }
  header { text-align: center; margin-bottom: 18px; }
  h1 { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
  .subtitle { font-size: 13px; color: var(--muted); }
  .tabs {
    display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
    background: var(--line); padding: 4px; border-radius: 12px; margin-bottom: 16px;
  }
  .tab {
    border: none; background: transparent; color: var(--muted);
    font-size: 14px; font-weight: 600; padding: 9px 12px; border-radius: 9px; cursor: pointer;
  }
  .tab.active { background: var(--card); color: var(--text); box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
  .panel { display: none; }
  .panel.active { display: block; }
  .card {
    background: var(--card); border-radius: 18px; padding: 18px;
    box-shadow: 0 6px 24px rgba(0,0,0,0.06); margin-bottom: 14px;
  }
  .token-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 12px; }
  .token-title { font-size: 15px; font-weight: 600; color: var(--accent); word-break: break-all; }
  .token-meta { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .del-btn {
    border: none; background: transparent; color: var(--muted);
    font-size: 12px; padding: 4px 8px; border-radius: 8px; cursor: pointer; flex-shrink: 0;
  }
  .del-btn:hover { color: var(--danger); }
  .otp {
    font-size: 36px; font-weight: 700; letter-spacing: 3px;
    font-variant-numeric: tabular-nums; text-align: center;
    padding: 8px 0 14px; cursor: pointer; user-select: all;
  }
  .bar-bg { height: 6px; border-radius: 3px; background: var(--line); overflow: hidden; margin-bottom: 8px; }
  .bar { height: 100%; width: 100%; background: var(--accent); transition: width 0.25s linear, background-color 0.25s; }
  .bar.warn { background: var(--danger); }
  .token-foot { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--muted); }
  .copy-btn {
    border: none; background: var(--accent); color: #fff;
    font-size: 13px; font-weight: 600; padding: 7px 14px; border-radius: 10px; cursor: pointer;
  }
  .copy-btn:active, .primary-btn:active { opacity: 0.85; }
  textarea, input[type="text"] {
    width: 100%; border: 1px solid var(--line); background: var(--input); color: var(--text);
    border-radius: 12px; padding: 11px 12px; font-size: 14px; font-family: inherit;
    resize: vertical; outline: none; margin-bottom: 10px;
  }
  textarea:focus, input[type="text"]:focus { border-color: var(--accent); }
  .row { display: flex; gap: 8px; }
  .primary-btn {
    flex: 1; border: none; background: var(--accent); color: #fff;
    font-size: 15px; font-weight: 600; padding: 12px; border-radius: 12px; cursor: pointer;
  }
  .secondary-btn {
    border: 1px solid var(--line); background: var(--card); color: var(--text);
    font-size: 14px; font-weight: 600; padding: 12px 14px; border-radius: 12px; cursor: pointer;
  }
  .empty { text-align: center; color: var(--muted); padding: 28px 12px; font-size: 14px; }
  .msg { font-size: 13px; margin-top: 8px; min-height: 18px; }
  .msg.ok { color: var(--success); }
  .msg.err { color: var(--danger); }
  .code-box {
    background: var(--input); border: 1px solid var(--line); border-radius: 10px;
    padding: 10px 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px; word-break: break-all; margin: 8px 0 12px;
  }
  ol { padding-left: 20px; font-size: 14px; line-height: 1.75; }
  ol li { margin-bottom: 6px; }
  .badge {
    display: inline-block; font-size: 11px; font-weight: 600; padding: 2px 7px;
    border-radius: 6px; background: rgba(0,122,255,0.12); color: var(--accent); margin-bottom: 8px;
  }
  .privacy { font-size: 12px; color: var(--muted); line-height: 1.6; margin-top: 10px; }
  .toast {
    position: fixed; left: 50%; bottom: 28px; transform: translateX(-50%) translateY(20px);
    background: rgba(28,28,30,0.92); color: #fff; padding: 10px 18px; border-radius: 999px;
    font-size: 13px; opacity: 0; pointer-events: none; transition: all 0.2s ease;
  }
  .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>宁盾动态令牌</h1>
    <div class="subtitle">支持国密 SM3 / HMAC-SHA1 · 零存储隐私优先</div>
  </header>

  <div class="tabs">
    <button class="tab active" data-tab="local">本地令牌（离线）</button>
    <button class="tab" data-tab="shortcut">iOS 快捷指令</button>
  </div>

  <section id="panel-local" class="panel active">
    <div id="token-list"></div>

    <div class="card">
      <div class="badge">纯浏览器本地计算 · 不上传服务器</div>
      <input type="text" id="label-input" placeholder="自定义备注（可选，默认使用企业名）" />
      <textarea id="qr-input" rows="3" placeholder="粘贴宁盾二维码链接、激活码文本，或 otpauth://totp/..."></textarea>
      <div class="row">
        <button class="primary-btn" id="add-btn">添加令牌</button>
        <button class="secondary-btn" id="scan-img-btn" style="display:none">从图片识别</button>
        <input type="file" id="qr-file" accept="image/*" style="display:none" />
      </div>
      <div class="msg" id="add-msg"></div>
      <div class="privacy">所有令牌仅保存在当前浏览器的 localStorage 中，断网也可用。在 Safari 中点击「分享 → 添加到主屏幕」即可像 App 一样使用。</div>
    </div>
  </section>

  <section id="panel-shortcut" class="panel">
    <div class="card">
      <div class="badge">点击快捷指令 → 1 秒弹窗并自动复制</div>
      <div style="font-size:14px;font-weight:600;margin-bottom:4px;">无状态计算接口</div>
      <div class="code-box" id="api-url">POST ${apiUrl}</div>
      <button class="primary-btn" style="width:100%;margin-bottom:14px;" id="copy-api-btn">复制接口地址</button>

      <div style="font-size:14px;font-weight:600;margin-bottom:8px;">iOS 快捷指令配置步骤（首次自动扫码，之后一键出码）</div>
      <ol>
        <li>添加 <strong>获取文件</strong>：路径填 <code>ndkey_token.txt</code>（在 Shortcuts 文件夹），<strong>关闭</strong>「找不到文件时报错」。</li>
        <li>添加 <strong>如果</strong>「文件」<em>没有任何值</em>：
          <br />① 添加 <strong>扫描二维码或条形码</strong>
          <br />② 添加 <strong>存储文件</strong>：将扫描结果保存为 <code>ndkey_token.txt</code>（开启覆盖）
        </li>
        <li>在「如果」下方添加 <strong>获取 URL 内容</strong>：
          <br />• URL 填上方接口地址
          <br />• 方法选 <strong>POST</strong>，请求体选 <strong>文件</strong>（直接选第 1/2 步的二维码文本即可，或 JSON <code>{"qr": "..."}</code>）
        </li>
        <li>添加 <strong>获取词典值</strong>：键名填 <code>otp</code>，再取一次键名 <code>remain</code>。</li>
        <li>添加 <strong>拷贝到剪贴板</strong>：拷贝 <code>otp</code>。</li>
        <li>添加 <strong>显示通知</strong>：内容填 <code>动态码：[otp]（剩余 [remain] 秒，已复制）</code>。</li>
      </ol>
      <div class="privacy">隐私说明：快捷指令仅将二维码原文通过 HTTPS POST 发送到本接口，Worker 仅在内存中完成 SM3 / HMAC-SHA1 计算并立即丢弃，不落库、不记录任何请求体日志、禁用缓存。如需 100% 不经服务器，请切换到「本地令牌」标签页。</div>
    </div>
  </section>
</div>

<div class="toast" id="toast"></div>

<script>
const STORAGE_KEY = "ndkey_otp_tokens_v1";
const POWERS = [1, 10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9];
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function toast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 1800);
}

function rotl(x, n) { const s = n & 31; return s === 0 ? x >>> 0 : ((x << s) | (x >>> (32 - s))) >>> 0; }
function P0(x) { return (x ^ rotl(x, 9) ^ rotl(x, 17)) >>> 0; }
function P1(x) { return (x ^ rotl(x, 15) ^ rotl(x, 23)) >>> 0; }
function FF(x, y, z, j) { return j < 16 ? (x ^ y ^ z) >>> 0 : ((x & y) | (x & z) | (y & z)) >>> 0; }
function GG(x, y, z, j) { return j < 16 ? (x ^ y ^ z) >>> 0 : ((x & y) | (~x & z)) >>> 0; }

function hexToBytes(hex) {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function sm3Words(bytes) {
  const bitLen = bytes.length * 8;
  const padLen = (bytes.length + 9 + 63) & ~63;
  const msg = new Uint8Array(padLen);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const dv = new DataView(msg.buffer);
  dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000) >>> 0, false);
  dv.setUint32(padLen - 4, bitLen >>> 0, false);

  let V = [0x7380166f, 0x4914b2b9, 0x172442d7, 0xda8a0600, 0xa96f30bc, 0x163138aa, 0xe38dee4d, 0xb0fb0e4e];
  const W = new Uint32Array(68);
  const W1 = new Uint32Array(64);

  for (let off = 0; off < msg.length; off += 64) {
    for (let j = 0; j < 16; j++) W[j] = dv.getUint32(off + j * 4, false);
    for (let j = 16; j < 68; j++) W[j] = (P1(W[j - 16] ^ W[j - 9] ^ rotl(W[j - 3], 15)) ^ rotl(W[j - 13], 7) ^ W[j - 6]) >>> 0;
    for (let j = 0; j < 64; j++) W1[j] = (W[j] ^ W[j + 4]) >>> 0;
    let [A, B, C, D, E, F, G, H] = V;
    for (let j = 0; j < 64; j++) {
      const T = j < 16 ? 0x79cc4519 : 0x7a879d8a;
      const SS1 = rotl((rotl(A, 12) + E + rotl(T, j)) >>> 0, 7);
      const SS2 = (SS1 ^ rotl(A, 12)) >>> 0;
      const TT1 = (FF(A, B, C, j) + D + SS2 + W1[j]) >>> 0;
      const TT2 = (GG(E, F, G, j) + H + SS1 + W[j]) >>> 0;
      D = C; C = rotl(B, 9); B = A; A = TT1;
      H = G; G = rotl(F, 19); F = E; E = P0(TT2);
    }
    V = [(V[0]^A)>>>0,(V[1]^B)>>>0,(V[2]^C)>>>0,(V[3]^D)>>>0,(V[4]^E)>>>0,(V[5]^F)>>>0,(V[6]^G)>>>0,(V[7]^H)>>>0];
  }
  return V;
}

function genSm3Otp(seed, T, digits) {
  const input = hexToBytes(seed + T.toString(16).padStart(16, "0") + "0000000000000000");
  const w = sm3Words(input);
  let sum = 0;
  for (let i = 0; i < 8; i++) sum = (sum + w[i]) >>> 0;
  return String(sum % POWERS[digits]).padStart(digits, "0");
}

async function genSha1Otp(seed, T, digits) {
  const msg = new Uint8Array(8);
  const dv = new DataView(msg.buffer);
  dv.setUint32(0, Math.floor(T / 0x100000000) >>> 0, false);
  dv.setUint32(4, T >>> 0, false);
  const key = await crypto.subtle.importKey("raw", hexToBytes(seed), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg));
  const off = sig[sig.length - 1] & 0x0f;
  const bin = ((sig[off]&0x7f)<<24)|((sig[off+1]&0xff)<<16)|((sig[off+2]&0xff)<<8)|(sig[off+3]&0xff);
  return String(bin % POWERS[digits]).padStart(digits, "0");
}

function base32ToHex(s) {
  const clean = s.toUpperCase().replace(/[\\s=-]+/g, "");
  let bits = 0, val = 0, out = "";
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx < 0) throw new Error("无效的 Base32 密钥");
    val = (val << 5) | idx; bits += 5;
    if (bits >= 8) { bits -= 8; out += ((val >>> bits) & 0xff).toString(16).padStart(2, "0"); }
  }
  return out;
}

function parseInput(raw, customLabel) {
  const s = raw.trim();
  if (!s) throw new Error("请先粘贴二维码内容");

  if (/^otpauth:\\/\\//i.test(s)) {
    const u = new URL(s);
    const secret = u.searchParams.get("secret");
    if (!secret) throw new Error("otpauth 缺少 secret");
    const label = decodeURIComponent(u.pathname.replace(/^\\/+/, ""));
    return {
      id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
      label: customLabel || u.searchParams.get("issuer") || label || "TOTP 令牌",
      serial: label || "",
      seed: base32ToHex(secret),
      crypto: 1,
      timeStep: Number(u.searchParams.get("period") || 30),
      passwordLength: Number(u.searchParams.get("digits") || 6),
    };
  }

  let obj;
  if (s.startsWith("{")) {
    obj = JSON.parse(s);
  } else {
    const hash = s.indexOf("#");
    const b64 = (hash >= 0 ? s.slice(hash + 1).replace(/#.*$/, "") : s).replace(/-/g, "+").replace(/_/g, "/");
    const pad = "=".repeat((4 - (b64.length % 4)) % 4);
    const bin = atob(b64 + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    obj = JSON.parse(new TextDecoder().decode(bytes));
  }

  if (obj.activationMethod && obj.activationMethod !== 1) {
    throw new Error("暂不支持在线激活模式，仅支持离线激活二维码");
  }
  const tk = obj.token || obj;
  if (!tk.seed || tk.seed.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(tk.seed)) {
    throw new Error("未识别到有效的令牌 seed");
  }
  const cryptoType = tk.crypto ?? 1;
  if (cryptoType !== 1 && cryptoType !== 2) throw new Error("不支持的算法类型: " + cryptoType);

  return {
    id: Date.now() + "-" + Math.random().toString(36).slice(2, 7),
    label: customLabel || obj.companyName || "宁盾令牌",
    serial: tk.serial || "",
    seed: tk.seed.toLowerCase(),
    crypto: cryptoType,
    timeStep: Number(tk.timeStep || 60),
    passwordLength: Number(tk.passwordLength || (cryptoType === 2 ? 8 : 6)),
  };
}

function loadTokens() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
}
function saveTokens(list) { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); }

const otpCache = new Map();

function formatCode(code) {
  if (code.length === 8) return code.slice(0, 4) + " " + code.slice(4);
  if (code.length === 6) return code.slice(0, 3) + " " + code.slice(3);
  return code;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}

function renderList() {
  const list = loadTokens();
  const container = document.getElementById("token-list");
  if (!list.length) {
    container.innerHTML = '<div class="card empty">暂无令牌，请在下方粘贴宁盾二维码链接添加</div>';
    return;
  }
  container.innerHTML = list.map(t => \`
    <div class="card" data-id="\${escapeHtml(t.id)}">
      <div class="token-head">
        <div>
          <div class="token-title">\${escapeHtml(t.label)}</div>
          <div class="token-meta">\${t.serial ? "No." + escapeHtml(t.serial) + " · " : ""}\${t.crypto === 2 ? "SM3" : "HMAC-SHA1"} · \${t.timeStep}s</div>
        </div>
        <button class="del-btn" data-del="\${escapeHtml(t.id)}">删除</button>
      </div>
      <div class="otp" data-otp="\${escapeHtml(t.id)}">--------</div>
      <div class="bar-bg"><div class="bar" data-bar="\${escapeHtml(t.id)}"></div></div>
      <div class="token-foot">
        <span data-rem="\${escapeHtml(t.id)}">剩余 -- 秒</span>
        <button class="copy-btn" data-copy="\${escapeHtml(t.id)}">复制</button>
      </div>
    </div>
  \`).join("");
  tick();
}

async function tick() {
  const list = loadTokens();
  const nowSec = Math.floor(Date.now() / 1000);
  for (const t of list) {
    const T = Math.floor(nowSec / t.timeStep);
    const remain = (T + 1) * t.timeStep - nowSec;
    const key = t.id + ":" + T;
    let code = otpCache.get(key);
    if (!code) {
      code = t.crypto === 2 ? genSm3Otp(t.seed, T, t.passwordLength) : await genSha1Otp(t.seed, T, t.passwordLength);
      otpCache.set(key, code);
    }
    const otpEl = document.querySelector(\`[data-otp="\${t.id}"]\`);
    const barEl = document.querySelector(\`[data-bar="\${t.id}"]\`);
    const remEl = document.querySelector(\`[data-rem="\${t.id}"]\`);
    if (otpEl) { otpEl.textContent = formatCode(code); otpEl.dataset.raw = code; }
    if (barEl) { barEl.style.width = (remain / t.timeStep * 100) + "%"; barEl.classList.toggle("warn", remain <= 10); }
    if (remEl) remEl.textContent = "剩余 " + remain + " 秒";
  }
}

function copyText(text) {
  if (!text) return;
  navigator.clipboard?.writeText(text).then(() => toast("已复制 " + text)).catch(() => toast("复制失败，请长按数字手动复制"));
}

document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("panel-" + btn.dataset.tab).classList.add("active");
  });
});

document.getElementById("add-btn").addEventListener("click", () => {
  const msg = document.getElementById("add-msg");
  try {
    const token = parseInput(document.getElementById("qr-input").value, document.getElementById("label-input").value.trim());
    const list = loadTokens();
    list.unshift(token);
    saveTokens(list);
    document.getElementById("qr-input").value = "";
    document.getElementById("label-input").value = "";
    msg.className = "msg ok";
    msg.textContent = "添加成功";
    renderList();
  } catch (e) {
    msg.className = "msg err";
    msg.textContent = e.message || "解析失败";
  }
});

document.getElementById("token-list").addEventListener("click", e => {
  const delId = e.target.dataset?.del;
  if (delId) {
    if (confirm("确认删除该本地令牌？")) {
      saveTokens(loadTokens().filter(t => t.id !== delId));
      renderList();
    }
    return;
  }
  const copyId = e.target.dataset?.copy || e.target.dataset?.otp;
  if (copyId) {
    const el = document.querySelector(\`[data-otp="\${copyId}"]\`);
    copyText(el?.dataset.raw);
  }
});

document.getElementById("copy-api-btn").addEventListener("click", () => copyText("${apiUrl}"));

if ("BarcodeDetector" in window) {
  const scanBtn = document.getElementById("scan-img-btn");
  const fileInput = document.getElementById("qr-file");
  scanBtn.style.display = "inline-block";
  scanBtn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const msg = document.getElementById("add-msg");
    try {
      const detector = new BarcodeDetector({ formats: ["qr_code"] });
      const bitmap = await createImageBitmap(file);
      const codes = await detector.detect(bitmap);
      if (!codes.length) throw new Error("未在图片中识别到二维码");
      document.getElementById("qr-input").value = codes[0].rawValue;
      msg.className = "msg ok";
      msg.textContent = "二维码识别成功，请点击「添加令牌」";
    } catch (e) {
      msg.className = "msg err";
      msg.textContent = e.message || "图片识别失败";
    }
    fileInput.value = "";
  });
}

renderList();
setInterval(tick, 250);
</script>
</body>
</html>`;
}
