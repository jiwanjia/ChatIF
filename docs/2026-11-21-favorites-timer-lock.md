目的与需求：为IF群聊与小机新增可持久保存的Favorites收藏，并将计时标题改为Little plan同步的只读文字、移除THIS SESSION、锁定活动计时的任务修改；交付0.7.11 personal，电话仅查阅开源资料讨论。

## Scope
- 复用contacts-store.js原本机状态增加favorite映射（不写进Profile/模型/导出）；支持真实联系人、已保存群和三个样例，保留默认yan收藏。isFavorite/setFavorite统一读取与回滚保存失败，编辑联系人不丢收藏。
- messages.js聚合时读取收藏，messages-view.js聊天右上角花饰换原风格心形Favorite切换，aria-pressed/标签状态明确；保持已有Favorites筛选和搜索，可直接打开群/私聊，重开保留。切换不重建聊天或影响在途回复/草稿，不加工具。
- pomodoro.js/css移除THIS SESSION和sessionTitle输入框，显示只读任务标题/未选择提示，按Little plan任务点选同步。任务只从Little plan新增/删除，无改名入口；删除空闲选中任务时清除对应标题。保留旧活动计时与原标题，不迁移/删除已有数据。
- running和paused期间仅Pause/Resume与Reset控制当前计时：禁用任务增删/勾选/选择、模式/时长；事件层同样防御绕过disabled。禁止重复点任务偷启/恢复；只用Resume恢复。保留tools计时启动/取消合同，不扩工具能力；Reset或自然完成后解锁。
- 最小文件范围contacts-store.js/messages.js/messages-view.js/messages.css、pomodoro.js/css与必要定向测试（含修改原ui-feedback计时断言），版本build.gradle/build-test.ps1/verify-apk.py、README与本plan。
- 必要Node测收藏持久/隔离/失败回滚和计时状态合同，一次现有CLI RPphone-IF合并390/320验证Favorites收藏/取消/搜索/群/重开；计时只读标题、活动时所有编辑锁定、Pause/Resume/Reset/完成和跨App/重载。无真实API/Key/付费请求。
- 原离线工具链仅personal0.7.11-test/code21，128运行资源/原包名签名核对；原docs/chatdiscribtion.txt保留。精确本地main提交，无remote；README说明职责，HOME地图/文件索引/架构只检查真实变化，DEVLOG短时间线与Memo试用更新。
- 电话只读研究Pipecat/LiveKit/OpenAI Realtime示例，不安装依赖、不新增服务、不接Codex/认证/麦克风/收费API、不改变Phone当前预览。建议后续独立版本，需确认语音供应商和接入方式后另plan。

## Starting evidence
- IF main 04bf137；仅原未跟踪docs/chatdiscribtion.txt，本轮不涉及。
- messages-view.home已有Favorites筛选，messages.sampleContacts仅yan写死favorite=true；Contacts保存未提供收藏状态。
- pomodoro标题独立输入，任务可在计时期间删除/勾选；模式和时长虽有disabled，但时长事件缺运行态保护，focusTask允许按同任务恢复。

## User correction before further implementation
- 月月明确指定收藏入口只放Messages每行时间的左边：空心小心点击实心，再点取消；撤回本轮尚未交付的聊天头收藏按钮。messages-view将行改为同层的会话打开按钮与时间/心形按钮，避免嵌套button；messages.js按data-favorite-id原地更新或从Favorites取消后重渲染列表，保留搜索。其余计时/持久化/交付范围不变。

## Implementation and verification
- 最终收藏入口按月月最新指定实现：Messages每行时间左侧心形，空心/实心切换；群、真实联系人和样例共用已有Favorites过滤。会话打开与收藏是同层按钮，收藏不误开聊天。contacts-store的独立映射兼容旧数据、编辑保存与导入，不进提示词/导出/工具；写失败回滚。
- Timer去THIS SESSION及sessionTitle输入，标题改只读任务文字；运行/暂停禁任务增删、勾选、切换、时长和模式，事件处理同样守卫；Resume只在主控制，Reset/自然完成解锁。删除空闲选中任务清标题，原deadline/任务数据与工具合同保持。pomodoro仍仅负责同一个计时器，未为行数阈值拆无意义模块。
- Node定向5项通过：favorites.test.cjs两项（群/联系人/样例/持久/资料编辑/导出隔离/写失败回滚），ui-feedback三个受影响计时合同（真实deadline恢复/完成一次/提醒/任务重复启动与paused保护）。
- 复用既有CLI RPphone-IF单窗口同标签：390/320收藏位置与filled状态、点心不进入聊天、群与私聊Favorites搜索/打开/取消、重载保留通过；计时只读标题、THIS SESSION移除、running/paused全控件禁用与事件绕过、Pause/Resume/Reset、跨App/重载、空闲删除清标题通过。四张截图在.tmp，均已查看，无横向溢出。浏览器时钟快进完成测试最初在UI tick前立即断言失败，改为等原250ms更新后通过，无产品代码改动。
- Offline personal构建成功，0.7.11-test/code21/com.yueyue.ifphone；128运行资源与源码字节一致，原签名SHA256 2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538。APK15939188 bytes，SHA256 7da8d1f9294c60544d0d06fe92b3bb404bceb0a1556fab1e4e00ad08289c8072。无general/安装/真实模型请求。
- README记录IF当前职责；HOME_MAP/FILE_INDEX/PROJECT_MAP的IF目录导航复核无新HOME边界，未复制活动实现到HOME。原docs/chatdiscribtion.txt保留；IF无remote，仅本地main精确提交。

## Voice discussion references (read-only)
- https://github.com/pipecat-ai/pipecat — STT/LLM/TTS可组合，支持WebRTC/WebSocket，适合学习多服务商实时语音管线。
- https://github.com/livekit/agents and https://docs.livekit.io/agents/logic/turns/ — 现成轮次检测/打断、已播放文本截断和实时模型/管线接入，完整采用涉及额外服务部署。
- https://github.com/openai/openai-realtime-console — 官方WebRTC最小参考，需API凭据；仅作为音频模型路径示例，不能把既有文字/合成API等同实时语音。
- 建议后续独立范围先确认服务商、前端/服务端凭据与网络路径，再实现持续听/语音轮次检测/流式回复/可打断与手机回声处理；不是所有人一直重叠说话。本轮未接入电话或Codex，月月先前暂不接哥哥的边界保持。
