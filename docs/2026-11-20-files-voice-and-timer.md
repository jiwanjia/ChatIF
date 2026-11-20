目的与需求：为 IF 增加 Apple 风格 Files 入口，贯通本机文件、图册、表情与聊天加号发送，清楚区分各聊天来源；完成基础番茄钟，并确定各小机独立语音消息与实时通话的可用接口方案。

## Confirmed scope

- Files 管理主动导入 IF 的 PNG/JPEG/WebP/GIF/TXT/MD；本机持久保存，按名称/类型/来源筛选和预览。共用图片实体，图册与表情引用同一文件，兼容原表情库与历史。
- 来源显示聊天名、发送者名字和完整时间；内部使用稳定 conversationId/messageId/contactId。转发保留原来源，追加本次分享记录；不以名字作隔离键，不为旧消息猜完整日期。
- 聊天输入区加号提供导入图片/文档、选择已有 Files、选择表情。待发附件按聊天隔离；只有发送成功写入本机消息后，才登记该聊天可读引用。模型按当前聊天查文件、读 TXT/MD、将图片命名描述后收藏成表情；不能读取其他私聊或整个本机 Files。
- 用户在 Files 及图册可将图片收藏为表情；文件模型识图不属于本轮，不上传整本图册。文字附件通过显式读取工具传给当前配置的模型服务商。
- 番茄钟：Focus/Short break/Long break、各时长设置、开始/暂停/继续/重置、到点提示；按结束时间校准，切 App/刷新后恢复。网页暂停或进程结束时不承诺准点后台闹铃，恢复时核算并提示。不接家中设备、监督程序、任务系统。
- 语音目标已明确为语音消息及实时通话，各联系人独立配置；服务商尚未选定。11labs/DeepSeek 为候选。先核对官方能力与手机适用性；涉及新增服务器/依赖/Android权限前列出具体方案，等待月月选择。此项未定不阻塞以上独立功能。

## Files and actions

- `file-store.js` 复用原 IndexedDB 增加文件元数据、图片/文字实体与聊天来源引用；`files.js/css` 做 Files 浏览、筛选、预览、命名描述/收藏；`chat-attachments.js` 做加号面板和待发选择。
- `sticker-catalog.js` 复用文件引用与原表情兼容；`album.js/css` 从持久文件读图，保留 3D 外观及开合；`chat-tools.js` 接当前聊天文件 list/read/collect_sticker。
- `contacts-store.js`、`messages.js`、`messages-view.js`、`group-chat.js`、`chat-api.js`、`conversation-files.js` 接消息标识/附件引用和按聊天工具范围；JSON仍version1，附件只导出引用及来源，不携带实体/凭据，缺文件明确显示。
- `pomodoro.js/css` 独立负责计时状态/界面；`phone.js` 只接挂载/退出；`index.html`、`app-layout.js`、`home-layout.css`、`icon-theme.js` 增加第八个Files图标，保留已存七App相对顺序；Apple素材来源记录在 `assets/icons/SOURCES.md`。
- 必要时仅更新 Android 资源/版本及同签名离线APK脚本，不安装依赖，不覆盖旧交付包。语音尚未实现时不标整个版本完成。
- README 与本plan追加真实行为和验证；HOME DEVLOG短记录、Memo保留用户级待办。IF本地main精确提交，沿现状无remote不新增远端；不提交原有 `docs/chatdiscribtion.txt`。

## Verification

### Voice selection confirmed

- 月月选择本轮先做语音消息，实时通话留下一轮；不部署服务器。Profile 先提供 ElevenLabs/DeepSeek 两个协议选项、独立Base URL/发声模型/识别模型/Voice ID，Key仅内存；不把未知服务商说成通用兼容。
- 新增 `voice-api.js` 负责两协议ASR/TTS与本次Key、`voice-recorder.js` / `voice-recorder-worklet.js` 负责最多60秒单声道PCM16 WAV录制、`chat-voice.js` 负责录音确认/取消/转写与回复点播。录音作为当前聊天音频附件保存在本机，转写成功后进入待发文字，用户明确Send才发给聊天模型。回复点播仅发送该条回复正文到配置的声音服务商，不自动生成或收费。
- `contacts-store.js` / `contacts.js` / `contacts-view.js` 接每人独立Voice API配置，`messages.js` / `messages-view.js` / `chat-attachments.js` 接录音入口和点播。`file-store.js` / `files.js` 允许该受控录音音频在Files预览；不扩展任意音视频文件导入。
- Android Manifest增加RECORD_AUDIO；MainActivity仅为包内可信HTTPS页面、系统权限获准后的音频录制请求授予麦克风，不授予相机。进入别的App/页面隐藏/取消时释放麦克风及音频资源。此变更已向月月说明，范围仅语音消息。
- 语音以模拟接口检查两协议参数/取消/错误，浏览器验证录音入口与本机音频引用，APK离线构建核对权限及同签名；真实额度请求和真机麦克风由月月试用，不读取现有Key。

- 定向验证跨聊天/同名/群聊来源与工具越权拒绝、附件持久化/缺实体占位、旧表情兼容与共用引用、TXT/MD作为文本安全显示。
- 虚拟时钟验证暂停/继续/切换模式/刷新恢复/到点一次提示；浏览器仅必要390px及320px布局冒烟，使用Playwright CLI固定项目会话`RPphone-IF`，先list/tab-list，不接管其他项目窗口。
- 原三协议工具与JSON合同按受影响范围复跑；不使用真实Key或自动发起付费请求。

## Starting evidence

- IF main `a041cf6`，本地无remote；唯一untracked `docs/chatdiscribtion.txt` 与前轮记录一致，保持原样。
- 图册 `album.js` 使用object URL临时保存，退出释放；番茄钟 `phone.js` 只有预览；原表情IndexedDB为`if-stickers-v1`、仅catalog/images两表。
- 语音核对：DeepSeek官方ASR/TTS文档已有端点，ASR不支持流式；ElevenLabs Speech Engine官方方案需要服务器。手机独立方式与实时方案尚待确定，未安装SDK/部署服务器/申请麦克风权限。

## Acceptance

- Files/图册/表情共用实体、旧0.4目录升级引用、聊天加号/来源快照与当前聊天文件工具完成；读取工具独立于原Companion stickers开关。旧表情ID、原Blob字节保持，升级不复制原图，未猜测缺失日期。
- 语音消息按月月最终选择完成两协议配置、60秒WAV录制/试听/显式转写入待发区、回复点播；实时通话未实施，Phone预览保持。麦克风在运行时请求系统授权，仅包内音频资源可获准，未安装手机。
- 基础番茄钟完成3模式/时长/暂停继续重置/截止时间校准和恢复/结束一次提示；不声称网页能在系统挂起时提供后台闹铃。
- 23项Node通过：原三API/JSON/工具协议/群聊19项，加两语音协议、错误/取消、WAV编码及资源释放4项；检查脚本沿原verification与`.tmp/voice-message.test.cjs`。
- CLI固定`RPphone-IF`单窗口，复用标签；隔离来源测试覆盖同名聊天、跨聊天read/collect拒绝、源ID保留、实体不复制、JSON引用、附件无文字发送、刷新恢复与计时截止/暂停恢复/完成去重。额外语音流程验证独立配置/Key不落盘且重开清空、synthetic WAV录音UI→模拟ASR→待发、模拟TTS点播、音频Files预览。旧DB版本1升级单测核对原ID/字节/唯一实体。脚本分别`.tmp/verify-files-timer.js`、`verify-voice-ui.js`、`verify-legacy-files.js`；前两次附件断言早于异步选中、Voice API选择器未包含03导致脚本失败，修订等待/定位后通过；实际发现附件无正文按钮禁用已修正。
- 已看390px Files、计时、Voice Profile与320px八App主屏截图，320px grid底253/音乐顶308.6，无重叠；未动实际用户联系人或原预览站点数据。浏览器数据是隔离测试来源，真实服务商与真机麦克风待月月试用。
- `.tmp/android/IF-0.5-test.apk`：versionCode7、15,529,811 bytes，SHA256 `f1c5bbee29760756876645ba15bade7b6ecc2cdbd01682f9f2121d328cb0282b`；102运行资源与当前源码逐字节一致、v2签名验证通过。权限仅INTERNET/RECORD_AUDIO。原0.4.2包保留。
- HOME三个导航权威位置复核：IF唯一根目录与工具归属未变，详细文件职责维护IF README，不复制进HOME地图。HOME源码已有其他任务差异，本轮不修改；DEVLOG按当前忽略规则仅追加本机短记录，不强制加入Git。IF仅本地main提交，无remote不新增。

## Official voice references

- https://elevenlabs.io/docs/api-reference/text-to-speech/convert
- https://elevenlabs.io/docs/api-reference/speech-to-text/convert
- https://elevenlabs.io/docs/overview/capabilities/speech-engine
- https://api-docs.deepseek.com/guides/asr/
- https://api-docs.deepseek.com/guides/tts/

- 最终复核补齐本机存储满时的失败回执：消息不假报已保存；7项受影响群聊/JSON复跑和独立存储失败检查通过，随后重建APK并重新核对102资源。
