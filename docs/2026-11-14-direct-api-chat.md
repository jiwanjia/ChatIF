目的与需求：为月月和少量朋友试用的 IF 接通手机可独立运行的多家 API 文字聊天，优先简单的前端适配，不自建后端、不引入完整 DSH 或 Hub、不提前做商业产品架构。

## Scope

- 用户已确认手机脱离家里电脑独立运行、自带API Key、多家服务商；本轮明确要求开始。保留现有界面和本机联系人/提示词/独立历史。
- 复用浏览器原生fetch，薄适配既有Compatible API、Anthropic Messages、Gemini GenerateContent三类。Base URL与模型由用户填写，兼容接口不等于保证每个服务商均已实测。
- 现有DSH需宿主运行环境；本轮不为它新增Node/Ubuntu/后台服务或打包层。原生HTTP已能完成这次文字聊天，不安装依赖或引入SDK构建链。
- Check connection只在点击时发一条短生成请求，页面明确会消耗少量API额度，不发送联系人提示词或历史。发送消息时只带当前联系人历史与其生效提示词；旧Preview reply不发送给真实模型。
- Key只在当前页面内存中，联系人保存后用于该联系人的请求；刷新需重填。无硬编码Key、日志/URL查询参数Key、localStorage凭据或后台代理。
- 请求不带浏览器cookie，不跟随跳转，不自动重试；限时并可停止。错误显示HTTP类别或网络/CORS说明，不渲染上游错误原文。失败保留已输入消息，提供显式Retry。
- 本轮先完整文字回复，不增加流式协议解析、工具循环、记忆、账户、云同步、服务端、发布或APK。后续包APK时再核原生网络与受保护存储，不声称本轮网页已解决所有服务商CORS或手机真机问题。

## Files and checks

- 新增chat-api.js：三类请求/响应格式、内存Key、超时/停止与明确错误。contacts.js/view.js：沿原表单接测试和Key；messages.js/view.js：替换自建联系人模拟回复，增加等待/停止/重试；index.html仅加载脚本；messages.css仅调整状态行需要的样式。
- ContactsStore沿原存储，不改schema或迁移旧记录；若需过滤历史模拟回复，在请求组装处识别旧固定预览句，不删除旧正文。
- 新增聚焦Node fixture测试，核对三类协议/提示词/历史隔离、错误/取消、凭据不进入持久数据；浏览器隔离origin与假响应验证联系人设置→测试→发送→失败/重试→切换联系人→刷新，含390与短屏。不读取真实用户联系人、不发送真实Key或付费API测试。
- 浏览器按全局规则先list/tab-list，IF会话名RPphone-IF。README、此plan和HOME DEVLOG只记各自应有事实，不复制工程过程到地图。项目现有docs/chatdiscribtion.txt只读保留。
- 在本地main精确提交，本项目无remote，不新增远端。已有作者anhe用于单次Git提交参数，不改Git/系统配置。

## References

- https://github.com/deepseek-ai/deepseek-harness （Node/Web运行方式）
- https://api-docs.deepseek.com/api/create-chat-completion/ （Compatible Chat Completions）
- https://docs.anthropic.com/en/api/messages （Anthropic Messages）
- https://ai.google.dev/api/generate-content （Gemini GenerateContent）

## Acceptance

- chat-api.js是唯一新增运行模块，原生fetch直连三类接口；已有联系人表单/消息窗口接线，无后端、SDK或安装依赖。messages.js仍在原控制器内处理按contact ID隔离的异步请求，没有新增会话框架。旧样例与历史模拟回复原文保留，固定模拟回复只在请求组装处排除。
- 7项Node fixture检查通过：三类请求/正文解析、提示词与历史顺序、Key按ID隔离、HTTP/网络错误不泄露上游正文、非法地址/空响应、取消与超时不自动重试。
- 14项真实Chrome页面fixture检查通过：原表单测试/保存/发送、全局→联系人提示词/全局退出、纯文本显示、Key不进入localStorage、失败/重试不重复、等待禁重复发送、迟到回复不串窗、Stop、375短屏输入栏、刷新保留历史/清Key与显式Retry、0页面异常。390×844与375×667截图已查看；测试数据只在独立origin，未读取用户已有联系人。
- verification/chat-api.test.cjs是可重复运行的Node测试；verification/verify-direct-chat.js通过当前项目CLI运行，使用每次独立的*.localhost测试origin和页面fetch fixture，无真实API调用。两文件按明确路径纳入版本，不包含截图/临时日志或其他verification历史产物。
- 本地预览沿原home_services.py只监听4181。首次前台启动在进入服务循环前因GBK打印emoji退出，确认无监听后以同入口UTF-8/隐藏方式启动一次，未修改helper或系统编码。RPphone-IF初次浏览器路由脚本失败后会话超时，正常关闭并核实退出后同名重开，未换工具或并开同项目窗口；最终流程改用独立origin/页面fetch fixture完成。
- 未调用真实Key或付费API，未声称具体服务商CORS已通过；未新增流式回复、Hub工具、正式发布、APK或手机真机验收。
