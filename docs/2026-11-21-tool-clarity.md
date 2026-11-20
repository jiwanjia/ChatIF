目的与需求：修复IF表情工具说明和聊天上下文混杂的问题，文字保持自然回复，发送表情统一归stickers；展示实际工具列表，保留思考、自动选工具及原聊天资料。

## Scope

- 月月明确要求修复：工具动作/参数含糊、send_message重复通道、表情资料夹进上下文、正反例和重复提示污染。发送表情归stickers，与查目录/管理同一职责；不把文字改成JSON，不强制工具、不关闭思考、不增加退回或自动重试。
- builtin-tools.js缩短功能说明，为每种动作及参数标明用途、必填条件、分页单位，保留list/read/send/add/edit/remove等全部能力；校验器核对动作必填参数，执行前后复查表情发送权限/取消，复用原目录和保存链路。
- chat-tools.js/group-chat.js/chat-api.js/chat-tool-protocol.js/index.html撤去send_message注册、运行提示、终结分支与加载。message-submission.js及旧测试作为历史源码暂留但不加载；原文件不删除，测试改验现行普通文字/表情工具流程，不继续宣称旧方案有效。不处理docs/chatdiscribtion.txt。
- 新chat-context.js作为API历史和摘要共用的纯文本投影：不注入表情图片、ID、名称、描述或附件标记；只在模型输入的assistant历史副本清除两种用户已确认错误标记（含Attached的拼写变体），用户原话/存储/显示/导出保持原样。普通文件功能保持。摘要构建同样不带表情资料，旧派生摘要仅在送模型前清除已知标记，原文和派生存储不覆写。
- 对用户仅发表情且无文字的回合如何处理已发起澄清，答复前不改变该依赖行为；工具列表和一般文本链路可独立推进。表情目录只由实际工具调用返回，不预载目录或伪造工具历史。
- 定向Node验证三协议输入无附件资料/原话不变、工具列表无send_message且说明规则清楚、list→send→普通文字与本机图片、旧标记输入投影、摘要/权限撤销/取消/群静默。CLI RPphone-IF现有同名会话复用做一次真实UI隔离图文与重开；模拟API不用真实Key/付费服务。
- 复用原Android链构建0.7.5-test/versionCode15，原包名/签名/隐私排除保持，旧包保留。README、本计划、HOME短DEVLOG、原IF Memo更新实际结果，本地main精确提交；没有remote不新增。当前待审核工具列表从实际schema导出至.tmp供用户查看，不另维护一份运行源码。

## Starting evidence

- 当前main@b58df95，唯一原未跟踪文件docs/chatdiscribtion.txt。默认工具清单6项、压缩JSON3668字符；send_message与stickers发送重叠，后者多动作必填参数未标清。
- 月月真机反馈0.7.4仍输出旧sticker标记及Attached sticker metadata文字，故旧模拟通过不能当作真实问题已解决。
- 原UI goal已依月月试用确认完成，本任务仅修工具/上下文，不重新打开旧UI范围。

## Clarification

- 月月澄清“图片可以进上下文，调用不要，[]里的”：去掉程序合成的方括号调用/附件说明，不把此要求扩大成禁止图片或关闭图片功能。当前实现只向模型发送表情描述文字，尚未传图片像素；本轮不擅自新增跨服务商识图传输或改变图片存储/显示。
- 纯表情回合已选择“图片照常发送，本次不请求小机回复”。按此处理用户纯表情消息，保留与文字同发的正常回复；不伪造用户说话或程序提示补位。
- conversation_search显式读取原文时仍返回真实记录（工具结果中的引用资料），不把模型输入投影当成原始证据；只有自动历史/摘要投影清除已知错误标记。

## Verification and delivery

- 默认工具5项，实际schema压缩JSON3649字符。一次说明放在各工具/参数定义中：current_time、tomato_clock、stickers、chat_files、conversation_search；voice按原权限可选，远程MCP及群静默保持。已从实际definitions导出`.tmp/tool-list-0.7.5.json`供月月查看，不另维护运行副本。
- 运行入口/注册/协议中已撤去send_message，message-submission.js历史源码原位保留但不加载；旧测试文件改为验证其撤出及现行普通文字/表情流程。messages/group通用重复工具提示也已撤下，联系人原提示保留。
- `node --test message-submission.test.cjs tools-memory.test.cjs mcp-client.test.cjs` 36/36通过：三协议正常文字原样、list→send→正常正文、首请求无合成表情资料/旧标记/重复系统提醒，原用户引用/聊天/导出不改；摘要输入去合成说明/缓存投影不写回，显式搜索原文保持；动作必填参数、发送读取后权限/取消复查、八张上限/去重、群正常回复/静默及原MCP检查。
- CLI RPphone-IF先list/tab-list核对并复用localhost隔离fixture，实际Contacts→聊天→发送、目录/发送/正文三个模拟请求、图片加载、重开保留通过。再通过真实表情选择器只发图片，原图仍保存且无额外模型请求。failures=[]/errors=[]/requests=3，截图`.tmp/submission-reloaded-390.png`已实际查看（复用本机验收截图路径）。未使用真实Key/付费服务，也未读取用户手机会话。
- 两份0.7.5-test/versionCode15 offline构建和v2验签通过，原包名/证书保持。资源personal121/general112逐字节匹配当前源码，general九份私人文件名称/hash排除通过。证书SHA256 `2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538`。
- personal 15925682 bytes，SHA256 `0918ddec9315f46c326476563f863cdac12e05954e73482f3d2880a12c16ab4a`；general 9191398 bytes，SHA256 `bf1a211b5bc852d780a65df18f633d0c0f56c4be799ad1de6862a996b5a427ad`。交付`.tmp/android/IF-0.7.5-{personal,general}-test.apk`，旧包保留。
- HOME稳定导航/架构/索引复核：本轮仍为独立IF前端，职责在README登记，无新HOME入口或机器边界，故不改HOME地图。实际DeepSeek选择表情仍待月月试用，模拟测试不证明模型永远调用正确；保留思考/自动选择/普通正文，不进行退回纠正或伪造工具历史。
