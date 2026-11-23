试用并复用家里已有的 Liquid Glass 折射效果；所有聊天和声音 API 在 Settings 配置一次，小机引用共享连接、独立选模型和音色，支持兼容声音接口及中转平台，保持 Usage 按小机隔离；按月月随后授权打包测试 APK。

## Scope

- Read HOME frontend/chat-liquid-glass.js and index.html's lgProfile/lgDispMap/lgFilterHtml. Adapt the existing bounded SVG displacement recipe for IF liquid bubbles and shared navigation/rows; keep readable text, global blur/opacity, transparent Contacts and lightweight fallback. Do not change HOME production files or install dependencies.
- Extend existing Settings/API connection storage, not a second account store. One URL/key can serve chat and compatible speech/transcription. Keep ElevenLabs and DeepSeek formats; compatible gateways use /audio/speech and /audio/transcriptions with explicit model IDs. No promise of arbitrary proprietary API compatibility.
- Contacts choose shared Chat and Voice connections and per-companion models/voice. Resolve current account configuration/key when sending; Settings edits apply to all linked contacts without copying secrets into profiles. Reuse one connection for two companions or both chat and voice.
- Preserve existing data/credentials and migrate legacy per-contact configurations into Settings with matching URL/key/protocol only; no cross-account merge by host/model alone. Keep old credential entries as recovery data. Refuse removal of a referenced connection. Migration failure must preserve usable old settings.
- Existing request usage stays keyed by contact ID. Test shared-account edits, distinct-account isolation, deletion protection, old data, voice request contracts and independent counters without real API calls.
- Use existing CLI RPphone-IF window, isolated localhost tab, 390/320 screenshots and actual mock chat/voice calls. No APK/version/install/deploy. Update README, this evidence and HOME DEVLOG; exact local main commit, preserve unrelated docs/chatdiscribtion.txt. IF has no remote.

## Findings

- HOME uses canvas-generated edge displacement maps, SVG feDisplacementMap and a 12-filter visible-element budget. Its mobile path is explicitly lightweight; desktop support alone cannot establish Android WebView performance.
- Current IF glass is CSS blur/highlights. The global bubble blur overrides the liquid/frosted base blur, so the new optical effect must compose with the global value rather than replace it.
- Current Settings chat presets are copies; contacts-store does not persist apiPreset. Voice has only ElevenLabs/DeepSeek adapters. contact-usage.js keys totals by profile ID; chat-api.js records each request against that ID, including summaries/tool rounds. Voice does not report into these token counters.
- OpenRouter official speech documentation: https://openrouter.ai/docs/guides/overview/multimodal/tts ; compatible POST /audio/speech returns audio bytes, with model/voice parameters. No actual provider request authorized or needed for this implementation.

## Result and evidence

## Added packaging authorization

- 月月随后要求打包以在手机查看效果。按上次双版本交付，构建 0.7.16-test / versionCode 26 Personal 和 General；此授权覆盖本节打包，前文“不打包”是源码预览阶段的历史边界。
- 仅更新现有版本号与交付文件名，复用 android/build-test.ps1 -Audience both、既有离线工具链和原签名。核对两包的运行资源、版本/包名、General私人素材排除、原证书以及本机下载入口；不安装到手机、不装依赖、不删旧包。精确本地提交打包改动，保留无关 txt。

### Source-preview verification

- Added shared runtime references and a bounded optical-glass adapter. Extended the existing connection store/UI and the existing voice adapters; no duplicate account database or new dependency. Contacts now expose connection selectors and per-companion model/voice choices, retaining hidden legacy fields for compatible draft recovery. HOME production code was read only.
- Legacy import includes unnamed automatic presets, merges only matching credentials/URL/format, retains original credential entries and preserves profile IDs/counters. Linked accounts cannot be removed or have a used capability disabled. A request snapshots its URL/key before awaiting image preparation, preventing credential/host mismatches during concurrent account edits.
- Compatible speech supports model/input/voice/output-format JSON and multipart model/file transcription. MP3/WAV/Opus/FLAC/AAC are selectable for providers supporting those formats. Existing ElevenLabs and DeepSeek protocol tests remain intact. Unconfigured transcription models fail explicitly; no paid request was made.
- 45 targeted Node tests passed across shared-connections, api-settings, contact-usage, ui-personalization, user-feedback and tools-memory. Five new shared-account tests cover request/credential resolution, independent counters, speech formats and overrides, legacy merge/account isolation, existing voice formats, and concurrent account edits.
- Existing CLI RPphone-IF, isolated if-shared-api-check.localhost:4181: 14 main checks plus four follow-up checks passed. Created one account through Settings, selected it for two contacts through their forms, sent mocked chat and speech, verified per-contact models/voices/Usage and persistence; unlinked one contact, confirmed it stayed disabled after migration, saved a voice-only account without a chat model and selected WAV. Original user origin/data were untouched.
- Actual refraction row screenshots differ with/without the SVG optical filter (mean RGB-channel difference 0.715). Verified ten-filter bound, opacity-zero removal and transparent Contacts. Inspected 390 Messages/API voice settings and 320 Liquid preview screenshots in ignored .tmp/shared-* and .tmp/glass-*. No page errors in the main run.
- Initial acceptance helper used unavailable Buffer, corrected to a plain fixture response body. A follow-up initially used an already-loaded older page without the new format field, then passed after reload. Neither failure involved user data or real providers.
- Syntax/diff checks passed. No APK/version change, dependency install, system configuration change or real-provider request. Android/WebView appearance/performance, account permissions/CORS and proprietary gateway formats remain outside this desktop mock verification. IF has no remote; unrelated docs/chatdiscribtion.txt remains untouched.

## Authorized APK delivery

- Built 0.7.16-test / versionCode 26 Personal and General using the existing offline script/toolchain. Output: .tmp/android/IF-0.7.16-personal-test.apk (16,010,620 bytes) and IF-0.7.16-general-test.apk (9,709,023 bytes).
- Both original package IDs are unchanged, and v2 signing verifies with the same certificate as 0.7.15 (SHA256 2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538). No device installation or dependency download.
- 148 Personal / 140 General staged runtime assets match APK bytes and current sources, including connection-bindings.js, liquid-glass.js and shared forest. General excludes the private portrait/rose/PlayTogether cutouts; no tests, docs or local runtime data are bundled.
- Existing local 4181 server returns HTTP 200 and exact Content-Length for both .tmp/android/IF-0.7.16-*-test.apk download URLs. This is a download on the Windows computer, not a public/phone-hosted endpoint. Installation, WebView rendering/performance and real voice/chat providers await Yueyue's device trial.
