目的与需求：按月月授权将主页与底栏图标统一为1:1正方形，修复Android旧WebView主页背景/卡片兼容及网易云登录后直连请求失败，并核对、提交当前IF全部待提交源码改动。

## Scope
- `home-layout.css`：统一图标像素宽高并禁止收缩，旧内核卡片与文字补回退；保留既有CD尺寸修改。
- `room.css`：房间背景宽度补不依赖容器单位的回退，保留现代内核行为。
- `MusicTransport.java`：weapi改为无填充RSA，补正文csrf_token；错误反馈保留HTTP状态，不输出凭据或服务端原文。
- `music-netease-local.js`：区分HTTP、空正文、JSON/结构及业务错误；保留登录数据。
- 对照上游补歌词请求的版本参数，保留现有搜索/播放路径与本机凭据边界。
- 沿用现有音乐测试做少量定向回归，固定向量核对Java RSA与Node RSA_NO_PADDING、离线Java编译；不全量回归、不浏览器矩阵、不访问私人账号。
- 核对八项更新、普通消息工具顺序、Music通知权限与登录接续、0.8.23–0.8.26记录及现有源码差异，按月月本轮全部提交授权精确暂存提交，正常推送main；不覆盖已有改动、不安装依赖或手机、不打包、不改版本。

## Evidence
- Screenshot: `.local/Android12.jpg` (private, excluded from Git).
- Upstream: https://raw.githubusercontent.com/NeteaseCloudMusicApiEnhanced/api-enhanced/main/util/crypto.js uses `NONE` RSA and reverses the random secret first.
- No device WebView version has been observed; OS version alone cannot establish engine support.
- Earlier dual-mode plan's PKCS#1 v1.5 requirement is incorrect for weapi; this authorized correction supersedes it without deleting historical text.

## Results
- Home/Dock icons use identical fixed width/height and min/max/flex constraints, with 52/48/40px height breakpoints. No icon size uses unsupported container units; room width and Home card/text have an older-engine fallback. No saved appearance values changed.
- Java RSA now matches raw, zero-left-padded RSA_NO_PADDING and the upstream public modulus; CSRF is included in the encrypted JSON. Lyrics include the upstream version flags. HTTP status is checked before parsing; empty/invalid/non-object responses and numeric business errors are distinguished without showing response bodies or clearing credentials.
- Three targeted music tests passed, covering search/playback/lyrics, native saved sign-in and fifteen transport/schema/business failure variants. Initial new test incorrectly assumed an official connection record existed after Direct sign-in; its assertion was corrected to inspect the actual saved Direct cookie. No product defect was inferred from that fixture error.
- Actual Java rsaHex output matched Node crypto.publicEncrypt(RSA_NO_PADDING) for a fixed 16-byte secret and produced 256 hexadecimal digits. The modulus was checked against the upstream public key.
- Offline compilePersonalDebugJavaWithJavac succeeded using the existing JDK17/SDK35/Gradle8.13. All 22 changed JS/CJS files passed node --check; git diff --check and static equal-size icon invariants passed. No browser matrix or full regression was run.
- Reviewed pending eight-update, Normal tool-order, Music permission/login and previous packaging edits against their existing evidence. Existing verify-apk.py still targets the historical 0.8.24 artifact and was not run or silently retargeted; this task does not package.
- Shared HOME DEVLOG.md still contains invalid UTF-8 (confirmed by strict decoding); it was not transcoded or overwritten. Memo dev-list read failed with the known unexpected arguments interface error; no historical list was substituted. No stable HOME navigation changed.
- No APK/version update, dependency installation or phone installation. The existing 0.8.26 APKs remain unchanged. Actual phone layout and account-backed search/playback remain for Yueyue's next device trial; source/crypto checks do not claim that trial passed.
- Exact reviewed IF source/doc files will be committed and normally pushed under this turn's explicit all-changes authorization; private .local/.tmp and conversation exports remain excluded.
