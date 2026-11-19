目的与需求：优先复用现有 Home Hub 表情工具协议，为 IF 提供手机独立运行的双方表情包与必要工具执行接线，使用已有工具链打出测试 APK，由月月进行真机试用。

## Scope and reuse decision

- 月月授权哥哥设置goal并判断最省重复劳动的方案；测试尽量少，手机显示、系统选图与实际服务商由月月安装APK试用。
- 当前Home Hub运行端依赖Python插件加载、主机文件/SQLite与IPC，IF是仅带网页的Android WebView；原样打包需要新增运行环境与依赖。此次复用已有stickers工具名称、list/send参数与回执结构，导出同一schema为运行资源，仅补IndexedDB/端内显示的平台适配和API工具往返，不另建后端、服务进程或完整Agent框架。
- 不依赖家中Mac/VPS在线；不携带HOME凭据、住民库、私人素材或端口配置。不安装依赖，不增加Android权限，不做语音/文件/手机控制/番茄钟/套餐登录，不继续部署Flask。
- 用户可添加PNG/JPEG/WebP/GIF并填写名称/描述、编辑或移出目录；旧消息图片保留。用户选择后随消息发送，小机按本回合工具调用选择发送；消息仅引用本机素材，历史按联系人隔离并可刷新恢复。
- 无素材或模型不支持工具时保留文字聊天；不根据回复正文猜测工具调用，不把UI预览说成真实模型测试。工具循环有界、可取消，无shell/任意网络工具或模型可改权限。
- JSON对话文件保持version1兼容，保存表情引用和说明，跨设备不自动包含素材图片；导入后缺图明确显示说明，不丢文字，不暗中上传素材。

## Files and actions

1. assets/sticker-tool.json导出现有Hub表情schema与来源；sticker-catalog.js负责本机IndexedDB素材/图片，chat-tools.js负责白名单调用和回合内发送回执；仅此工具，无完整Hub宿主。
2. sticker-picker.js/css负责聊天表情面板、添加/编辑/移出/选择与图片显示；messages-view.js/messages.js接待发选择、小机回执、历史恢复，contacts-store.js/conversation-files.js仅保留可选表情引用。
3. chat-api.js与chat-tool-protocol.js沿既有三服务商fetch链增加正式工具声明/返回，保留凭据内存、超时、Stop及无自动重试；全部本机工具先验证名称和参数。
4. index.html加载新资源；Android现有白名单加tool schema，version升0.4-test/versionCode4，沿原签名构建独立IF-0.4-test.apk，不覆盖旧0.3交付包。
5. 最少验证：原API/JSON小合同与新三协议工具往返/无权限工具拒绝/取消上限检查；语法、APK离线构建/签名/资源检查。仅必要的保存/显示冒烟，不做多尺寸长篇浏览器回归，不调用真实Key或付费API，不擅自安装手机。
6. 更新README/本plan/HOME DEVLOG及活动Memo实际进展；IF本地main精确提交，无remote不新建。原docs/chatdiscribtion.txt保持原样。

## Starting evidence

- IF main@745838c，仅docs/chatdiscribtion.txt原untracked；现有0.3-test只有文字API与本机联系人历史，没有工具执行循环，Manifest仅INTERNET权限。
- Home表情实现已保存并同步Windows/Mac，未重载；本轮使用其协议，后续HOME是否加载另议。
- 复用已有JDK/SDK/Gradle及原测试签名；新增运行模块不要求npm或Python依赖。

## Protocol references

- https://api-docs.deepseek.com/guides/tool_calls/
- https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls
- https://ai.google.dev/gemini-api/docs/function-calling

## Acceptance and handoff

- 实际采用已有Hub表情schema快照与端内存储/执行适配，未打包Python运行端、未安装依赖，未接家中私人数据。用户表情名称/描述由模型按工具获取，原图仅本机显示。
- 原7项API和4项JSON合同通过（JSON合同已增加表情引用往返）；新增5项检查覆盖三协议工具往返/签名或思考块原样保留、工具白名单与参数拒绝/回复隔离、固定请求上限。没有调用真实Key、付费API或扩展全库回归。
- Playwright CLI只做一次390px隔离冒烟：真实IndexedDB上传/双方消息表情/刷新恢复/移出目录后历史图片保留通过，模拟API三请求完成list→send→回复，0页面异常；未读真实联系人。截图使用临时测试页面，默认编码造成原UI装饰字符在测试页乱码；正式index.html显式UTF-8且原字节保持，不能据此声称真机字体已验。
- offline APK构建成功，交付.tmp/android/IF-0.4-test.apk，15,489,358 bytes，SHA256 15fbd124901515d918391064bd6706e100cfa89ff20942b69845c4b728d73807；88资源逐字节对应当前源码、versionCode4/0.4-test、仅INTERNET权限、v2签名及与0.3同签名通过。旧0.3交付包保留。
- 真机安装、系统选图、键盘/字体和服务商工具调用交给月月试用；未擅自安装手机，没有把模拟API当成真实服务商成功。素材库不预装测试图或私人图片。
- HOME地图/文件索引/架构页已复核：本次为IF独立代码和既有打包入口版本推进，不产生新的HOME机器/工具归属/调用链，故不机械改写。IF新文件职责与使用方式仅在README维护；HOME DEVLOG与Memo记录交付和试用状态。
