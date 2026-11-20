目的与需求：让 IF 小机从首次请求起通过 send_message(text, sticker_ids) 提交最终答复，程序核验后原样显示文字和表情，保留小机表达，提交后不再请求模型重写。

## Authorized scope

- 月月确认采用“发送消息本身作为工具”的前置结构化通道。复用既有工具循环、白名单、表情目录、文件/语音附件及消息保存，不安装DSH或其他依赖，不变聊天/素材存储格式，不读取真实Key或调用付费API。
- 新message-submission.js只负责最终消息schema、参数/表情/权限/取消核验与回合暂存；chat-tools.js注册不可被普通工具开关关闭的终结工具；group-chat.js共享提交状态并保留group_silence。
- chat-tool-protocol.js为结构化回合映射Compatible required / Anthropic any / Gemini ANY；chat-api.js首次请求即声明并要求工具，只有成功send_message或群聊silence可结束；忽略中间说明，最终text逐字保留。普通连接检查与摘要无toolTurn，保持纯文字。最终提交独占同一调用批次，不执行含提交和其他动作的混合批次，避免未知副作用；错误明确停止，不自动追加收费重试。
- 所有权限仍按现有Profile核验；最多8张，IDs须来自实际本机活动目录，去重合并原stickers.send暂存表情，原voice/files附件保持；撤销/缺图/非法参数/空提交/取消均不保存伪成功。仅最终提交成功后由现有saveReply保存一次。
- DeepSeek官方当前说明thinking默认开启，thinking不支持required。是否在IF请求中显式关闭DeepSeek思考模式已向月月询问，答复前不写相关禁用逻辑；不换模型/Key/服务商，不对未知Compatible服务商注入厂商字段。其余实现独立推进。
- 更新既有受影响的本机模拟测试，并新增定向提交测试：三协议首次required、单次提交原样文字且无额外请求、查目录→提交/其他工具→提交、无调用不落库、混合批次不执行、ID/权限/取消/组静默、连接检查/摘要无强制。使用现有Playwright CLI同名RPphone-IF会话做隔离真实UI冒烟，核对消息/图片保存和重开；不读原联系人/Key。
- Android既有版本和打包/核验入口推进0.7.4-test/versionCode14，离线双APK构建与原签名/包名/隐私排除核对，旧包保留。README登记使用和兼容限制，本计划存证据，HOME DEVLOG短结果、原Memo更新实际试用状态；IF本地main精确提交，无remote不新增。原docs/chatdiscribtion.txt保持。

## References

- https://api-docs.deepseek.com/api/create-chat-completion/ ：required、默认auto及thinking限制。
- https://api-docs.deepseek.com/guides/thinking_mode/ ：显式thinking参数与默认值。
- https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools ：tool_choice。
- https://ai.google.dev/gemini-api/docs/function-calling ：functionCallingConfig。

## User decision — supersedes required-tool actions above

- 月月明确选择“保留思考模式，先不强制”。所有现有API保持自动工具选择，不设置required/any/ANY，不禁用思考、不切换模型。前述强制参数映射、无工具调用即拒绝的动作本轮不实施。
- send_message仍在首请求工具清单提供；模型调用后核验并结束，正文原样保存，不再要求模型重写。未选用时保留现有普通文字路径，不根据[sticker:...]解析执行或自动收费补救；因此不承诺首次必定选用该工具。
- 测试相应改为三协议首次声明send_message且未强制选择、完成提交无额外模型请求、思考回传沿既有原始响应保留、普通文本兼容。其余参数/权限/混合批次/保存与交付边界不变。

## Verification and delivery

- 新message-submission.js只暂存验证后的最终答复；chat-tools注册send_message并保留权限复查，group包装共享最终答复，chat-api成功提交即返回。text逐字保留，包括空格/换行/Unicode，至多30,000字符；Compatible仅该工具解析上限增至64,000字符，其他工具上限保持。
- `node --test message-submission.test.cjs tools-memory.test.cjs mcp-client.test.cjs` 39/39。覆盖三协议首次声明/未强制、单次原文提交与无重写、查目录→表情提交、思考/签名原始块在同轮工具往返保留、普通文字与无工具API检查、非法/归档ID/空提交/权限撤销/取消/无部分暂存、混合批次零执行、附件合并去重、最后一轮提交、超过旧参数上限的完整文字，以及群聊一人提交/另一人静默。
- 现有Playwright CLI RPphone-IF复用localhost独立fixture，会话list/tab-list先核对；真实UI通过Contacts进入聊天、发送、两次模拟API查目录→提交、图文气泡、原文保存、重开图片仍可见。结果failures=[]/errors=[]/requests=2，首请求无tool_choice/thinking覆盖，第二次保留原始思考字段。已查看`.tmp/submission-reloaded-390.png`，首次截图`.tmp/submission-chat-390.png`同样保留。没有读取原联系人/真实Key；fixture只用本机生成图片和.invalid截获地址。
- 复用既有Android链offline构建0.7.4-test/versionCode14。personal120/general111运行资源逐字节对应源码，general九份私人图片文件名及内容hash排除保持；原包名com.yueyue.ifphone/com.yueyue.ifphone.public，原v2签名证书SHA256 `2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538`保持。
- personal 15922933 bytes，SHA256 `b080abefb211f5ebc89ac350330b900a7575821d81b79bbd1550c385c3444f3f`；general 9188653 bytes，SHA256 `89c1b2fdec46d24c3b4219d489f515d72c8b389b682927a23e2b459a146afb92`。交付`.tmp/android/IF-0.7.4-{personal,general}-test.apk`，旧包保留。
- HOME地图/架构/文件索引复核：新模块属于IF独立前端，职责在README登记，不产生HOME机器、入口或组件变化，故不机械改写HOME地图。本轮无真实模型/付费API/Key读取/依赖安装/手机安装；实际服务商选用情况交月月试用，不把模拟流程当成真实模型成功。
