目的与需求：按月月已同意的方案，在IF保留完整原文的前提下压缩模型旧上下文及聊天前端展开量、保留最近对话，点击轻提示分页展开原文；新增Notes存放小机与人的笔记，使用Apple手记图标，页面沿用IF样式。

## Scope
- 承接已提交2846843的小项，不改音乐或电话。IF main仅原docs/chatdiscribtion.txt未跟踪，继续保留，无remote。
- 聊天默认最近20条，轻提示按20条展开更早原文/收起；全局原message_index不变，支持Quote/Delete/语音/流式；笔记来源跳转可加载目标范围并定位。前端展开量独立于发模型上下文，不删除原文。
- session-memory保留最近20条（少于20条不压缩）；软阈值触发后累计5条用户发言再压缩旧前缀，初次越阈值记作第0轮。用户配置模型上下文上限时在90%前提前触发，不填写时明确无法识别真实硬窗口；强制压缩仍立即执行。默认阈值沿原值，UI解释可配置。检查点失败/取消不替换，原文搜索仍可用。
- Notes以IF现有IndexDB增加notes表存储，复用IFFileStore读写，升级仅加表。按profileId隔离，区分companion/user署名，来源包含conversationId与真实messageId，保存时间及修订历史；本轮提供新增/读取/搜索/编辑用户笔记，不提供删除/批量治理。Profile删除后笔记保留只读历史，不借机删库。
- Notes入口用Apple Journal官方图标，Clear沿现有白线图标风格；仅图标参考Apple，不仿界面，不连系统Journal/Freeform。新增App沿现有layout自动补空位，已有布局不重排。
- 小机可经显式Profile开关的notebook工具add/search/read自己的笔记，群内仍仅各自笔记并保留来源群；不给其他小机读取。用户“记一笔”按钮请求当前私聊小机记录最近内容，结果明确，可拒绝无值得记录内容；不伪造小机署名。人可在Notes自己写，署名My notes。
- 模型上下文注入该小机有界笔记概览（最多3条/2400字），不把整个本子全塞回去。压缩提示允许模型给出可选值得记的note；支持旧纯文字摘要兼容，仅在成功提交完整检查点后幂等落笔记，摘要仍独立保存。失败说明，未成功的笔记不宣称已记录。
- 最小文件范围：新notebook-store.js/notebook.js/notebook.css、history-window.js及必要测试；file-store/session-memory/tool-settings/profile-tools/builtin-tools/messages/view/phone/index/icon-theme、图标来源与版本脚本接线，必要样式。无依赖安装/系统改动/Continuum移植/原文迁移，localStorage原文容量不足作为遗留明示。
- 定向Node核验历史窗口索引/展开、5轮/硬窗口/取消/保留原文、笔记隔离/来源/去重/失败；CLI RPphone-IF同窗口隔离存储/模拟API验收390/320，确认图标/可读笔记/来源回跳与真实消息操作；双版本0.7.13-test/code23离线打包、资源/签名/General私人素材核验。精确本地提交，README/计划记证据，HOME本机DEVLOG及Memo原文追加简短结果，导航仅复核。

## User clarification
月月说手记/无边记“只是APP图标啦”；不把苹果App界面复刻作为需求，也不调用苹果系统App保存笔记。

## Implementation and verification
- Notes沿现有文件库IndexedDB加notes表（version3）；独立store/UI/CSS，Classic使用官方Journal图标，Clear复用既有白线笔记本图形体系，设置预览与原App布局自动容纳Notes。未变HOME架构、住民身份、工具入口或机器导航。
- 每小机笔记隔离、companion/user署名、原消息ID引用、用户笔记版本保留；已删Profile保留只读历史本。notebook工具按现有注册与Profile开关授权，复查当前权限与住民存在，群成员仅访问自己的本；search只返10条短片段，read返当前正文/历史版本数。小机写入及Make a note反馈以实际工具保存结果为准。
- private/group提示补最多3条/2400字笔记概览，压缩保持独立检查点并支持可选有价值笔记；纯文本摘要兼容。超过软阈值后5条新增用户发言再压缩；群成员发言不算用户轮次。已知窗口90%提前压缩，最近20条仍超配置窗口时停止模型请求并保留原文/已生成摘要；窗口未知不能保证不超实际服务商窗口，估算有误差。
- 前端只建最近20条消息DOM，Earlier conversation按20条展开原文并保留滚动，Back to latest收起；来源跳页最多20条并保留全局索引，Quote/Delete继续指向原文。发送新消息恢复最新页。此处仍从现有同步store取全量历史，原文localStorage配额/深拷贝和搜索/JSON上限未解，不宣称无限聊天或真机无闪退。
- 38项相关Node通过（notes-memory6、tools-memory18、message-actions8、user-feedback6），新改已知窗口保护后受影响notes-memory6再次通过。原摘要测试改为38/32条并使用force，保留其原文、取消和哈希断言；另有新测试覆盖5轮延迟与20条完整尾部。首次窗口保护夹具全部消息正文相同导致有效前缀哈希可复用，改为逐消息唯一正文后边界断言通过，未改变哈希规则。
- CLI复用RPphone-IF同窗口同标签，替换localStorage与独立测试IndexedDB，未写真实聊天/Key。390/320验证Journal图标/Notes列表、用户增改与版本、另小机空本隔离、Make a note实际本机工具落笔、75条原文的20/40/20页切换、来源跳到index4及Quote原索引、无横向溢出，pageerror0；截图已看。首张主屏截到动画，等待blur(0px)重截；截图发现新按钮继承字体/Notes顶层未隐藏底页，已局部修正并复验。
- 隔离旧v2库保存一条文件及Blob，加载现有open升级v3后notes表存在，旧正文/Blob字节保持；未全库复制、清空或迁移原文。测试库仅为本机验证产物。
- 本轮没有真实服务商、付费合成、真机升级/大容量/OOM验收。后续原文增量保存/真正数据库分页/备份需要独立明确范围，音乐后置。
- 最终0.7.13-test/code23双包离线构建通过：Personal135/General126运行资产与最终源码逐字节一致；General私人素材/同哈希排除通过；两包沿原签名SHA256 2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538。Personal15967371 bytes/SHA256 7099a6a5c5b79e01b6a843bb271b5a7cacf7a69fcb2765c17f377407c98bf44a；General9233095 bytes/SHA256 5ef5bfb7bbeca690201cfa809938c0ede8be54799aaea0585d03f56ff516c461。已知窗口尾部超限保护在首次构建后补齐，最终已重新打包/核验。
- README职责/使用与限制已更新，HOME导航/架构/文件索引仅复核无新HOME边界；本机DEVLOG沿既有忽略规则只记短结果。Memo保留原始六条反馈并追加已完成/待真机/原文容量遗留与音乐后置，不关闭整个反馈。精确提交IF本地main，无remote；原docs/chatdiscribtion.txt保持未跟踪。

2026-11-30 更正：按月月明确的三个保存时机，压缩正文现必须存入对应小机Notes，替代本文件原先的可选note行为；失败补写与最新检查点恢复见[当前修复计划](2026-11-30-compression-notes.md)。
