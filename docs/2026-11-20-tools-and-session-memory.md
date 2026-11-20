目的：交付 IF 可测试 APK，统一内置工具与可配置远程记忆 MCP，增加可设置的上下文压缩和当前聊天原文检索，拦截工具 XML 泄露；手机控制和电话留待后续。

## Authorized scope

- Reuse existing model adapters, bounded tool loop, timer, stickers, shared files, voice API and conversation storage. No DSH, dependency installation, HOME backend changes or deployment.
- Tools app with App Store icon: shared tool inventory, MCP server management and explicit catalog grants. Per-companion built-in switches, MCP bindings, context settings and usage belong in Contacts/Profile, as clarified by Yueyue. Phone control/calls shown as planned only.
- Timer status/start/cancel uses existing single timer; reject replacing an active timer. Sticker list/read/send/add-from-current-chat-image/edit/remove (archive; retain historic images). Chat files remain scoped and read-only; sticker addition goes through the sticker tool. Voice tool produces an audio attachment using the companion's configured voice service; explicit switch explains paid calls. No autoplay.
- Remote MCP first version: HTTPS Streamable HTTP JSON/SSE POST, initialize/initialized, paginated tools/list, tools/call, session headers, bounded requests/results, session-only Bearer token. No stdio, legacy SSE endpoint, OAuth browser login or server push/sampling. Unsupported auth gives clear feedback. Server binds one saved companion; groups excluded in this version. No bundled home endpoints, credentials or private data. Native narrow HTTP transport avoids WebView CORS; browser requires CORS.
- Native transport accepts HTTPS only, no credentials/query/fragment, validates origin and rejects redirects. No general native shell/files/network API.
- Local context default automatic threshold 250,000 estimated tokens; configurable 4,000–1,000,000 or off, recommendation at 200,000. Summary + recent tail + original full searchable history, iterative bounded summary requests, no overwrite on failure/cancel. Summary is derived data, tied to exact original prefix. Settings explain model window and estimated usage; no embeddings or paid calls during verification.
- Search/read only current conversation, stable or positional message refs and pagination. Group member context and summary keyed by group and member. Export retains originals; summaries may be regenerated.
- Native tool protocol only; execute advertised authorized names with validated arguments; visible XML protocol errors blocked before reply save; no XML execution. Bounded calls and cancellation propagated. Tool trace shows names/outcomes without arguments, tool results or credentials.

## Files and verification

- Touch chat-api.js, chat-tools.js, group-chat.js, messages.js/messages-view.js, pomodoro.js, index.html/phone.js, app-layout.js/icon-theme.js (new icon and preserved four-slot dock), Android asset/build list and narrow MCP transport; add focused modules for settings/UI, MCP transport, context memory and builtin execution as responsibility requires.
- Keep pre-existing untracked docs/chatdiscribtion.txt unchanged; no unrelated source changes.
- Meaningful Node fixtures: native provider tool loops/XML rejection, permission revocation, timer/sticker/file scope/voice, MCP JSON/SSE/errors/cancellation/session/pagination, summary loss/failure/cancellation and search after compaction/group isolation.
- Playwright CLI session RPphone-IF only: isolated fixtures, Tools UI 390/320, grants/server config/disabled features, real chat fixture with tool and persisted voice; no real service or paid API calls. Inspect screenshots.
- Build 0.6-test using existing offline Android toolchain, preserve signer/package and 0.5 APK; verify asset bytes/signature. Update README, this plan evidence, HOME short DEVLOG and existing IF Memo outcome; exact local Git commit (repository has no remote).

## Progress

- Implemented: one registry for five builtin tools and remote MCP, Profile-owned permissions/bindings/context policy, Tools inventory/catalog grants, bounded native MCP transport, original-preserving summaries/search, XML/DSML rejection and durable voice attachments. Four-slot dock migration preserves saved dock assignments; Tools added to both theme previews.
- Yueyue clarified future phone control means preventing switching to OTHER Android apps, while remaining inside IF; no such restriction is implemented in this version.

## Verification evidence

- `node --test mcp-client.test.cjs tools-memory.test.cjs android/export.test.cjs .tmp/voice-message.test.cjs`: 26 passed. MCP negotiation/headers/pagination, JSON/SSE split UTF-8/open streams, revoked grants/bindings, malformed/oversized/auth failures, native bridge roundtrip/cancel; three provider native loops and XML/DSML before-execution rejection; timer, scoped files/stickers, opt-in voice, retained originals, successful/failed/cancelled summaries, prefix invalidation, group keys, 200k warning, timeout propagation and cancelled reply commit.
- Playwright CLI `RPphone-IF` isolated HTTPS fixture: added/tested/granted MCP through UI, bound Profile, enabled voice and set low test threshold; actual chat summarized 11 earlier messages, recovered original hit, started timer, called remote memory once and generated an audio attachment. 5 simulated Chat API requests including summary/XML case; blocked XML absent from history; tool result absent from chat. Reload retained summary/settings/audio reference and cleared all three credential stores. 0 page errors.
- Group fixture: two members, 2 model requests, one reply plus one silence, private history and remote MCP absent from group requests. Actual IndexedDB catalog fixture: add/edit/read/send/archive, retained image, cross-chat file refusal and audio-reference JSON export validated.
- Viewed `.tmp/tools-390.png`, `.tmp/tools-320.png`, `.tmp/profile-tools-390.png`, `.tmp/profile-tools-320.png`, `.tmp/tools-chat-390.png`, `.tmp/tools-home-390.png`, `.tmp/tools-home-320.png`, `.tmp/tools-top-320.png`; 9 home apps, four dock slots, no clipped buttons or Tools/Profile horizontal overflow. Early animation screenshots were replaced with settled-state captures. Grant-count refresh and duplicate paid playback control corrected.
- Existing untracked `docs/chatdiscribtion.txt` is an earlier general IF requirements note; read-only checked and left unchanged. No HOME code/config or formal memory writes, no dependencies, no real paid/model/voice calls, no real MCP connection.
- Final offline APK build succeeded. `android/verify-apk.py` verified all 111 runtime assets against staged files AND current sources; size 15,557,594 bytes; SHA256 `7d56f1d30238c43cacec85c23cdf2b440aaa23e142d10c9adeb8570bd7e1b818`. 0.5 and 0.6 certificates match: SHA256 `2339a67e8fed85b52c99468278e80c54c408c86f5aa982c197aa7986431f7538`. Final native compile passed, package retained, no new Android permissions. `git diff --check` passed. Final group fixture repeated after timeout propagation change: two calls, one reply and one silence, no private or remote scope leak. Owned browser session closed; unrelated HOME browser kept.
- README records responsibilities and limits; HOME navigation/component maps require no change because all new sources belong to the existing independent IF project. Existing IF Memo outcome and HOME ignored short DEVLOG are updated for delivery; exact local commit contains only this task. No remote is configured for the IF repository, so no push is possible.

## Remaining test limits

- Android bridge compiled and its JS side exercised with a native-response fixture; real-device HTTPS/cancellation is not yet exercised. Actual server authentication, compatible tool schemas/model behavior and summarization quality need Yueyue's configured providers.
- First version intentionally implements HTTPS Streamable HTTP with session-only Bearer tokens, not stdio/legacy SSE/OAuth login or server-initiated execution. It does not claim a live connection to the household Continuum.
- Automatic compression uses estimated tokens and depends on the user's model window; original storage retains existing localStorage limits. Disabling auto-compaction keeps using an existing valid summary. File binaries are device-local and are not included in conversation JSON.
