目的与需求：修复IF Notes第三个保存时机——上下文压缩成功后的内容必须进入对应小机Notes；保留小机主动记笔记、用户Make a note另外两个入口，复用已有摘要、不要求用户重述需求，不打包。

## Scope

- 当前IF main工作树干净。既有压缩提示把笔记设计成可选note，且先存检查点、后存note失败不重试；这无法满足月月明确的第三个保存时机。本轮按月月“快点修，是notes”的授权纠正此处，不涉及HOME记忆系统。
- session-memory.js：成功提交完整检查点后，把实际压缩正文幂等保存为Companion笔记；记录所属小机及保存状态。笔记失败保留检查点与待补写内容，后续prepare/打开Notes重试；旧pending未存好前不覆盖为下一份摘要。旧有效最新检查点可复用，不额外请求模型、不重跑压缩。
- notebook-store.js：compression类型允许完整现有摘要上限16000字；其他笔记仍8000字。摘要作为已有压缩正文保存，Notes概览维持3条/2400字，不改变原文或权限隔离。notebook工具开关只控制模型主动工具，不阻止压缩流程保存自己的结果。
- notebook.js：打开Notes时补入有效检查点，并明确显示补写失败；私聊归原小机，新群检查点保存实际总结小机ID。旧群检查点未记录作者时按当前群总结小机/既有默认选人归入本子，以Recovered conversation summary标题标明恢复而非新生成；不冒充恢复未知历史批次。
- group-chat.js：保留/传递压缩笔记失败警告，防止群结果丢失提示。其余主动notebook与Make a note功能仅验证，不改行为。完成只存当前设备已有最新检查点，不能找回早已被旧版本覆盖的批次或尚未成功存下的正文。
- 验证三入口、纯文字/JSON note:null、工具关闭仍保存压缩笔记、失败重试/去重、取消/多批失败、长摘要、私聊/群聊隔离、旧检查点恢复。CLI同一RPphone-IF窗口隔离origin检查Notes实际列表/正文/来源及390/320。无真实API调用、安装、系统修改、资料删除或APK。
- 只同步确有变化的README/本计划、HOME忽略DEVLOG及原Memo待真机事项；IF精确提交并push原main。

## Results

- 压缩最终检查点提交后，实际摘要作为compression类型Companion笔记写入；不再依赖可选note或Notebook工具开关。保留原摘要时间、所属小机与原聊天来源；正文最长16000字符，普通笔记仍8000字符。
- 检查点先保存noteSaved=false，Notes成功后才标记；失败保留正文。后续prepare/打开Notes重试并去重；待补写期间不覆盖检查点，当前上下文在配置窗口以内时仍可继续回复，超出窗口时明确停止请求。群聊显示保存警告。
- 打开Notes恢复当前设备有效最新检查点；旧格式标题为Recovered conversation summary。已被旧版本覆盖的更早批次不能据此恢复；本轮没有读取或修改用户手机数据。
- `node --test notes-memory.test.cjs notes-collections.test.cjs tools-memory.test.cjs`：44/44通过，涵盖三入口、JSON note:null/纯文本、工具关闭、失败重试/不覆盖、取消/多批失败、9000字正文、私聊/群聊作者与来源、旧检查点与并发恢复去重。旧summary复用测试补入实际NotebookStore依赖。
- 现有Playwright CLI RPphone-IF单窗口、隔离if-compression-notes-3.localhost:4181：9项三入口/实际IndexedDB/正文来源入口/My notes隔离/390与320布局/去重检查，以及4项写入失败可见/旧检查点重新打开恢复/正文回显/刷新持久化检查通过。两张截图已查看；脚本与截图在.tmp/compression-notes-*。
- 无真实模型请求、依赖安装、系统配置、APK或手机安装。源码修复完成，手机须后续获授权打包更新后验证。
