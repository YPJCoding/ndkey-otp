# ndkey-otp (Cloudflare Workers API)

无状态、零依赖的宁盾动态令牌计算 API，运行在 Cloudflare Workers 上，适合配合 iOS 快捷指令分享给多人使用：

- **算法兼容**：支持宁盾国密 **SM3**（`crypto: 2`）、标准 **HMAC-SHA1**（`crypto: 1`）以及 `otpauth://totp/...`。
- **隐私优先**：无数据库、不存储任何令牌、不打印请求体日志、响应头禁用缓存（`Cache-Control: no-store`）。
- **多人一键使用**：配合 iOS 快捷指令，每个人首次运行扫码绑定自己的二维码，之后每次点击直接返回当前与下一组动态码。

## iOS 快捷指令（开箱即用）

- **一键添加通用快捷指令**：[点此通过 iCloud 获取快捷指令](https://www.icloud.com/shortcuts/676ae54333c44253ba8ce743a45f48bd)

**使用方式：**

1. 在 iPhone 上打开上方链接并点击「添加快捷指令」（可添加到主屏幕或控制中心）。
2. **首次运行**：按提示扫描自己的宁盾令牌二维码完成绑定。
3. **日常使用**：直接点击运行，即可获取当前与下一组动态码。

> 如需对接自己部署的 Worker 域名，导入后在快捷指令中编辑「获取 URL 内容」的地址即可。

## 快速开始（自行部署）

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

### `GET /health`

健康检查，返回 `{"ok":true}`。

### `POST /api/otp`

无状态计算动态码。支持以下任一请求体格式：

1. **纯文本**（推荐给 iOS 快捷指令使用）：直接 POST 宁盾二维码链接或 `#` 后的 Base64URL 字符串。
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

## 手动搭建 iOS 快捷指令（参考）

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
