# ndkey-otp (Cloudflare Workers)

无状态、零依赖的宁盾动态令牌服务，支持部署到 Cloudflare Workers 并分享给多人使用：

- **算法兼容**：完整支持宁盾国密 **SM3**（`crypto: 2`）和标准 **HMAC-SHA1**（`crypto: 1`）以及 `otpauth://totp/...`。
- **隐私优先**：服务端**无数据库、不存储任何令牌、不打印请求体日志、禁用缓存**；同时提供纯浏览器本地计算的离线网页版（PWA）。
- **多人一键使用**：配合 iOS 快捷指令，只需分享一个快捷指令模板，每个人首次运行扫码绑定自己的二维码，之后每次点击 1 秒弹出动态码并自动复制。

## 快速开始

```bash
# 本地开发
npm run dev

# 运行测试与类型检查
npm test
npm run check

# 部署到 Cloudflare Workers（需先执行 cf auth login）
npm run deploy
```

## 接口说明

### `GET /`

打开 Web 页面（支持「本地离线令牌」与「iOS 快捷指令配置说明」）。

### `POST /api/otp`

无状态计算动态码。支持以下任一请求体格式：

1. **纯文本**（推荐给 iOS 快捷指令使用，最省事）：直接 POST 宁盾二维码链接或 `#` 后的 Base64URL 字符串。
2. **JSON（二维码）**：
   ```json
   { "qr": "https://mtc.ndkey.com/mtc/appDownload/index.html#eyJ..." }
   ```
3. **JSON（原始参数）**：
   ```json
   { "seed": "...", "crypto": 2, "timeStep": 60, "passwordLength": 8 }
   ```

**响应示例：**

- **默认（纯文本，`POST /api/otp`）**：
  ```text
  当前：34395236（剩余 42 秒）
  下一组：87654321
  ```
- **仅纯数字（`POST /api/otp?format=code`）**：
  ```text
  34395236
  ```
- **JSON（`POST /api/otp?format=json`）**：
  ```json
  {
  	"ok": true,
  	"text": "当前：34395236（剩余 42 秒）\n下一组：87654321",
  	"otp": "34395236",
  	"nextOtp": "87654321",
  	"remain": 42,
  	"timeStep": 60,
  	"counter": 29964044,
  	"crypto": 2,
  	"digits": 8,
  	"serial": "0000000001",
  	"companyName": "企业名称",
  	"expired": false
  }
  ```

## iOS 快捷指令模板搭建（可生成 iCloud 链接分享给他人）

1. **获取文件**：路径填 `ndkey_token.txt`（在 `Shortcuts` 文件夹），**关闭**「找不到文件时报错」。
2. **如果**「文件」_没有任何值_：
   - **扫描二维码或条形码**
   - **存储文件**：保存到 `Shortcuts/ndkey_token.txt`（勾选覆盖）
3. **获取 URL 内容**：
   - URL：`https://ndkey-otp.ypjcoding.com/api/otp`
   - 方法：`POST`
   - 请求体：选 **文件**，直接传入第 1/2 步的二维码文本
4. **显示通知**（或 **显示结果**）：直接传入上一步的「URL 的内容」。

> 更换令牌时，在 iPhone「文件 → iCloud 云盘 → Shortcuts」中删除 `ndkey_token.txt`，下次运行会自动重新扫码。
