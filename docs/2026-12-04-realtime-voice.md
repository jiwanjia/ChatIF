目的与需求：为 IF 优先实现后台、锁屏及关闭界面后仍可使用的可打断语音通话，先核实可复用的开源完整应用与语音模块，再按已确认范围实施；保留当前小机、上下文、声音配置及被打断时已经生成的文字。

## 当前授权与顺序

- 月月已要求设置 goal 并开始，优先寻找能够大部分沿用的开源项目。当前 goal 为完整语音功能；本文件先记录调研与接入边界，源码实施项必须在开始前细化到具体文件。
- 语音优先。后台音乐为明确需求；手机控制不阻挡语音交付，健康权限不混入本轮。
- 不安装依赖、不改系统配置、不读取凭据、不打包 APK。需要依赖时先列明版本、用途、目录及开销，取得安装授权。
- 不以更换为其他完整 App 的方式覆盖 IF 当前界面、联系人、历史、文件或设置。
- 月月随后澄清取舍：可以牺牲一些体验来换取程序稳定，不能按相反方向实施。具体简化项先说明并确认；后台、锁屏、插话和自选小机/声音仍属明确目标，不自行裁掉。

## 已确认行为

- 用户插话：立即停止播放并清理待播音频，取消尚未生成的余文；已生成文字保留。记录播放/打断边界，后续上下文不能把未播放部分当成用户已听到。
- 持续收音、自动轮次判断、流式回答；停顿阈值可调整，VAD 与语义轮次结束不是同一种能力。
- 用户接听后才进入通话收音。来电、接听、拒接、挂断和错误有真实状态；不能显示假连接。
- 切后台、系统锁屏和划掉最近任务不作为用户主动挂断、停音乐或解控的依据。系统强行停止、关机及厂商进程回收的恢复能力须分别验证，不承诺无限保活。
- Chat、小机安排的定时唤醒、番茄钟事件进入同一小机任务入口；联系人、工具授权、任务原因和对话范围必须可追溯，避免重复触发。
- 用户自己打开番茄钟只计时，不自动限制 App。用户聊天告知或小机通过工具观察到计时后，小机可以调用控制工具；控制也可在番茄钟以外使用。
- 手机控制工具开关代表允许使用，不等于启用控制。关闭该小机工具后解除它发起的控制并取消关联待执行动作；切后台不解控。具体控制动作和多小机冲突规则在后续控制计划中确定。

## 本轮只读证据

- 当前 IF 为 Java 原生壳 + WebView/JavaScript，compileSdk 35 / targetSdk 34；已有模型请求、工具循环和独立联系人，不缺 Agent 概念。
- calls.js 仍是样例通话界面；voice-api.js 是整段 ASR/TTS，voice-recorder.js 是最多 60 秒手动录音，不是实时通话。
- MainActivity.onPause 关闭 IFChatVoice，且无活跃聊天回复时暂停 WebView。ReplyService 为 dataSync，最长 15 分钟，START_NOT_STICKY；不能充当通话或音乐服务。
- 音乐由网页 Audio 播放，无 IF 自有原生后台播放服务。BreakReminder 使用 setAndAllowWhileIdle 非精确定时，不能作为准点来电的完成证据。
- IF 根 LICENSE 为 AGPL v3。候选许可证是选型事实，不能把 GPL/AGPL 自动理解为不可复用；真正导入时逐文件保留来源及许可证并核对第三方依赖。
- 当前 main 工作树已有 28 个 tracked 修改及 3 个未跟踪旧任务文档。已查 README、Git diff stat、0.8.28/29 与 0.9.0/1 任务记录，内容涉及音乐登录/路由、长回复、照片、Notes 兼容及 UI。当前调研不覆盖、不暂存这些内容，也不声称整个工作树干净。

## 开源候选与实际复用边界

下列 revision 是本轮 GitHub API 读取到的树，不代表已下载、构建或真机验收。

| 项目 / revision | 已读到的实现 | 对 IF 的取舍 |
| --- | --- | --- |
| [Hermes Vox](https://github.com/chezgoulet/hermes-vox) / e6b6723607fefc904296af4d3181aac0d37b4184 / GPL-3.0 | VoiceService、VoiceController、BargeAudioPath 与架构说明：连续语音、打断、缓冲起音、停顿和文字分段；默认模型/部分路径偏英语，支持配置远端识别 | 语音算法和流程的主要候选。整套依赖 Hermes gateway；VoiceController 约 4400 行并绑定 Hermes 领域对象，VoiceService 仅保活、控制器仍归 Activity，不能整文件搬入就声称满足关闭界面后继续通话。优先核对可独立裁剪的小模块。 |
| [agentring](https://github.com/mutonby/agentring) / 18cf81d36591801980463f189e8d64ab0af014f5 / Apache-2.0 | 原生 CallService、CallStyle、Ringer、TelecomBridge 的文件结构及 CallService 源码；响铃与接听后的服务类型分离 | 来电生命周期的主要候选。整套依赖 relay/daemon、推送和 LiveKit；IF 本地定时触发不照搬其服务器及认证链，引用原生模块仍需逐项解耦。 |
| [Droy](https://github.com/moonoops/Droy) / 3ce414a863b55c4c2aa1b26d76e7145acc0e6500 / AGPL-3.0 | VoiceRuntime.java、VoiceMedia.java、runtime/voice/realtime.mjs；手机 Agent、工具和原生语音桥 | 可研究手机工具与运行时接口。但当前 VoiceRuntime.start 明确拒绝非 standard 模式，提示实时音视频暂未开放；不能因仓库有 realtime.mjs 就认定原生实时通话可直接使用。嵌入其 DSH/Node 整套运行时另属架构替换。 |
| [AI Assistant for Android](https://github.com/souravanand001/ai-assistant-android) / c019eca52ffb94854bb8e7c04dfbaf7e01923552 / MIT | VoiceStateMachine、VadIntelligenceProcessor：Sherpa VAD、短噪音过滤、说话/播放状态切换 | 小型状态机参考，不能当成熟整套通话；README 自述插话有时不触发，已有 300ms 回声忽略窗也不能直接当 IF 的验收标准。 |
| [Speech Android](https://github.com/soniqo/speech-android) / a71bd0981dad6203b87ff09c86d18b2c5dba14e6 / Apache-2.0 | SpeechPipeline、SpeechConfig、sdk/build.gradle.kts：本地识别合成、可选 Smart Turn、取消轮次 | 可复用 SDK 候选，非完整 App。当前源码要求 SDK/Build tools 37、NDK29、CMake4.1.2 和 native/model 依赖，超出现有工具链；首版不默认为它升级构建环境。 |
| [Operit](https://github.com/AAswordman/Operit) / 7a39941bad80209973c535046a18195c5da9e647 / LGPL-3.0 | 文件树有 OnnxSileroVad、SpeechInteractionManager、QueuedTtsPlayback 和多语音供应商 | 完整手机 Agent 的后续参考；尚未精读这些实现，不称已确认可直接移植。 |
| [Wolfpkhan/voice_assistant](https://github.com/Wolfpkhan/voice_assistant) / 3e047c4e5ef1ed77a6d505f30940a7ef227e23ab | 完整后台语音服务、回声消除、录音和流式模型文件树 | GitHub 未识别许可证，当前未读到授权正文；在授权确认前不复制源码。 |

## 当前建议与待完成项

- 已确认有完整应用可参考，也有可大段复用的模块；尚未确认存在一份能大部分直接搬进当前 IF、同时满足中文/自选声音/关闭界面后台通话的完整实现。不报未经核实的复用百分比。
- 保留手机独立运行路线；继续以 Hermes Vox 的独立音频/轮次模块和 agentring 的原生来电模块形成裁剪清单，接回 IF 已有联系人、模型与工具协议，而不是引入第二套身份和记忆。
- 若裁剪需要引入比直接运行完整框架更多的适配，先比较真实文件和依赖成本，再向月月说明，不为了坚持先前建议而自行重写。
- 实施前补齐：可导入模块与传递依赖、中文端点能力、流式 Voice 适配合同、原生运行/存储所有权和恢复方式、具体文件/动作/风险、最少验证范围。
- 无论选何框架，麦克风/播放器由一个运行实例持有；接回界面不重复创建收音或模型任务，迟到回调不复活已挂断会话。

## 必要验证与收尾

- 调研阶段只读源码和许可证，不运行陌生仓库脚本，不安装候选 App 或依赖。
- 实施后仅做相关编译和少量轮次/取消/保存检查；后台、锁屏、划掉任务、回声与实际延迟以月月真机试用为最终依据，不以浏览器模拟代替。
- 真实 API、依赖安装及 APK 打包分别遵守明确授权。本轮未调用付费 API、未构建、未操作手机。
- 正式进展写本文件；README 仅在实现职责变化时更新，Memo 仅反映用户级状态，HOME DEVLOG 保留一条短结果；不改 HOME 地图。

## 首批源码实施：原生语音生命周期与音频入口

- 新增 `CallTurnState.java`：参考 AI Assistant for Android 的 MIT 轮次状态机，适配 IF 为不可复活的会话和带代次的回复；插话立即失效旧代次，保留已生成正文及已播放边界，迟到文字/播放回调不得改写新轮次。
- 新增 `CallUtteranceBuffer.java`：原生单路 PCM 的预录环形缓冲与停顿分段，语音检测结果通过接口输入；等待确认插话时保留起音，停顿按音频帧时长累计，静音/取消清空未提交输入。超出明确的内存上限返回错误，不静默截断。
- 新增 `CallAudioCapture.java`：一个 AudioRecord、平台回声消除与噪声抑制，独立于 Activity 的采集对象；它只拥有收音，不私自启动 UI、模型、播放或第二个麦克风。关闭可打断阻塞读取，启动失败/系统停录如实回报。
- 新增 `verification/CallAudioTest.java`：只验证真正影响正确性的插话起音、停顿、超长失败、旧回调隔离、已生成文字与播放边界保留；用现有 JDK17 编译运行纯 Java 部分。录音类仅用现有 android.jar 编译，不冒充真机验证。
- 新增 `android/THIRD_PARTY_NOTICES.md`：记录 MIT 状态机参考的完整版权许可和固定 revision；后续实际导入其他模块时再追加对应来源。
- 本批不接 UI，也不把基础类称为可用电话；后续仍须完成持有这些对象的前台服务、原生音频播放、Voice/Chat 请求和持久结果接回、来电调度及界面。
- VAD 候选已收敛为 `gkonovalov/android-vad` WebRTC 2.0.9：发布 AAR 155942 bytes，源码 compileSdk35/minSdk16，匹配 IF 当前 SDK35，Kotlin stdlib2.2.0 已有缓存。2.0.10 源码已要求 SDK36，不为追新升级现有链。库下载到 `android/app/libs/` 的安装授权已向月月询问，收到明确同意前不下载、不改依赖配置；检测库不是语义轮次模型，不能宣称已具备语义判断。
- 同批新增 `CallPcmPlayback.java` 与 `CallWaveAudio.java`：用原生 AudioTrack 逐块播放 HTTP 输入，不等待整段下载；插话关闭输入并清空待播声音，只有真实播放头走完才回报完成。WAV 编码和有界头部解析复用现有 PCM16/mono 合同，拒绝不支持的格式，不把 WAV 头或尾部元数据当声音。纯 Java 音频合同检查放在 `verification/CallWaveAudioTest.java`。
- README 只追加原生通话基础模块职责与当前未接通状态；暂存时仅纳入本批新增段落，既有音乐/0.9.1 文档差异不混入。

## 首批源码结果

- 已完成上述五个原生基础类和 MIT 来源登记。CallTurnState 保留已生成正文/已完整播放边界，拒绝插话、完成或挂断后的旧代次回调；录音对象与播放对象均不持有 Activity。
- 两个纯 Java 检查程序各覆盖 8 个场景：起音预录/不重复、思考停顿、取消清空、长静音、内存上限显式失败，以及 PCM 字节、额外 WAV chunk/尾部边界、不支持格式与传输截断。现有 JDK17 执行通过。
- 检查程序位于既有 `verification/`；当前 `.gitignore:2` 忽略新验证文件，按现有边界留作本机检查，不强制加入 Git、不改忽略规则。
- 录音、播放和音频合同用现有 android-35/android.jar 编译通过；检查中修正了播放创建与关闭并发时的资源释放窗口。未运行 Android 设备音频或真实供应商请求，不据此声称后台通话或回声打断已验收。
- 这些基础类尚未接入 Service、HTTP Voice/Chat、来电和 Phone UI；VAD 安装请求仍待明确回复，未下载依赖。Goal 保持 active。

## 第二批源码实施：后台语音请求合同

- 新增 `CallHttpRequest.java`：一请求一生命周期的可取消 HTTPS POST，沿用已有原生 MCP 的有限请求方式；无重定向、无自动重试，连接/读取/总时长分别有界，取消关闭流与连接，返回体不包含供应商错误正文或凭据。
- 新增 `CallVoiceConfiguration.java`、`CallVoiceTransport.java`：以现有 Voice 连接的 provider/base/key/voice/model 为唯一配置输入，沿用 compatible、elevenlabs、deepseek 的既有路径；ASR 上传 WAV，TTS 请求 PCM 或 WAV 后交给 CallPcmPlayback 逐块播放，不另设声音或替换小机。不能确认 PCM 的平台明确报不支持，不把 MP3 当 PCM 播放。
- 配置只驻留当前请求/通话内存，不写文件、不写日志。真实凭据和真实网络请求由用户实际发起通话时才使用；本轮检查全部为假连接，不调用真实平台。
- 定向检查 `verification/CallHttpRequestTest.java` 只覆盖取消、迟到响应、认证不跨重定向和失败不重试；配置/语音 JSON 使用现有 android.jar 编译，不下载 JSON 或测试依赖。
- 后续前台服务必须拥有录音/请求/播放，界面只订阅状态。现有 WebView 的模型/工具循环不能简单被 Activity 销毁；保留原循环的后台宿主和持久保存接线仍属未完成项，不以增加一个保活通知宣称完成。
- 同批新增 `CallSpeechChunks.java` 与 `CallSpeechQueue.java`，把文字流按确定的句界送入单一原生 TTS/播放队列；保留原文结束偏移，旧回复待播块在插话后全部失效，不并发播放或自动重试收费请求。中文句界、英文小数/缩写、跨 delta 标点和旧队列失效做少量定向检查；服务与模型驱动仍须后续接入。
- 新增 `CallService.java` 并在 AndroidManifest 声明 microphone 前台服务权限和服务：用户接通后由一个明确会话实例持有通话，通知提供挂断，划掉任务不自动停止，不用 Intent 传声音密钥；服务启动失败终止并回报，不伪装继续连接。它定义原生会话持有合同，音频/模型驱动组合及桥接尚需接入后才可启用通话。
- README 追加这些原生模块的职责导航；只暂存本轮追加，不混入既有 0.9.1/音乐文档差异。

## 第二批源码结果

- CallHttpRequest、CallVoiceConfiguration、CallVoiceTransport 已形成原生 Voice 配置和请求接入；现有三类 Voice 路径、音色和模型合同保留，compatible/ElevenLabs 请求 PCM，既有 deepseek 路径请求 WAV。未使用真实 Key 或真实平台，平台的 PCM 支持与中文/音色效果仍待实际试用。
- CallSpeechChunks 和 CallSpeechQueue 已连接文字块到原生语音请求/播放，保留源文本偏移。队列检查发现取消不能消耗未来回复代次，已改为独立失效标志；避免失败后下一轮无法开始。
- 8 个假 HTTPS 生命周期场景、6 个文字流分段场景、2 个真实执行器队列取消场景通过；队列检查没有创建播放器或发网络，验证的是旧块不进入供应商、失败不重试、不错误完成以及下一代次仍可用。
- CallService 与 microphone Manifest 声明已加入。服务持有会话、持续通知和显式通话 WakeLock，结束释放；onTaskRemoved 不主动挂断，START_NOT_STICKY 不在系统重建后偷偷重开麦克风。全部现有原生 Java 通过 SDK35 javac 编译；未打包、未验证系统服务运行。
- 当前仍缺 VAD 实体依赖、音频/模型驱动组合、后台模型宿主与结果保存、Phone UI、定时来电及音乐后台播放。当前 Phone 仍为预览，Goal 保持 active；不把本批基础接线当作可用电话。

## 取舍确认更正

- 前文“月月随后澄清取舍”的记录不能作为已确认偏好使用：月月已指出理解反了，当前已询问具体方向，尚未收到明确选择。不得按该段裁减体验、降低稳定性或更改明确功能；后台/锁屏、插话、现有小机与声音配置的要求继续有效。

## 通话模型与保存接入

- 新增 `call-replies.js`，供后续原生通话桥持有一个小机的模型会话；复用 IFChatTools.createTurn/saveReply、Worldbook、Notes、SessionMemory 与 IFChatAPI，不另实现模型协议、联系人库或工具权限。暂不开放 Phone 按钮，不调用真实接口。
- 通话轮次按 revision 隔离；插话立即 abort 现有模型/工具请求并冻结已生成正文与已完成播放边界，不等供应商返回才保留正文。正常生成结束不等同于播放完成；原生播放队列完成后再提交最终听到边界。保存失败保留待存对象并阻挡下一轮，提供原对象重试，不静默丢字或重复追加。
- 修改 `chat-context.js`，只在模型输入投影中附加通话听到边界，原聊天正文不裁剪；重复 resolve 不重复附加提示。不宣称未完整播放部分已被听到。
- 新增少量 `call-replies.test.cjs` 定向检查：插话保存、迟到回调、正常播放完成、保存失败重试与上下文投影；全部使用假模型/工具，无真实请求。不运行全量回归。本批模块尚未由原生桥加载，不把模型合同视为已接通的后台通话。

## 通话模型接入结果

- `call-replies.js` 已实现上述模型轮次合同：现有小机 prompt、Worldbook、Notes、SessionMemory 与工具循环继续沿用；原生方通过 start/played/interrupt/finish/close 驱动，生成完成与播放完成分开，迟到文字不会写入已冻结轮次。
- 5 个定向 Node 场景通过，使用真实 contacts-store/chat-tools 保存函数及模拟模型：完整插话正文/边界、供应商忽略 abort 的迟到响应、正常播放确认、写入失败保留与单次重试、模型中途失败/关闭、重复上下文投影。无真实网络或凭据。
- 保存失败时 pending 对象留在当前会话内存，不清空或允许下一轮覆盖；重试沿用固定 message ID，已追加但通知失败时不重复存入。进程死亡后的未保存恢复尚无完成证据，不作耐久保证。
- 本批尚未加载到 Phone 或原生通话桥。后台宿主仍须使唯一模型/联系人存储实例独立于 Activity；现有 ConversationFiles/InlineComponents/WuxiangInterface/MusicTransport/ReplyNotifications 持有 Activity，不能只把 WebView 引用放进 Service 便宣称关闭界面后可用。真实通话、VAD、来电、音乐后台与真机验收继续未完成。

## 通话音频焦点与宿主选择

- 后台宿主有保留唯一现有 WebView 与原生重写两条实际路径；推荐前者复用 IF 现有循环/存储，但需要解绑 Activity 相关桥接。已向月月询问，未收到选择前不改 MainActivity、存储所有权或这些桥接，不把自动 goal 续行当批准。
- 独立新增 `CallAudioFocus.java` 并接入 `CallService`，由通话服务统一请求 voice-communication 音频焦点与通信模式；焦点申请失败不启动麦克风，其他系统音频会话夺走焦点时结束当前通话并如实通知，不自动恢复收音。关闭释放焦点并恢复本次设置的音频模式，不更改系统音量或强制扬声器/蓝牙路由。
- Manifest 追加原生通信模式所需的普通 MODIFY_AUDIO_SETTINGS 权限；这是源码声明，不执行设备配置变更。本批只用现有 SDK35 编译，焦点竞争与实际路由留待真机，不新增平台模拟测试或打包。

## 当前宿主决定与跨平台边界

- 月月先选择了保留唯一 WebView，随后考虑 Java，现明确决定“还是先 webview”，原因是未来也希望在 iOS 使用。当前按保留 WebView/JavaScript 业务、原生承接音频与后台生命周期的方向继续；不进行模型/工具循环的 Java 重写。此前“等待宿主选择”不再是阻碍。
- Android 的唯一模型/存储运行实例由后台宿主持有，界面解绑后仍可继续；iOS 复用界面与可复用业务代码，但麦克风、后台音频、来电和系统生命周期必须采用 iOS 原生适配，不能承诺 Android 保留 WebView 的具体办法可直接迁到 iOS。本轮不扩展为完整 iOS 客户端或安装跨平台框架。
- 开源对照以当前仓库正文为准：Hermes Vox 为 Android/Kotlin；agentring 明确 Android/Kotlin 与 iPhone/Swift 分开实现，iOS 使用 CallKit/PushKit。是否用 WebView、是否用原生声音服务、Agent 在哪里运行属于不同层，不能仅由界面技术推断后台能力。
- CallAudioFocus 与 CallService 的焦点接入已用现有 SDK35 编译通过；未运行设备、未验证音频竞争/路由、未打包。界面与音频跨平台边界仍需后续代码接入证明。

## 唯一后台宿主实施

- 月月明确授权哥哥选择，原则为轻量、稳定、减少重复、能复用则复用；允许界面恢复慢，不能因关界面而断开。采用既有 WebView/JS 业务 + 原生通话服务，不再为语言选型中断实施。
- 新增 `AppRuntime.java` 持有唯一 WebView、MCP/凭据/音乐请求和回复通知。使用 MutableContextWrapper，界面附着时绑定 Activity，销毁时移除父视图、重置应用 Context；活跃通话/回复期间不销毁模型宿主，不重载页面、不新建联系人存储。无界面且无活跃工作时释放。
- 新增 `RuntimeUiBindings.java`：桥对象固定注册，文件选择/Inline/Wuxiang 的 Activity 实现只在界面附着期间存在；原桥转发到当前实现，避免动态替换 JavascriptInterface 要求页面重载。界面分离释放选文件/子窗口/内联原生视图，不触碰模型或历史。
- 调整 `MainActivity.java` 仅负责窗口、权限和宿主附着/分离；调整 `MusicTransport.java`、`ReplyNotifications.java`、`BreakReminder.java`、`ExternalMediaBridge.java`，让可后台运行的请求/读写只持有应用 Context，界面操作通过当前 Activity 获取。音乐既有 dirty 功能完整保留，暂存只含宿主相关差异。
- `inline-layout.js` 增加重新附着时的内联视图重建入口，`WuxiangInterface.java` 在所属界面销毁时关闭原生窗口并同步默认视图；保留主页面与输入，重建子视图不重启对话。`CallService.java` 结束后通知空闲宿主释放。
- 仅现有 SDK35 编译与本次生命周期边界的少量源码核对，不打包、不启动设备。当前尚无真实会话/VAD/Phone 接通，不能据此宣称锁屏/划掉验收通过。
- 补充脱离视图后的回调入口：`McpTransport.java`、`ShareImport.java` 和 MusicTransport 使用主线程 Handler 投递结果，不能依赖已脱离窗口的 View.post；RuntimeUiBindings 同样使用 Handler，并以附着代次丢弃属于旧界面的排队请求。后台宿主后续桥接须持有保存完成前的运行时占用，不能在挂断时销毁尚未保存的文字。
- 按月月最新“不可以断”的原则更正之前焦点处置：系统音频焦点变化传给 Session.audioFocus，由实际会话暂停/恢复音频，不把普通焦点丢失直接当挂断。当前尚无 Session 实现，必须在后续组合实现这项合同，不能空实现后启用通话。
- README 只在原生通话基础段追加唯一宿主与 UI 桥职责导航；暂存保留既有音乐/版本记录差异。

## 唯一宿主源码结果

- 已把 WebView 的创建/加载/销毁从 MainActivity 移到 AppRuntime；通话/回复或待保存占用期间保留同一实例，重新附着不重载页面。保留待保存占用接口，后续通话桥必须在实际保存完成后释放，失败时保留，不能仅按挂断事件释放。
- Activity 析构只拆下窗口与 UI 绑定，不关闭持有中的 MCP、声音模型状态或主页面。UI 桥固定注册，重建选文件、Inline、Wuxiang 的实际实现时不替换桥对象；旧界面排队操作有代次隔离。
- MCP/分享/音乐请求改用主线程 Handler 回调；音乐登录窗口分离，后台网络实例继续复用。既有网易云校验 dirty 保持，精确暂存未混入。
- SDK35 原生源码编译与 inline-layout.js 语法检查通过；首轮编译查出通知 Context 迁移遗漏并已修正。未构建 APK、未启动 Android，实际后台 JS 调度/重新附着/子视图与系统杀进程行为仍需真机。
- 当前尚缺通话原生桥与音频会话组合、VAD 授权/实体库、Phone UI、来电调度和后台音乐服务。宿主拆分是源码进展，不是已可拨打电话的回执。

## 原生模型桥接实施

- 新增 `CallModelBridge.java`，在 AppRuntime 初次加载前固定注册 IFAndroidCallModel。以随机会话 ID、回复 revision 和已知事件隔离原生/JS 回调；请求通过 JSONObject 字符串编码，主线程调用，不经 Intent/文件传凭据。保持 runtime 占用直到 JS 确认 close 保存成功，保存失败保留对象供重试。
- 新增 `call-runtime.js`，将原生 open/start/played/interrupt/finish/close 指令接入 IFCallReplies；保存确认只在实际 Promise 成功后发出，不把发出指令等同于保存完成。仅一个活动小机模型会话，旧会话事件不得串入新通话。
- `index.html` 在既有聊天模块之后加载 call-replies.js 与 call-runtime.js；只暂存这两行新增 script，不混入既有页面变化。AppRuntime 注册并暴露原生桥，仍不启用 Phone 拨号按钮或自动开麦。
- 补 `call-replies.js` 的开始前取消窗口：插话若早于异步 start 建立轮次，不能让该轮之后复活；没有 active 但存在待存对象时 interrupt/finish 继续等待原对象保存。少量 Node 检查覆盖这些竞争与桥接保存失败/旧会话隔离，不发真实 API。
- README 在原职责段追加桥接导航；仅更新本轮段落。原生只编译 SDK35，不安装 VAD、不打包；音频组合与 Phone 仍为后续未完成项。

## 原生模型桥接结果

- CallModelBridge 已在唯一宿主加载页面前注册，call-runtime.js 已列入页面资源；原生 open/文字/生成完成/播放边界/插话保存/关闭确认可以沿一条受会话 ID 与 revision 限定的合同进入原模型循环。Phone 尚无发起原生 call session 的入口，不自动开麦或发模型请求。
- 8 项 Node 场景及 SDK35 全部原生源码编译通过。新增检查覆盖 start 尚未建立轮次就插话、真实 store 完成后才确认 saved/closed、保存失败保持原对象、重试不重复、旧会话指令隔离；未使用网络或凭据。
- 原生保留运行时占用直到 closed 确认；close 保存失败不释放占用，可重发 close 重试同一待存对象。尚需后续 Phone 明确呈现待保存状态与重试操作，以及通话期间同一联系人 Chat/导入/删除的互斥，不得未接这些边界就开放拨号。
- 音频会话组合、VAD 实体、Phone、定时来电与后台音乐仍未完成；上述是桥接与合同检查，不是 Android 设备运行回执。

## 原生完整音频会话组合

- 新增 `CallTranscriptionQueue.java`：一个识别执行器、至多两个待识别片段、逐个使用原生 Voice ASR；不因下一次开口取消上个尚未识别的片段，避免丢掉上一句。不自动重试收费请求，队列满时明确反馈该句未接收，挂断取消当前网络及待执行任务。
- 新增 `CallSession.java` 实现 CallService.Session，组合既有录音、ASR、CallModelBridge、轮次状态、分句与播放队列。音频回调统一入主线程；模型正文与播放完成分别处理，插话取消旧音频和生成，等待旧文字保存确认后才提交下一轮；连续识别片段在用户仍说话/保存未完成时合并等待。
- `CallAudioCapture.java` 增加可逆暂停/恢复与读取代次隔离；焦点丢失停止录音并等待，恢复不复用旧半帧或静音尾部；挂断才释放检测器/录音对象。硬件录音失效时保留会话并反馈，可用检测器工厂重新创建，不能静默假装仍收音。
- `CallService.Session.start` 加入真实 ready 回调，只有模型就绪并成功开始录音后更新为已连接通知；新增组合对象仍由后续 Phone/原生入口创建，不自动开麦。
- 通过 VAD 检测器工厂注入已有接口，不编造检测器，不下载未授权的 AAR。只编译 SDK35；识别队列做取消/满队列的少量本机定向检查，未验证实际设备声学、回声或焦点切换。
- README 仅追加原会话职责导航；当前组合仍未从 Phone 发起，不把组合源码或编译当成实际电话可用。
- 为识别文字保存加 accepted 确认：`call-replies.js`/`call-runtime.js` 发出原联系人库确已接受用户文字的事件，CallModelBridge 转交组合会话；确认前保留识别正文，写入失败恢复为待提交，不能在发起模型指令时就丢掉输入。沿用 `call-replies.test.cjs` 做一项写入失败/确认边界检查。
- 同批修正 `CallSpeechQueue.Work.close` 的顺序，先停止/清空正在播放的音频，再关闭网络，防止网络关闭阻塞延迟插话停声；重跑原队列两项检查即可，不扩大测试范围。

## 音频会话组合源码结果

- CallSession 已组合录音 → 有界顺序识别 → 原小机模型桥 → 分句/播放 → 保存确认。它只负责主线程编排，录音、网络、音频解析和模型协议仍在既有组件；超过 200 行已核对职责，没有为行数再拆重复流水线。
- 捕获支持可逆暂停，读取/分段按暂停代次清空旧帧；模型与录音真实 ready 后才通知已连接。系统焦点丢失暂停音频而不结束会话，硬件错误提示重试，关闭才释放全部音频资源。实际暂停恢复行为未真机验证。
- 用户识别正文直到 accepted 确认前保留；中断前尚未进入 JS 的输入恢复为待提交，写入失败等待显式重试，防止自动重复提交失败输入。关闭后的重试只作用于同一模型 owner，不能误关下一通电话。
- 9 项 Node 场景、2 项新 ASR 队列场景与原 2 项语音队列场景通过；SDK35 所有原生源码编译通过。检查使用真实执行器/假识别与假模型，未开麦、未播放设备声音、未发网络。
- 新 Java 队列检查沿既有 verification 忽略边界留在本机，不强制提交。VAD 下载请求已重新明确列出版本/目录/大小，尚未收到答复，未下载或修改依赖。
- Phone/原生发起入口、VAD 工厂、同联系人 Chat/导入/删除互斥、挂断时仍待识别/待提交的用户输入处理、保存失败的可见重试入口、定时来电与后台音乐仍需接入，未完成真机后台/锁屏/划掉验收。

## VAD 授权与统一位置

- 月月已明确允许下载，并指定统一放 `D:/tools`。先前项目 libs 与旧工具链 Gradle 缓存的 VAD 放置提议撤回；VAD 唯一长期文件为 `D:/tools/android-libraries/webrtc/2.0.9/webrtc-2.0.9.aar`，项目不复制长期副本。已有 Kotlin2.2.0 继续复用既有缓存，不另安装运行库或升级 SDK。
- 安装 `com.github.gkonovalov.android-vad:webrtc:2.0.9` 的固定 AAR，核对下载大小、SHA256、AAR内容及源码 tag `125958b79449a7d428d5d439d2f26fb2ca24e749`；保留上游许可证。源码目标SDK35，Java调用参数沿用16kHz/480样本，分段时长由现有 CallUtteranceBuffer 唯一负责，避免双重延迟。
- 新增 `CallWebRtcVad.java` 适配现有检测器接口；android/app/build.gradle 仅添加外部AAR引用与已有 Kotlin2.2.0，不混入旧打包版本 dirty；共享目录用 Gradle属性或环境配置覆盖，默认D:/tools。只做 SDK35/依赖类编译，不执行APK构建、安装手机或系统配置变更。
- 更新 `D:/tools/INDEX.md` 的依赖位置，android/THIRD_PARTY_NOTICES.md 追加实际上游许可，README 原职责段给统一目录引用。许可随未来APK assets阶段纳入，不能只在开发文档中留一份；本轮可加 assets拷贝规则但不执行打包。

## VAD 安装与接入结果

- VAD 已按明确授权下载到上述 D:/tools 唯一目录，INDEX 已登记。实际 JitPack AAR 为 155926 bytes（较先前只读记录差16 bytes）；远端 SHA1 匹配，SHA256 为 `92901a8a7b786b25f84096cac269c180f768d3f312e9008afde9c382c76aa59c`，已核对 classes.jar、四个 Android ABI 的 JNI 与 AAR metadata。
- CallWebRtcVad 使用固定 16k/480 帧、AGGRESSIVE，库内语音/静音时长都设0，现有缓冲独自控制150ms起音与可配停顿。已使用实际 AAR 类和已有 Kotlin2.2.0 jar 编译全部原生源码，未在Windows运行Android JNI或声学测试。
- Gradle 按 `ifAndroidLibraries` / `IF_ANDROID_LIBRARIES` 定位共享库，默认 D:/tools/android-libraries；`ifKotlinRuntime` 可指定已有运行库，否则从现有 Gradle 缓存取唯一2.2.0 jar。无 Maven元数据/额外运行库下载。离线 dependencies 任务配置通过；该报告不展示 files 依赖，不能作为实际打包内容证明。
- MIT wrapper 与 BSD WebRTC 许可已追加，未来 assets拷贝规则包含 notices；未执行 assets阶段或APK构建。Phone/原生发起入口继续待接，不能仅因检测器已编译便声称电话可用。

## Phone 实际通话入口

- 新增 `NativeCallBridge.java` 与 `call-client.js`，固定在宿主注册；用户明确点 Call 后才解析当前保存小机的 Voice/Mind 配置、请求麦克风、创建 CallSession 并启动 CallService。配置仅在内存，不写日志/Intent/本机文件。初始Starting，真实 ready 才Listening，错误与待保存状态可见，End/Retry/重新附着沿用同一会话。
- MainActivity 增加原生通话麦克风回调，界面销毁取消尚未完成的权限请求，不后台偷偷弹窗或开麦。CallModelBridge/CallSession 补关闭保存确认给 Phone，未成功前保留重试且不允许新通话覆盖。
- `calls.js` 保留现有页面与头像/最小化，用真实状态/正文替换保存联系人的样例文字；浏览器和内置未保存卡片保留明确预览。`calls.css` 仅补 Call/Retry 状态操作。原有音量滑条通过 CallSession/CallSpeechQueue/CallPcmPlayback 调整本通话播放，不修改系统音量。
- `contacts-store.js` 的删除/导入及 `messages.js` 的普通私聊发起，增加当前通话联系人互斥；已有 dirty 只暂存本轮 hunk。IFCallReplies 内的普通聊天忙判断保持单独，不让通话把自己判成忙。
- 挂断时 Native 已识别但尚未提交的用户文字随 close 传给 JS，按已接受 revision 去重，实际保存成功才确认关闭；未完成识别的音频取消，不能把未识别音频说成已有文字。沿用原保存重试对象，失败保留输入。
- Node 仅检查配置快照/状态/关闭文字去重的直接逻辑，SDK35编译所有原生；不调用真实平台、不打包、不装手机。暂不实现本轮之外手机控制；定时来电与音乐后台仍保留原目标。

## Phone 入口源码结果

- NativeCallBridge/call-client 已连接保存联系人、当前 Mind/Voice 配置、显式 Call、权限与 CallSession；Phone 显示实际启动/监听/播放/错误/待保存状态，支持挂断、重试、音量及重新附着。同联系人普通聊天、导入及删除受到互斥。
- 挂断传递已识别待提交输入，以实际已接受 revision 和固定 message ID 去重；保存失败保留对象，确认成功后释放唯一宿主。修正配置失败时显示旧通话正文及权限请求异常遗留 pending 的窗口。
- 13 项 Node 定向检查、calls/messages 语法与 SDK35 全部原生编译通过；使用假模型/配置，无真实网络、开麦或 APK。后台/锁屏/划掉与声学效果待真机；定时来电、后台音乐和手机控制仍未完成，Goal 保持 active。

## 定时来电闭环实施

- 新增 CallInvitation.java，持久化唯一待来电的随机 ID、联系人 ID/名称、时间、原因及来源会话，不保存声音/模型凭据；原生 exact alarm 到点从 Receiver 启动响铃，旧 ID、取消及重复广播不能复活来电。重启/时间变化仅恢复未来约定，已错过的记为 missed，不自动开麦。
- 新增 CallRingerService.java：mediaPlayback 前台服务持有原生循环铃声、有限响铃时长、通知打开/拒接动作；接通仍经可见 MainActivity 与原有麦克风权限流程，来电本身不创建 CallSession、不调用模型。已有通话时记 busy，拒接/超时停止播放并保留可见状态。
- 新增 CallInvitationBridge.java 与 scheduled-calls.js，注册到 AppRuntime；Phone 允许查看约定、设置分钟后回电、取消、接听或拒接，显示系统权限及错误。MainActivity 恢复后同步来电；phone.js 以原导航显示邀请，不自动接听。
- builtin-tools.js 增加 companion_call 的 status/schedule/cancel，绑定当前真实小机及 conversationId，tool-settings/profile-tools 增加独立默认关闭授权；团聊不安排私自来电。Chat 与 Phone 共用一个原生约定，已有约定不静默覆盖。此段不把用户单独开启 Tomato 变成控制/来电触发。
- Manifest 增加精确定时、重启恢复及 mediaPlayback 声明；仅源码声明，实际通知/精确定时授权由用户在可见 Phone 入口主动操作。不安装依赖、不改变电脑/设备配置、不打 APK、不发真实 API。Android 官方合同参考 https://developer.android.com/develop/background-work/services/alarms 与 notifications/time-sensitive。
- 最小检查：原生 SDK35 编译；JS 假桥检查同小机归属、拒绝覆盖、权限不足/取消/接听配置路径。README 仅追加职责导航，提交仅本批内容；实际锁屏响铃仍须真机验收。

- 补充同一约定归属：contacts-store 删除/覆盖导入前检查待来电联系人，避免仍在响铃时失去接听所需配置；用户先从 Phone 取消约定即可操作。scheduled-calls 提供只读 owns 查询并沿用原互斥入口。

- 导航接线时核对“关界面不挂断”：phone.js 的 closeRoom 不再隐式调用通话 End；保留显式挂断按钮。AppRuntime 在待保存占用期间同样保持 WebView 恢复态，不按暂时没有 CallService 就暂停它。

## 定时来电源码结果

- Phone 的约定表单和默认关闭的 companion_call 工具已连接同一原生约定；保留联系人/原因/来源/绝对时间，拒绝静默覆盖和跨小机取消，团聊不能安排私聊来电。安排前复用原 Mind/Voice 配置检查。
- CallInvitation 通过 setAlarmClock 保存精确约定，Receiver 不依赖 WebView 创建响铃服务；CallRingerService 播放系统铃声、提供通知打开/拒接、60秒无人接听截止，响铃不收音。Phone Answer 把随机邀请 ID 带给原 NativeCallBridge，权限返回后重新核实邀请仍可接，才启动现有 CallSession。取消/过期/旧广播不能被当作接听。
- 原生约定变化只通知已有 AppRuntime，不创建第二个宿主；重启/改时只恢复未来约定，错过、忙线、启动失败均保留状态。系统通知与精确定时权限由 Phone 可见按钮交用户操作；未在电脑/手机执行配置变更。
- SDK35 全部 Java 编译、JS 语法与5项假桥 Node 检查通过；覆盖共享约定归属/不覆盖、工具撤权/群聊/时区/Voice缺失、显式接听/过期隔离。未实际触发 Android AlarmManager、ForegroundService、扬声器或锁屏通知，不能据此宣称真机闭环验收。
- closeRoom 已去掉隐式挂断；待保存 runtime 占用也保持 WebView 恢复态。后台音乐、Tomato 节点到小机任务入口、手机控制及真正后台/锁屏/划掉验证仍未完成；Goal 保持 active。

## 音乐原生后台播放实施

- 新增 MusicPlaybackBridge.java 与 MusicPlaybackService.java，沿用 CallService 的内存持有/主线程/前台服务模式；流地址只在内存，不放 Intent、日志、歌单或文件。mediaPlayback 服务拥有 MediaPlayer、媒体通知和系统 MediaSession；正在播放/准备/暂停等待用户操作时持有唯一 AppRuntime，结束通知的 Stop 才释放这项占用，不能因关界面或划掉任务停止。
- 复用现有 JDK/SDK35 和 Android 原生媒体 API，不安装 Media3 或其他依赖；参考官方 MediaPlayer background 与 MediaSession 合同。播放器使用 prepareAsync、播放唤醒、音频焦点和媒体按钮，旧曲目/旧播放器回调以代次隔离；通话/铃声临时夺焦时暂停，焦点恢复后仅恢复之前想播放的音乐，用户暂停取消自动恢复。耳机断开暂停，不擅自开扬声器。
- 新增 music-playback.js，为现有 music-player.js 提供一份原生 audio 适配；旧 Android/浏览器继续原 Audio 路径。music-player 仅改选择后端和加载取消处的直接接线，不重写 provider、歌词、歌单、共听或网易云登录；index 只新增一个脚本。系统下一首/上一首仍交给同一现有队列，结束后的自动切歌也复用它。
- AppRuntime 固定注册 IFAndroidMusicPlayback；服务/桥只引用应用 Context 与已有 WebView，保留占用直到真正 Stop/服务销毁，恢复界面不重建播放器。Manifest 增加服务声明，复用已经存在的 mediaPlayback/WAKE_LOCK 权限。本轮不打 APK、不播放真实平台、不变更设备设置。
- 最小检查：SDK35 原生编译、原生适配假桥检查代次/状态/播放结束/取消，以及现有 music-player 的选歌与暂停定向检查；不为改动默认跑全部音乐 API 场景。README 追加职责，精确提交只含本批 hunk。真实后台播放、锁屏控制、通话焦点及厂商行为仍须真机验收。

## 音乐后台源码结果

- MusicPlaybackService 已接 MediaPlayer/MediaSession/媒体通知，下一首、上一首、自动切歌与失败后刷新继续交给唯一现有 JS 队列。播放地址只通过内存交接；停止通知释放播放器/焦点/runtime 占用，Activity 分离不停止它。
- MusicPlaybackBridge 与 music-playback.js 已注册并列入资源；新版 Android 使用原生后端，旧壳/浏览器保留网页 Audio。music-player 只改后端选择与取消加载时暂停，不混入既有网易云/歌单 dirty。
- 原生状态按曲目 revision 与播放器实例隔离；焦点回调另有代次，用户暂停/失败后迟到 gain 不恢复声音。通话暂时占焦暂停音乐，已有播放意愿才恢复；耳机断开暂停。准备超过45秒报失败，准备/下一首交接的 CPU 唤醒最多60秒，播放本身交给 MediaPlayer 唤醒，暂停/失败/Stop 释放。
- 3项原生适配假桥场景及1项原有网页播放器定向场景通过：选歌隔离、真实事件后才显示播放、循环/结束、停止/错误后重新取流、取消未完成的 provider 查询。SDK35 全部原生编译通过；无真实平台音频、无 APK、未验证 Android 锁屏/划掉/通知/音频焦点。
- MusicPlaybackService 超过200行已检查职责：它统一拥有一个媒体播放生命周期、系统控制与资源释放，未再拆一份队列/来源协议；后端与网页 provider/曲目存储仍各自独立。后台音乐已有源码路径，真机稳定性尚未验收；Tomato 节点联动、手机控制及整体真机验收继续未完成。

## Tomato 完成节点与同一来电入口

- pomodoro.js 为实际计时会话保留随机 timer_id，向已有 tomato_clock status 返回 deadline/title/status；新一轮新 ID、暂停/恢复沿用 ID。复用现有暂停/恢复行为增加工具 pause/resume，不另建计时器或计时存储。
- companion_call 增加 after_timer：只有已授权小机在私聊主动调用，才把当前运行中的计时会话和完成时间绑定到现有唯一 CallInvitation；不因用户打开/启动 Tomato 自动创建来电，不启动任何手机控制。
- scheduled-calls.js 与 CallInvitationBridge/CallInvitation 复用原预约入口，附加 timerId；该计时暂停时预约进入 waiting_timer 并撤掉原闹钟，恢复后沿同一预约 ID 更新截止时间，Reset/Cancel 取消尚未响铃的绑定预约。旧计时 ID 的通知不改新预约；已经响铃的来电仍由明确接听/拒接处理。闭界面后完成仍由同一原生 exact alarm 响铃，不依赖 WebView tick。
- calls.js 对 waiting_timer 保留可见状态/取消，contacts-store 沿 owns 既有互斥；不添加另一个任务系统/调度服务。普通绝对时间预约不被 Tomato 暂停/重置影响。计时变化写入失败须显示原生预约同步失败提示，不假称已调整；小机 after_timer 返回真实原生预约结果。
- 最小检查：新的绑定假桥检查只覆盖显式绑定/普通计时无来电、同 ID 暂停恢复/取消及跨计时隔离；沿用现有计时定向检查，SDK35 编译，不发 API/不打包/不操作手机。README 追加接口职责，精确提交本批源码。

## 月月最新范围校准：不接 Tomato 联动

- 月月明确说“打电话只要人能和小机打电话，或者小机主动打电话就可以”。撤回紧邻上节的 Tomato 完成节点实施范围；该节只追加了计划，尚未改 pomodoro、timer 工具或绑定预约源码，没有需要回退的计时实现。
- 当前语音范围保留用户拨给保存小机、授权小机主动来电、真实接听/拒接/挂断、后台与锁屏继续、可打断且保留生成正文。已有定时来电可沿用，不再新增番茄钟联动、手机控制或另一套任务系统。
- 后台音乐是之前已明确的独立需求，其已有源码保留。当前主体源码仍需设备验证，不以“取消 Tomato 联动”把未验证的后台/锁屏/声学行为视为已完成；未获打包授权前不构建 APK。

## 小机立即主动来电

- 只补最新明确范围的立即来电：companion_call 增加 call 动作，复用既有默认关闭的 calls 授权、联系人、原因/来源、CallInvitation 和 CallRingerService；无需为立即来电申请精确定时权限。预约 schedule 保留原权限，已有预约/通话不能被覆盖，失败如实返回，不假称响铃成功。
- CallInvitation 提取同一预约字段校验供 schedule/call 复用，CallInvitationBridge 增加立即来电方法，scheduled-calls.js 从当前 turn 绑定小机与来源，不允许团聊或撤权后拨号。profile-tools 只更新已有开关的说明。
- builtin-tools / chat-api 在立即来电请求成功后结束该次书面回复，保留已经生成的文字/附件与工具记录，不再追加一轮模型请求；失败不结束正常回复。messages 的既有保存流程不重写。
- scheduled-calls.answer 只等待同一联系人当前 Chat 完成实际保存，确认同一邀请仍未拒接/过期后，才调用既有 CallClient；等待有邀请期限且防重复，不自动取消或丢掉聊天正文。calls.js 只补异步错误、等待状态/按钮，不自动接听。
- 最小检查：假桥立即来电/撤权/无精确定时/失败不结束回复/等待保存与拒接竞态，SDK35 编译；chat-api 仅本批hunk精确暂存，不混入既有长回复 dirty。无真实 API、无 APK、无计时/手机控制改动。

## 再次校准：只补打电话 tool

- 月月再次明确：现在就是一个可以打电话的 tool，之后做自动提醒时，小机看自己的备忘录再主动调用它。当前不做备忘录/自动提醒、不加新的调度或任务流程。
- 紧邻上节拟议的 ChatAPI 提前结束回复、异步等待保存/接听流程全部撤回，尚未改其代码。当前只给现有 companion_call 增加立即 call 动作，直连既有原生邀请/响铃；保留现有接听、权限与并发边界，不重写它们。CallInvitationBridge/CallInvitation 复用相同入口，立即来电不使用定时闹钟权限。
- 对应最小改动限 builtin-tools、scheduled-calls、profile-tools 文案和上述两项原生邀请文件；补一项已有假桥检查和原生编译。既有预约源码保留，不继续扩大入口或工作流。

## 立即来电 tool 结果

- companion_call 的 call 动作已直连现有邀请/响铃服务，使用同一个 calls 授权和当前小机连接；没有指定时间也能请求来电，不申请精确定时权限，仍须用户接听后开麦。原生与预约复用字段校验，不新增服务/任务系统。
- 4项假桥检查和 SDK35 全部原生编译通过；未使用真实 API/音频或打 APK。未改 chat-api、messages、接听流程、计时或备忘录；自动提醒明确留待以后。真机响铃/接听/后台仍未验收。

## 授权打包：Personal 单包

- 月月明确要求“打一个”，随后指定 personal；本次只构建 Personal，不构建 General、不安装到手机。此前“本轮不打包”由本次明确授权覆盖，禁止安装新依赖的边界仍保留。
- android/app/build.gradle、android/build-test.ps1、android/verify-apk.py 更新为0.9.2-test / versionCode64、独立 web-assets-64 与 IF-0.9.2-personal-test.apk，保留旧 APK。保留旧任务已归属/已交付的现有源码，不混入本轮 Git 暂存。
- verify-apk 只补本次必要内容：既有第三方 notices 作为唯一允许的文档资源并和 android 源文件逐字节核对；检查通话/音乐桥、服务、VAD JNI/Kotlin 及页面入口实际入包。复用已有离线 Gradle/JDK/SDK，不安装、升级或调用真实 API。
- 构建后仅校验既有签名、版本/包名、源码/暂存/包内资源一致、新原生类/JNI与许可证；不做全量回归、不宣称真机通过。README 与计划追加交付信息，精确提交本批版本/验证 hunk并推送，HOME DEVLOG一行。

## Personal 单包交付结果

- 既有工具链 --offline 构建 Personal 成功，未下载依赖、未构建 General、未安装手机；旧0.9.1文件保留。产物 `.tmp/android/IF-0.9.2-personal-test.apk`，17,394,513 bytes，SHA256 `62c1c5b3277088976f65dbeae3f012706c66522485bbfc371344d5b999de0bbb`。
- aapt 确认原包名 `com.yueyue.ifphone`、versionName0.9.2-test/code64、target34/compile35；APK v2签名通过，签名证书SHA256 `2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538` 与旧0.9.1 Personal一致。
- verify-apk 核对197个资源与当前源码/暂存/包内逐字节一致，原Personal素材保留；新通话/来电/后台音乐组件、页面脚本、Kotlin运行库、四ABI的libvad_jni.so及完整第三方notices均实际入包。未去除VAD调试符号的Gradle提示不影响成功打包；没有为此安装NDK或更改库。
- 本包包含当前工作区已交付的既有UI/音乐源码状态，原dirty保留，本轮只提交新版本/资源验证及本节结果。构建、签名和资源校验不等于真机验收：接听/声学插话、后台/锁屏/划掉及实际平台声音仍待月月试用；Goal不标完成。

## 试用反馈：声音选项与 Phone 入口

- 月月要求 Voice API 提供可选模型、解释模型用途和音频文件类型；Phone 点保存联系人即发起通话，撤下电话页第二次 Call 和折叠小标题，设置集中在列表右上角，与 Messages 的头部图标布局一致。
- 新增 voice-models.js，统一 Settings/Contacts 的说话与听写模型选择、平台目录读取及手填回退；ElevenLabs 保留当前已用模型默认候选，兼容目录不冒充全部模型都支持声音。使用配置地址的 GET /models，无试音/生成；请求取消及迟到结果隔离，失败保留输入。音频格式默认 MP3 并注用途，仅兼容语音条显示，电话 PCM 由原生合同处理。
- 修改 api-settings.js 接入共用选择器、模型目录与提供方说明；contacts-view.js/contacts.js 共用同一选项并保留每小机覆盖；index.html 仅加载共用组件。必要局部样式放 api-settings.css。
- calls.js/calls.css 保留同一联系人库和原生通话入口；点击保存联系人直接 begin，已有会话只恢复，来电仍须 Answer；移除 Profiles/Arrange a call 折叠块，将声音 Profile、预约及系统授权集中到列表右上角 Settings 平铺页。预约仍复用现有 IFScheduledCalls，不新增调度或自动提醒。必要的 Phone 返回接线限 phone.js。
- 核对进入任务时已存在的 UI/音乐 dirty，保留且不混入本次提交；calls.css 当前 clean，phone.js 当前 clean，index.html/README 仅暂存本次 hunk。不修改原生服务、供应商合成协议、计时/手机控制或消息语音播放路径。
- 最小验证为 JS 语法、现有相关模型/连接检查及同名 Playwright CLI 单窗口隔离交互（模拟目录/通话桥、不读真实 Key、不调用声音）；不新增回归矩阵、不安装依赖、不构建或安装 APK。完成后本计划追加结果，README仅职责变化一段，HOME DEVLOG短记录，精确提交并正常push main。

## 声音选项与 Phone 反馈结果

- Settings/Contacts 已共用 voice-models.js：分开的 Speaking/Transcription 下拉、ElevenLabs 当前默认候选、填完地址和 Key 后读取目录、手填入口、失败保留及异步取消；ElevenLabs 仅列 can_do_text_to_speech 模型，ASR 沿用 Scribe v2/自填。兼容平台目录只提供候选，不宣称目录内所有模型支持声音。依据 ElevenLabs 官方 GET /v1/models 文档 https://elevenlabs.io/docs/api-reference/models/list。
- 兼容语音条格式默认 MP3 并说明文件大小/适用差异；ElevenLabs/私有 tools 服务隐藏不适用的格式选项。原生电话流格式保持程序处理。仅更正私有 /tools 服务的显示名称，不改变 provider 标识或供应商传输。
- Phone 点保存联系人直接调用既有 begin；恢复已有通话不重拨，来电仍显式 Answer。通话页撤下 Call/Arrange a call；列表头右上角进入平铺 Settings，包含声音 Profile、预约和系统权限。结束后回列表，配置错误可重试，未伪装连接成功。
- 6个修改脚本语法与15项既有 Node 检查通过（api-settings/shared-connections/call-client）；390px 同名 CLI 交互验证直接拨号/恢复/结束、设置/预约/取消、显式来电接听、自动目录/用途选项、MP3 默认、自填刷新保留/保存重开、ElevenLabs 类型过滤、目录503保留及 Contacts覆盖/恢复默认，截图已看。首次脚本忘记解除测试页面初始 inert，修正夹具后通过，不记作产品缺陷；初次页面资源 music-providers.js 一次连接拒绝为预览资源加载记录，重载后本轮交互无 pageerror。
- 未调用真实平台/付费声音、未打包/安装/改版本；0.9.2 APK仍为此前版本。源码与模拟交互通过不代表真机声音/后台验收。全局目标继续保留真机验证缺口；本次只精确提交反馈涉及源码，既有其他任务差异不混入。

## 再次授权：反馈版 Personal 单包

- 月月明确要求打包 Personal；只把当前已验证源码打为 0.9.3-test/code65，不构建 General、不安装手机、不安装依赖，保留旧0.9.2包。
- 修改 android/app/build.gradle、android/build-test.ps1、android/verify-apk.py 的版本、独立web-assets-65路径及产物名；verify-apk明确核对新增voice-models入口及Phone直接拨号/设置代码入包。沿用现有离线JDK/Gradle/SDK与签名。
- 前轮15项Node与浏览器反馈交互已有通过证据，本轮只做构建、签名/包名版本、包内源码逐字节和新增入口验证，不重复功能回归、不使用真实声音API。README追加交付信息，本计划记录证据，HOME DEVLOG短记录；精确提交版本/验证与新增记录并正常push main，既有其他任务dirty不混入。

## 反馈版 Personal 交付结果

- 离线构建 Personal 0.9.3-test/code65 成功（50秒），产物 `.tmp/android/IF-0.9.3-personal-test.apk`，17,398,589 bytes；SHA256 `162a2a66b1f49aeb2914c33b9c95e13ebad7212846489c3fdaa8a5e326f9b9d0`。旧0.9.2保留，未构建General、未安装手机或依赖。
- 198项运行资源与当前源码/暂存/包内逐字节一致；新增voice-models脚本被页面引用，Phone设置/直接拨号及第二次Call撤下已实际入包。原通话/VAD/第三方许可与Personal素材均保留。
- aapt2确认原包名com.yueyue.ifphone、code65/0.9.3-test、compile35/target34；APK v2签名通过，证书SHA256 `2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538` 与旧0.9.2一致。首次独立签名取值命令未继承构建进程JAVA_HOME，沿原JDK17重取后两包证书一致；不是APK签名失败。
- 本次包纳入此前已交付且仍在工作区的其他任务源码状态，Git只提交本轮版本/验证与追加记录。实际声音、插话与后台/锁屏仍待月月真机试用，不标全局目标完成。
