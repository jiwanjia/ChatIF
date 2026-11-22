目的与需求：按月月的IF用户反馈优先完成背景、Profile删除、模型预设与语音条小项，再只读核查长期对话与记忆，音乐接入后置。

## Scope
- General恢复Personal同一进门房间与随时间变化天空；Settings独立Background选图/恢复，不影响Cover photos。沿appearance.js/css、phone.js、room.css、index.html现有能力，有界处理图片，兼容旧设置。
- Contacts详情增加Delete profile和二次确认，提醒先Export conversation JSON；删除指定联系人及私聊/草稿/收藏，群移除该成员但保留群原文与文件库。在途私聊或相关群阻止删除；持久化失败回滚。清除该联系人的聊天/语音凭据、摘要和用量，其他联系人不变。
- 自动保存已成功保存的聊天模型配置为本机预设，编辑器可选用；provider/baseUrl/model独立于人设/工具授权，Key用既有credential存储独立保存并复制到选用的联系人，不进入JSON或包。新增model-presets.js负责预设，Contacts原模块接UI，credential-store扩预设命名空间。
- 手动点击Fetch models以当前URL/Key请求三种已有API的models列表，支持分页与失败/取消/过期结果保护，保留手填Model ID。只发送模型目录请求，不发送对话，不真实调用付费服务，官方协议来源附后。
- 持久语音附件改气泡内可点语音条，首次收到时自动播放，之后点条重播；旧历史/重开不自动重播。阻止自动播放时显示点播提示；保留录音预览与现有按需Play voice API入口（移到气泡内），不新增自动付费合成。chat-voice.js、messages-view.js、messages.js/css接线。
- 长期记忆只查session-memory/contacts-store/messages/group-chat/conversation-files/工具权限与Android存储：核验压缩保留与检索范围，用隔离数据验证失败容量边界，报告长聊风险及轻量记事本/Continuum的取舍；不迁移正式数据、不实施记忆系统或接音乐。
- 必要定向Node测试覆盖删除回滚/群保护、预设隔离与模型目录、语音首次播放/重播，以及已有摘要原文测试；复用CLI RPphone-IF单窗口同标签隔离数据验收390/320、截图在.tmp。不读已有Key、不动真机/真实对话。
- 小项完成交付0.7.12-test/code22双版本APK，原离线构建/签名/资源与私人素材排除核验，新增运行脚本按既有Gradle通配打包。README/本计划记录结果，HOME DEVLOG一条短结果，Memo原正文保留并追加结果与优先级；HOME导航/职责索引仅复核真实变化。精确提交IF本地main（无remote）；现场核对HOME的DEVLOG按既有.gitignore排除，不强制加入Git或为日志改忽略规则。原未跟踪docs/chatdiscribtion.txt保持。

## Starting evidence
- IF main，仅docs/chatdiscribtion.txt原未跟踪；IF没有remote。
- General通过room.css隐藏天空、phone.js仅Personal换房间图。背景/封面当前无独立设置。
- contacts-store全部对话同步JSON写入同一个localStorage键；摘要另存，search按当前会话原文关键词搜索。存在全量复制/渲染与容量风险，尚不能承诺无限长期聊天。
- 声音工具已保存音频到IndexedDB，当前原生audio与文件引用重复；历史文本合成按钮在气泡外。

## Model directory references
- 月月再次明确：General必须保留一开始的小窗户和小橱柜。默认使用同一完整房间图与天空遮罩，验收必须目视核对；不以背景功能替换默认设计。
- https://developers.openai.com/api/reference/resources/models/methods/list
- https://platform.claude.com/docs/en/api/models/list
- https://aistudio.google.com/api-reference/models/list-models

## Long conversation and memory audit

结论：压缩后原文仍能搜索，但当前实现不能保证大量长期聊天一直保存且不闪退。建议下一轮先补存储与分页，再做轻量记事本；音乐排在这些之后。

| 问题 | 现状与证据 |
| --- | --- |
| 压缩是否删除原文 | session-memory.js prepare只提交独立摘要检查点，包含覆盖数量、原文前缀哈希、摘要和时间；compose仅替换发给模型的旧上下文。contacts-store私聊/群原文未删。摘要失败、取消、不缩小上下文时不发布部分检查点。已有三项隔离测试实际验证原文保留、摘要后搜索精读、失败/取消和前缀变更失效。 |
| 谁能搜索什么 | builtin-tools的conversation_search按Profile search开关提供当前私聊或当前群原文的关键词搜索/按message_index精读；10条结果分页、每次精读12,000字符。不是跨联系人全文搜索、语义检索或自动长期召回。Messages列表搜索只过滤会话行，没有给人搜索整段历史正文的入口。 |
| 容量风险 | 所有contacts/groups/threads/drafts/内联头像集中在if-contacts-v1，persist每次同步序列化全库；thread每次JSON深复制。摘要和外观图片也在localStorage。浏览器localStorage通常每origin约5MiB，Android WebView实际容量本轮未测，不能直接按字数给可靠上限。模拟配额失败已验证append不落盘新消息且回滚内存末项、旧落盘正文保持；并不等于所有写入口都有相同回滚。 |
| 卡顿/闪退风险 | messages.js render将整个会话交给messages-view，全部创建DOM；列表预览还反复复制每段完整history。session-memory search先复制全历史再扫描并构造全部命中，最后才截分页。压缩仍会做完整前缀hash/投影；因此压缩减少模型输入，不能降低原文存储/全量渲染开销。没有真机大数据/OOM验收，不宣称已复现或解决闪退。 |
| 上下文窗口 | 默认自动压缩阈值250,000估计token，建议提示200,000；估算UTF-8字节/3，不是服务商tokenizer，未按实际模型窗口自动调整。短窗口模型可能在触发前超窗。压缩保留至少4条近期消息，摘要可多批生成且有100批上限；摘要属于有损提示材料，应靠原文查证。 |
| 备份限制 | conversation-files目前JSON导入/导出8MiB、导入最多10,000条/200段会话；附带文件/表情为引用，不是跨设备完整素材备份。Android启用DOM存储且同包名/同签名更新沿原origin，不主动清库；不代表卸载/清数据后还保留。 |
| 已有外接记忆 | Tools已有MCP inventory与显式授权，Profile独立选服务器，同一server条目不能绑多个小机，群不暴露remote MCP。MCP工具入口不等于内置完整Continuum服务。 |

### Recommended next scope (proposal only)

1. 原文按消息ID增量写IndexedDB，索引conversation/time；复用现有文件库能力但保持消息与附件职责。旧localStorage先只读迁入并校验身份、正文、数量，成功前后保留原数据与明确迁移状态；不在本轮迁移。
2. 聊天默认加载最近一页，上滑加载旧页；列表读末条预览，搜索按页/游标返回并能定位原文；JSON分段/流式导出或可恢复分卷，避免8MiB和10,000条阻断长期备份。显示保存失败/可用容量，真机以逐步数据量做验收。
3. 轻量Notebook按小机与会话隔离，区别user/companion署名，保留来源消息ID、时间、修订历史。提供有界read/search与write_note：小机自己想记时调用；用户“记一笔”请求小机记录并显示结果；压缩时仅有值得留的内容才另记，摘要与原文仍各自保留。每轮注入短概览，详细笔记按需读，避免整个本子再塞满上下文。是否自动生效/用户审核需月月下一轮确定。
4. Continuum V7承载Raw/Episode/Atom/Reflection/Core与审批/可信住民隔离，九工具只是这些已有服务的入口，不能复制几个工具名就形成系统。本轮对照V7第2–4、6–9、11节与当前进度/路由；IF小机不能借家中yan/yu身份读取正式私人记忆。普通用户小手机优先本地Notebook；确有外接需求时复用既有MCP并提供独立身份与授权，按需求先开放有界读取与待审提案等所需能力，不先移植整套九工具或另写Continuum业务。

容量参考：[MDN Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)。这里的存储与Notebook顺序是哥哥根据代码和蓝图给出的建议，尚未获得下一轮实现授权。

### 月月补充的前端压缩方案
- 月月希望模型上下文与聊天前端都自动压缩旧内容，IF完整保留原文；点击轻提示加载并展开被压缩原文，最近对话保持连续，尽量没有明显体感。月月将触发细节交给哥哥决定，并举例过阈值后再5轮。
- 哥哥建议：最近20条消息始终完整展开；超过软阈值再累计5轮，合并更早内容。旧消息使用一条低干扰提示，点击后按页读原文、可收起。历史预览量与发给模型的上下文分别控制，不把用户点击展开全部再发回模型。
- 5轮缓冲必须位于模型硬窗口以内；接近实际窗口时提前压缩。模型窗口需要已知配置或可核验元数据，未知时不能声称硬窗口保护已经具备。用户长消息和群多成员不能仅按“轮”忽略token预算。
- 本轮已说明可行并记录设计，小项0.7.12没有加入上述新压缩UI/触发规则；新方案的实现、迁移与真机长聊验证另行继续，原文容量缺口仍需补齐。

## Verification so far
- 6项Node定向通过：删除/群保护/失败回滚、现有与新保存模型连接复用/凭据隔离、三API模型列表/分页/过滤、容量失败与摘要精确清理。原摘要相关3项通过。
- CLI复用RPphone-IF原窗口同标签，用替换localStorage的隔离HTML与模拟API/音频播放检查：背景与Cover独立、恢复窗户/橱柜/天空、模型目录选择和自动预设/复用、删除取消及导出提醒/删除后群原文保留、气泡内语音条/首次播放/点击重播/重开不播/被阻止提示。390/320截图已目视检查。未读取原Key或写原浏览器聊天。
- 浏览器脚本首轮用Buffer构造上传文件被CLI运行环境拒绝（Buffer未定义），改用本轮截图上传通过；实际确认弹窗被CLI截取为modal输出，已观察到导出提醒，后续隔离confirm替身完成取消/确认分支。恢复原页面时旧4181服务偶发builtin-tools.js连接拒绝，与此前任务同现象；本轮隔离验收pageerror为0，不扩修服务。
- 补验旧appearance记录没有background字段时兼容原房间，320px模型控件无横向溢出。截图发现contacts-field的display覆盖hidden，已局部补充[data-model-results][hidden]规则；默认未取目录时不再露出空模型选择器。尝试用evaluate替换Date测试四时段，函数仍读原时钟，未将该模拟结果记作产品故障或四时段实测通过；原updateRoomTime四分支未改。
- 最终双APK0.7.12-test/code22离线构建、原签名SHA256 2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538通过；Personal129/General120运行资源与源码逐字节一致、General私人素材及同哈希排除通过。Personal15948608 bytes/SHA256 2fe6c5f7ff319ec81ae49ea733decc0d8dd1f7754a3da7f3499844e69c69bd28；General9214332 bytes/SHA256 3148878fc2114a42cbdfd8984e8b3bb71c5cd222bf1eff494fbcf44555f041e5。首轮构建后CSS空选择器修订，已重新构建并重新核验最终资产；真实服务商和手机声音/更新待月月试用。
- HOME地图/文件索引/架构地图仅复核，无HOME组件或入口变化；DEVLOG为既有忽略的本机日志，保留其Git边界。原IF未跟踪docs/chatdiscribtion.txt及HOME其他任务差异保持，不能称整个HOME树干净。
- 月月随后明确同意上述压缩体验，并提出新增App存小机笔记、手记/无边记风格；哥哥采用Notes独立入口与条目式手记方向。此小项任务先精确提交，后续压缩与Notes的明确实现范围另建目的匹配计划，不回写成0.7.12已实现。
