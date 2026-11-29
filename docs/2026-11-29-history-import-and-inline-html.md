目的与需求：支持 DeepSeek 分享链接导入、Claude JSON 多对话窗口识别，并让聊天 HTML 在消息位置直接展开；先完成源码预览，不打包 APK。

## Scope

- 复用 Contacts 的导入预览、逐窗口选择新建/已有小机、追加/去重和保存失败回滚。IF JSON 兼容保持；Claude 多窗口分别保留标题、顺序、文字、已知时间和来源消息身份，不导入账号/API配置。未知结构或无法表示的内容明确反馈，不静默丢弃。
- Claude样本实际是7个窗口1488条消息，text/content、human/assistant、uuid/parent_message_uuid、created_at等字段；只读取结构和计数，原文件不改不提交。保留text及可用thinking，缺标题用明确默认名；重复身份以conversation UUID和message UUID共同隔离。分支按原导出数组顺序全部保留并在预览说明；tool_use/tool_result元数据不导入不执行，文件引用无实体不伪造附件，预览明确报数。每窗口默认勾选，可取消不需要的窗口。
- DeepSeek 只读取用户提供的公开分享链接；先核对实际分享数据和完整性，再实现解析及必要的原生只读网络适配。不登录、不绕过访问限制、不使用第三方代理。真实读取未成功前不得声称支持已完成。
- HTML 正文（完整HTML文档、HTML代码围栏及独立HTML块）和HTML附件直接在消息位置用opaque sandbox iframe显示；保留原文存储、复制、引用和API上下文。普通Markdown/代码保持；HTML不被Chatty分句拆开。流式文本完成后展开，避免逐token重启脚本。
- Android边界核对更正：MainActivity的addJavascriptInterface会注入所有frame，opaque origin不能隔离原生Java桥。因此原生主WebView内的HTML使用无scripts的sandbox直接显示外观，并提供Open interactive preview复用原独立无桥WebView/Dialog；浏览器内嵌可交互。此条取代下方最初“Android直接使用同一可执行iframe”的设想，未扩大原生架构或更改接口。
- 内嵌高度随内容变化，超出55vh时在iframe内滚动；仅接受同一iframe窗口及其随机标识发送的数值高度，不能由消息修改主站其他状态。
- 月月追加Chatty流式：生成过程中直接显示发言者头像与姓名，正文依照现有分句规则呈现多个气泡，未完成末句继续逐字更新；thinking仍独立折叠，Normal保持单泡。私聊/群聊使用实际发言者，停止/完成仍走既有持久化；HTML只在最终消息展开，流式预览保持转义文字以免每token执行组件。
- 本追加仅chat-response-view.js、必要messages.js/group-chat.js的发言者信息接线和chat-response-view.css；定向测试与同窗模拟流验证。
- 月月追加偶发头像/姓名缺失：核对流式、正式消息及群聊发言者切换，保留Appearance中Show names/Show avatars主动关闭的既有语义，不擅自重置个人设置；没有复现证据时不声称所有旧包场景均已解决。
- 复用 chat-components 的CSP边界，无主站桥/凭据访问；内嵌iframe只开放scripts，不开放同源、导航、弹窗或网络。HTML附件保留原文件打开/编辑入口。Android内嵌使用同一无桥iframe，不自动打开原生Dialog。
- 文件范围：conversation-files.js、必要的新 conversation-import.js、contacts.css、index.html；chat-rich-text.js、chat-components.js、messages-view.js、messages.js、chat-enhancements.css；相关定向测试、README、本计划和HOME DEVLOG。只有确认链接契约后才细化Android文件。
- .gitignore精确忽略月月提供的/conversations.json，文件原位置保留；不打包、不提交私人导出。
- 验证多窗口/原顺序/重复/取消/失败输入保留，HTML交互/隔离/Normal与Chatty/重开、390/320。CLI固定RPphone-IF现有窗口，测试数据隔离，不保存真实正文到Git或测试样本。
- 已有worldbook及0.8.19打包修改属于其他已记录任务，本轮不覆盖、不提交。IF本地main无remote，精确提交本轮；其他未提交资料保持。

## Read-only findings

- conversation-files.validate仅接受if-conversations v1，尚无Claude格式适配；现有预览已支持多窗口逐一选择目标。
- chat-rich-text先escape再处理Markdown；HTML附件目前必须点击后打开Dialog，因此不会直接展开。
- 用户提供的DeepSeek公开链接在web读取失败，同项目CLI浏览器直接访问返回HTTP403，尚未获得有效分享数据。不以失败认定链接无效。
- Claude真实导出文件路径已询问，待核对。

## Results and verification

- Claude真实样本随后已提供，结构读取与实际转换逐条比较通过：7窗口、1488条（5/48/174/454/138/166/503），全部text逐字一致；13分支、68工具活动块、18文件引用有预览说明。原文件未改，未进入Git或测试fixture。
- 定向Node覆盖IF合同、Claude多窗/ID隔离/重复、正文与thinking/时间、未知格式拒绝及HTML/Chatty规则；最终次数以收尾检查为准。原verification/group-chat.test.cjs的3项在Key夹具初始化缺失IFCredentials时失败；内存替换为HEAD group-chat.js重跑同样3项同一错误，确认早于本轮onUpdate字段接线，不扩修旧夹具。
- 同一RPphone-IF CLI窗口：history-import 390/320预览/取消、仅勾选一窗追加、重复跳过、另一窗新建通过；chatty-stream实际模拟SSE从thinking到两泡/三泡/最终消息，姓名/头像持续可见、thinking展开保持、部分消息不提前保存、切换发言者与主动关闭姓名/头像通过。实际主API请求路径覆盖私聊，群聊发言者仅字段接线及预览切换核验，不宣称完整群聊真实模型已验。
- inline-html浏览器390/320×Normal/Chatty正文/附件真实按钮点击、无主站存储/DOM访问、刷新恢复源码和窄屏通过。早先自动点击误在开门动画未结束时执行；等待data-phase=open后同一真实点击脚本通过，不改产品入口。截图inline-html-*、history-import-*、chatty-stream-*均在.tmp，最终窄屏已查看。
- Android分支以浏览器模拟桥验证sandbox无scripts、独立预览打开与原生关闭回调撤壳；不等同真机。接口隔离依据[官方WebView API](https://developer.android.com/reference/android/webkit/WebView)与现有MainActivity源码。未改Java/构建版本、未打包。
- HOME地图/架构/索引无本轮稳定路由变化；IF职责说明留README；现有World/打包任务与反馈图保留。DeepSeek公开分享仍HTTP403，链接导入未实现，等待可读取样本/用户端打开状态。
- 月月确认手机可打开分享页；普通HTTP GET另返回202/空body，同样没有分享数据。不改网络、凭据或访问限制。需要可读取分享页样本才能核对真实解析契约，DeepSeek仍明确未完成。
- 最终相关Node39/39通过，JS语法及diff检查通过。Memo开发清单1756355856保存本轮用户级需求及DeepSeek待办；本轮源码精确提交到IF本地main，无remote。原World/0.8.19打包任务dirty未混入，不能宣称整个工作树干净。

## DeepSeek follow-up — verified endpoint

- 月月要求参考开源项目继续排查。已读FarSunShine/dsh-share-link-import的share.js和README，学习只读接口契约，不安装插件、不复制其DSH会话实现。实际匿名GET https://chat.deepseek.com/api/v0/share/content?share_id=zti6n4qj68a01h4c52 返回200/code=0/biz_code=0，2条消息，USER REQUEST与ASSISTANT THINK/RESPONSE；样本仅.tmp保存不提交。
- 实现share-import.js独立负责链接校验、有限请求与DeepSeek格式转换；保留接口导出顺序/正文/公开thinking/时间/稳定身份，报告不可恢复的其他片段与文件。未知角色/不完整消息明确拒绝，不把空体或业务错误当成功，不截断正文。
- Contacts导入处加DeepSeek分享链接输入和Read link，复用原逐窗口/目标预览确认。取回成功不自动写聊天，失败/取消保留链接；并发/迟到读取不能覆盖新选择。
- Android新增ShareImport.java窄只读适配，仅接收已校验share id，拼接固定HTTPS接口；无登录、Cookie、Authorization、第三方代理或任意URL，拒绝重定向，8MB/超时限制，随Activity释放。MainActivity只接线/关闭IFAndroidShareImport。浏览器尝试匿名fetch，若CORS拦截明确提示APK/JSON路径，不新增代理服务。
- 按必要范围修改conversation-files.js/contacts.css/index.html及上述适配，新增定向测试、Java编译/实际JSON/浏览器模拟链路验证；不打包，不修改既有World/打包dirty。

### Follow-up results

- 固定公开接口实际200/code0/biz_code0已读取；按真实2条消息转IF合同，正文与361字符thinking保持；读取/预览不落聊天，选已有小机确认后追加，重复读取确认跳过，原prompt不变，取消/失败保留链接，390/320布局通过。网络真实读取由Windows匿名HTTP完成，浏览器UI使用该真实payload与模拟原生回调，未宣称浏览器绕过CORS或真机请求已验。
- ShareImport.java与全部原生源码用现有JDK17/android35编译通过；固定域名+路径、无重定向/账号凭据、8MB与超时边界。share-import定向测试覆盖业务错误/202空体/非JSON/未完成消息/URL限制/UTF8原生回调。源码路径可用，原有APK尚不含本次适配。
- 本轮新增分享输入不清空；文件导入与链接读取复用同一预览函数及revision，晚到读取不能覆盖更新选择。真实样本只留.tmp，不进入Git；未安装依赖、未引入开源项目源码/运行包或代理服务。README最新小节取代先前待办状态。
