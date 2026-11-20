目的与需求：排查并修正月月在 DeepSeek 聊天中只收到 [sticker:xxx] 文字、没有真实表情附件的问题，保留全部现有工具和聊天资料。

## Evidence and scope

- 月月报告昨天可用，当前回复显示文字标记。尚未读取真实请求或调用付费服务，不能把工具数量断言为原因。
- 旧 assets/sticker-tool.json 明确要求查目录后用 ID 发送；当前 builtin-tools.js 扩展后的描述仅列举动作。chat-api.js 把历史附件序列化为 [Sticker: name — description]，存在模型照抄的歧义。现有15项工具/记忆测试通过，不能代替真实 DeepSeek 验收。
- 仅调整 builtin-tools.js 的表情工作流说明、chat-api.js 的历史附件说明及有表情权限时的运行提示。所有服务商/私聊/群聊复用同一入口；未授权时不注入发送提示。原生工具执行仍由原白名单/权限复查负责，不把正文标记解析成动作，不强制工具、不自动重试或新增付费调用。
- tools-memory.test.cjs 定向验证三服务商请求中的附件说明/权限条件，以及真实 list→send→最终回复的本机模拟往返和附件结果。不改UI或存储格式，不读用户Key，不安装依赖。
- Android原打包入口和核验器推进0.7.3-test/versionCode13；离线构建personal/general，旧APK保留，核对资源、隐私排除和原签名。README增加新版入口与实测边界，本计划记录证据，HOME DEVLOG追加短结果，原IF试用Memo更新结果；精确提交本地main，无远端不新增。原docs/chatdiscribtion.txt保持。

## External reference

- DeepSeek官方工具调用说明：https://api-docs.deepseek.com/guides/tool_calls/ 。真正发送附件依赖结构化tool_calls及客户端执行；正文表情标记不属于该协议。模型是否选择调用仍须实际服务商验证。

## Verification and delivery

- `node --test tools-memory.test.cjs` 18/18通过。新增三服务商检查保留联系人提示、历史附件显式元数据、list→send→最终回复→消息保存、原历史不修改、关闭表情后无发送提示且拒绝执行。第一次新测试误将三协议不同的模拟正文数量断言为相同，统一fixture仅在最后返回正文后通过；没有修改实际协议适配行为。
- 复用原工具链offline双APK构建成功，未安装依赖。资源核验personal119/general110逐字节对应当前源码，general九份私人素材文件名及hash排除通过；两包versionCode13/0.7.3-test及原包名保持。
- personal大小15920891，SHA256 `57959ff040abd456e3de0b686fb69b45a0148456e073fab96e03cf75783167c8`；general大小9186607，SHA256 `5c58eaa9f9eb49ee3db2208715fe34eb04e54b50d8cdc3ac1d88933c59f8147b`。交付路径`.tmp/android/IF-0.7.3-{personal,general}-test.apk`，旧0.7.2保留。
- 两包v2验签及证书指纹保持原`2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538`。独立验签首次进程未设置JAVA_HOME，沿既有JDK设置当前进程环境后复验通过，未修改系统配置。
- 未调用真实DeepSeek/付费API，未读取或索取用户Key；模拟验证不证明模型实际会选择发表情。无UI修改，本轮无需重复尺寸/拖动验收，真实模型表现待月月覆盖安装试用。
- HOME地图/组件架构/文件索引复核：本轮不产生新HOME入口、文件职责或架构边界，保持原登记；IF说明在README维护。
