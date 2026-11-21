目的与需求：在Contact Profile的Connection下新增仅月月可见的独立Usage卡，累计输入/输出/缓存命中token；Phone的Your people点击进入通话预览、Profile跳转小卡片默认折叠，月月/哥哥作为同列表两个预览；两项交付0.7.10且只打personal。

## Scope and decisions
- 用户已确认累计Usage方案：新contact-usage.js负责每只真实联系人独立本机记录与卡片，保存到独立localStorage键，不进入Profile提示词/聊天上下文/模型工具。只累计本版开始后此联系人已完成API请求实际报告的用量（含私聊/群聊/工具续轮/摘要/连接检查），不是费用；旧消息或导入不回填，删除聊天不减少。
- chat-stream.js从兼容prompt_cache_hit_tokens或prompt_tokens_details.cached_tokens、Anthropic cache_read_input_tokens、Gemini cachedContentTokenCount取Cache hit，属于输入子集，不重复加到输入/总量；保留既有每条回复用量。chat-api.js每次完整成功响应记录一次，无重复累计，不因用户后来删消息/导入而重算。未保存的连接草稿不建立联系人统计。
- 无用量显示Unavailable/无记录；累计中部分请求没报告字段时标明为reported，不虚构0，不把统计保存失败扩大成聊天失败。记录损坏保留原值并在卡片说明，不静默覆盖。按实际首次记录日期显示Tracked since，取消/断流未取到完整API用量不估算。无周/月筛选、重置、价格换算或导出全机累计等额外功能。
- contacts-view.js在详情Connection下挂Usage；contacts.css沿原纸卡样式适配320/390，conversation-files/contacts-store在既有消息usage可选字段中保留cache，旧版三字段兼容。
- calls.js复用现有call preview与电话球：Your people主列表为内置yan/yueyue两个预览+全部真实Contacts，全部点击进入同一无连接/无音频预览；名称头像按原store动态读取，真实联系人不再错误走OurProfiles。Profile跳转卡片放默认关闭的Profiles details，继续准确进入该人的Voice API编辑入口。保留最小化/跨App还原/结束，样例明确Preview，不新增真实通话或付费声音调用。
- 文件范围：新contact-usage.js和定向测试、chat-api/stream及相关用量测试、contacts-view/css/store/conversation-files、calls.js/css、index、Android0.7.10-test/code20与原build/verify脚本、README/本plan。不修改原未跟踪docs/chatdiscribtion.txt。
- 验证仅用量/隔离/保存/空缓存等必要定向Node和一次合并CLI：Usage保存重开/删除和导入不改变、未发给模型；Phone主列表两个样例和真联系人均能预览/电话球/结束，Profiles默认折叠且跳正确人/头像名字同步，320/390截图。模拟API，无真实Key/付费调用。
- 复用现有离线personal构建和原签名/包名核对，不构建general/安装依赖/改系统或HOME服务。README维护本轮职责，HOME导航/架构/索引无稳定入口变化只复核，忽略的DEVLOG追加短结果，Memo更新用户级试用。IF main精确本地提交，无remote；HOME其他任务dirty保持。

## Starting evidence
- IF main b219cc8，唯一原未跟踪docs/chatdiscribtion.txt在既有plan有明确保留记录。
- 当前calls.directory真实联系人data-phone-profile，两个内置样例在calls-samples折叠；render/unmount只按OurProfiles刷新名字，不能直接用于真实Contacts。
- 0.7.9只在消息保留input/output/total，尚无独立统计；chat-api每个完整响应已有统一usage归一化入口，复用即可，无须扫描全库或重写请求链。

## Implementation and verification
- contact-usage.js holds per-contact counters under if.usage.v1.<id>, read independently from profile/thread data. chat-api registers each fully read response once; partial reported fields remain usable in the ledger while incomplete per-reply totals stay hidden. Compatible/Anthropic/Gemini cache counters normalize without adding cache twice. Optional message cache survives portable conversation validation/export.
- Phone main rows now share the existing preview flow for both built-in samples and real contacts. Profiles is a closed details section, with the original exact-person Voice API callback. Current name/avatar resolution uses the correct store for each kind.
- Six focused Node tests passed: provider/cache/zero/partial usage, tool-round accounting, contact isolation, no automatic model-payload usage, reload/delete/import stability, corrupt/write-failure handling, existing streamed usage and portable message compatibility.
- Existing Playwright CLI session RPphone-IF reused. Mock API returned 100 input / 20 output / 40 cache; card survived reload. Real contact and both samples opened; minimize/restore/end passed; Profiles initially closed and opened correct Voice API editor. 390 Usage and 320 Phone screenshots visually inspected; Phone no horizontal overflow. No real API keys or paid requests.
- Offline personal build passed, versionCode20/versionName0.7.10-test, original com.yueyue.ifphone and signing certificate SHA256 2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538. 128 packaged runtime assets verified byte-for-byte against current source; APK 15941387 bytes, SHA256 9394284ad1ded7216c230b154871cae76eda4f8c944d264802fa11226a305ee8. No general build.
- README is IF responsibility/usage documentation. HOME_MAP, FILE_INDEX and PROJECT_MAP checked: no HOME entrypoint/component change requiring edits. Memo update accepted for personal-device trial. Original untracked docs/chatdiscribtion.txt preserved. No IF remote; local main commit required at close.
- Additional narrow-screen check: changing the fixture contact’s name/avatar propagated to the Phone preview. The follow-up script then tried to reselect a contact while Contacts had already restored its detail, causing a test-locator timeout; corrected the verification step to inspect the mounted detail. 320px Usage screenshot inspected and overflow check passed. No application change was required.
