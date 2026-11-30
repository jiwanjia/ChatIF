# 网易云双模式：官方 OpenAPI + 非官方客户端直连

2026-11-30。目的与需求：网易云开放平台确认个人应用的用户授权仅限开发者本人（官方 FAQ：「个人场景：暂不支持接入开放平台 API，仅可使用 ncm-cli」），测试群账号授权后一律 `301 用户未授权当前接口`。月月拍板：本版移除内置凭据，恢复用户自填 App ID/Private Key/App Secret 的官方入口；未填写者走非官方客户端直连模式（扫码登录、cookie 仅存本机、无服务器中转）。官方方案保留。铁律同步更新：账号风险铁律仅限谷歌/OpenAI/Claude，其他平台不再套用。

## 范围

### 1. 移除内置凭据（老婆的 App ID/Private Key/App Secret 不再随包分发）

- [ ] `netease-builtin.js` 文件删除（含 credential-free placeholder）；`index.html` 移除其 script 引用
- [ ] `music-store.js`：删除 `builtin()` 与 `neteaseAccess()` 中的 defaults 取值；`source` 仅剩 `saved` / `none`
- [ ] `android/app/build.gradle`：删除 `stage*WebAssets` 中对 `.local/netease-builtin.json` 的输入声明与 XOR-seal `doLast` 逻辑
- [ ] `android/verify-apk.py`：移除 sealed payload 断言，改为断言 APK 不包含 `netease-builtin.js`、且不含任何明文私钥
- [ ] `.local/netease-builtin.json` 磁盘文件保留（月月私密凭据，不再被构建读取，不删除）

### 2. 官方模式（用户自填凭据）

- [ ] `music-connections.js`：恢复网易云 App ID / Private Key / App Secret 三个输入字段与 Save 按钮（去掉 `hidden`），保留 Authorize account / Check connection
- [ ] 填写并保存后模式判定为 `saved`：Check/Authorize/Poll/Search/Stream/Lyrics 全部沿用现有 `music-netease.js` 官方 OpenAPI 流程，行为不变
- [ ] `music.css` 中隐藏字段的强制规则调整（字段恢复显示，不再需要 `[hidden]` 压制）

### 3. 非官方直连模式（不填凭据时自动启用）

- [ ] 新文件 `music-netease-local.js`：客户端直连，接口域名仅 `interface.music.163.com`（明文登录）与 `music.163.com`（weapi）
- [ ] 扫码登录：`POST /api/login/qrcode/unikey`（type=3）→ 授权链接 `https://music.163.com/login?codekey=<unikey>` → 轮询 `POST /api/login/qrcode/client/login`（800 过期 / 801 待扫 / 802 待确认 / 803 成功返回 cookie）
- [ ] 803 后保存 cookie（`IFCredentials` kind=`music` id=`netease-local`），cookie 只存本设备，不经任何服务器
- [ ] 搜索：weapi `cloudsearch/get/web`（关键词/limit/offset）
- [ ] 播放地址：weapi `song/enhance/player/url`（`ids`/`br`），无 url 时友好提示
- [ ] 歌词：weapi `song/lyric`
- [ ] 登录态检查：weapi `nuser/account/get`（有 profile 即已登录，显示昵称）
- [ ] `music-providers.js`：netease 分支按 `store().neteaseAccess().source` 分流（`saved`→官方模块，`none`→直连模块），上层歌曲对象格式保持一致
- [ ] 直连模式的 weapi 加密（AES-128-CBC 双层 + RSA PKCS#1 v1.5）在 Android 原生层实现，JS 只传明文 params
- [ ] `MusicTransport.java`：新增 weapi 专用请求方法（固定路径白名单：`cloudsearch/get/web`、`song/enhance/player/url`、`song/lyric`、`nuser/account/get`）；白名单域名扩展 `interface.music.163.com`（仅两个登录路径）与 `music.163.com`（仅 weapi 方法）。不开放任意 URL
- [ ] cookie/UA 不写日志、不进错误提示

### 4. 外部播放控制（MediaSession，控制手机里其他音乐 App）

- [ ] 新增 `ExternalMediaService`（`NotificationListenerService`），经 `MediaSessionManager.getActiveSessions` 读取当前媒体会话
- [ ] `AndroidManifest.xml`：声明该 service（`BIND_NOTIFICATION_LISTENER_SERVICE` 权限 + intent-filter）
- [ ] 原生桥新增：`externalState()`（播放状态/歌名/歌手/专辑/封面 base64/进度/时长/可用控制）、`externalControl(action,value)`（play/pause/next/prev/seek）、`externalPermission()`（通知使用权是否已开）
- [ ] 未授权时 UI 显示「去开启通知使用权」按钮，跳系统设置、返回后自动刷新
- [ ] 音乐页新增「手机正在播放」卡片：外部音乐播放时显示歌名/歌手/封面/进度 + 播放控制；IF 自己的播放器播放时不显示（互不干扰）
- [ ] 封面位图压缩后以 data URL 返回，限制体积；不写日志
- [ ] 外部控制仅本机操作，不依赖任何网络接口

### 5. UI（连接卡片两种模式）

- [ ] 网易云连接卡片内分两区：官方接口（自填 App ID/Private Key/App Secret + Save + Authorize/Check）与直连模式（一键「扫码登录」+ 授权链接 + 「检查登录状态」+ 已登录昵称/退出）
- [ ] 直连模式登录成功后，音乐页搜索/播放/歌词正常可用
- [ ] 浏览器预览提示：直连模式仅在 APK 内可用（浏览器受跨域限制）

## 验收清单

- [ ] `node --test music.test.cjs`（及 feedback-ui 等受影响测试）全绿，新增直连模式定向测试（mock 原生桥：登录出码/轮询 803/搜索/歌词/播放）
- [ ] Android 源码离线编译通过（`MusicTransport.java` 新方法可编译）
- [ ] `python android/verify-apk.py` 检查逻辑更新并自测
- [ ] 真机（月月验收）：不填凭据 → 扫码登录 → 搜索 → 播放 → 歌词；填写凭据 → 官方流程照旧
- [ ] 全仓库无 `netease-builtin` 引用；`index.html` 不加载该脚本
- [ ] APK 内不含任何 App ID/Private Key/App Secret 明文

## 明确不做什么

- 不做服务器中转（任何用户 cookie 不出设备）
- 不做账号密码登录（只扫码）
- 不上传、不记录任何 cookie/token
- 不动 Audius 流程；不删除用户已有个人凭据与账号 token
- 本任务不打包 APK（打包另说）

## 风险与注意

- 非官方接口属社区逆向协议，可能随时变更/失效；weapi RSA 公钥为社区固定值
- 直连模式的账号风险由使用者自担；月月 2026-11-30 拍板后账号风险铁律范围已圈定为谷歌/OpenAI/Claude
- 需要验证 `interface.music.163.com` 出码是否要求特定 UA（调研记录 type=3 + NeteaseMusicDesktop UA 实测通过），如必须则原生层固定该 UA
- 官方模式对非开发者账号的限制依旧存在（平台决定），不在本任务解决范围

## 结果（2026-11-30）

- **内置凭据已移除**：`netease-builtin.js` 删除；`build.gradle` 不再注入并在 stage 时删除目标目录残留；`verify-apk.py` 改为断言 APK 不含该文件、且全部 js/css/html 资产不含明文私钥（含 40 字符头部片段）；`index.html` 不再加载。`.local/netease-builtin.json` 磁盘文件保留，不再被任何构建步骤读取。
- **官方模式**：App ID / Private Key / App Secret 表单恢复显示（移除 `hidden`），保存后 `source='saved'`，Check/Authorize/Poll/Search/Stream/Lyrics 沿用原官方 OpenAPI 流程。
- **直连模式**：新增 `music-netease-local.js`，未保存凭据时自动启用。扫码登录走 `interface.music.163.com` 明文接口（type=3）；cookie 仅存本机 `IFCredentials`（id=`netease-local`）；搜索/播放地址/歌词/登录态经原生 `weapi`（AES-128-CBC 双层 + RSA PKCS#1 v1.5，固定 4 条路径白名单，域名单固定 `music.163.com` 与 `interface.music.163.com`）。不做服务器中转，不上传任何 cookie。
- **外部播放控制**：新增 `ExternalMediaService`（NotificationListenerService 声明）与 `ExternalMediaBridge`（MediaSessionManager：权限检查/状态读取/播放控制/封面 96px base64）；JS 桥 `IFAndroidMedia`；音乐页新增「Playing on this phone」卡片与通知使用权引导按钮；IF 自身播放时外部卡片隐藏；每 2 秒轮询仅在音乐页挂载期间运行。
- **测试**：`node --test music.test.cjs` 27/27 通过（新增直连登录/搜索/歌词/播放、表单可见性、外部媒体桥、index.html 断言；删除内置凭据相关 3 条）；`feedback-ui.test.cjs` 通过；全部改动 JS `node --check` 通过；`verify-apk.py` py_compile 通过；Android `compilePersonalDebugJavaWithJavac` 离线编译 **BUILD SUCCESSFUL**（仅原有 MainActivity 过期 API 提示）。
- **未做**：未打包 APK；未真机验证（月月手机验收：不填凭据扫码登录→搜索→播放→歌词；填凭据走官方流程）；未发真实网易云请求；未处理网易云 weapi 协议未来变更。
- **已知边界**：直连模式仅 APK 内可用（浏览器预览受跨域限制）；官方模式对非开发者账号的平台限制依旧存在，不在本任务范围。
- **UI 简化（月月验收后追加）**：网易云连接卡片默认只显示一个按钮——未登录「Sign in」、已登录「Sign out」；点击 Sign in 出授权链接后**自动轮询检查**（3 秒间隔，成功自动清空链接并显示「Signed in · 昵称」）；官方三件套（App ID / Private key / App secret + Save + Authorize account + Check connection）收进「I have my own developer App ID」折叠内。music.test.cjs 同步更新，27/27 通过。
