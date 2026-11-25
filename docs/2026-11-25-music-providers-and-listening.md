目的与需求：为 IF 实现 Audius 与网易云官方音乐连接、统一在线播放器、封面与歌词、本地自建歌单；按月月追加要求先撤下 Device settings 手填必填与选择小机／自动共听注入，之后再做所有小机可调用的听歌工具；用户自行用真实 API 验证，本轮源码预览，不打包 APK。

## Current authorized amendment · 2026-11-25

### Live NetEase device correction · 2026-11-25

Yueyue's real request returned `2510` with `缺少device参数`, so this correction supersedes only the device-omission parts of the amendment below.

- Keep Device settings hidden. IF automatically builds and persists the signed top-level `device` JSON for every NetEase request; the user still enters only App ID and PKCS#8 private key, with optional App secret.
- Match the official client structure: `deviceType`, `os`, `appVer`, `channel`, `model`, `brand`, `osVer` and a stable random `deviceId`. Android supplies truthful app/build/device values through the existing music bridge; browser preview uses explicit web/source-preview values. Do not read a hardware identifier, request new permissions, invent a public `clientIp`, or restore the obsolete `netStatus` field.
- Preserve valid legacy device fields for the same App ID and fill missing fields from current automatic metadata. Switching App ID still invalidates old tokens. Sign the exact transmitted `device` value with all other top-level parameters.
- Touch only the existing NetEase music adapter, connection save path, Android music bridge, focused tests, README and this evidence. No dependency, APK/version, signing, network, provider-account or installation change. Verify exact form fields, stable device ID, signature coverage, legacy completion and Java compilation; live provider acceptance remains Yueyue's phone test.

Later browser-error diagnosis and host-specific messaging are scoped in `2026-11-25-light-feedback-fixes.md`; no proxy, APK or live authenticated test is authorized by that work.

### Public device contract correction · 2026-11-26

The live 0.8.1 APK returned `400 · 公共参数校验失败，请检查os/channel/brand等是否符合约定`, proving that self-described device values are rejected. Official sources checked:

- 《IOT端公共参数》: `channel`, `os`, `brand` and `deviceType` are assigned by NetEase; `appVer` must be dot-separated numeric segments; `clientIp` and `netStatus` are listed as required.
- 《新版IOT端公共参数》request example (docId `6d76f387e72e43818fd716c93eb521b8`): `{"deviceType":"openapi","os":"openapi","appVer":"0.1","netStatus":"4g","channel":"iotapitest","model":"kys","deviceId":"357","brand":"iotapitest","osVer":"8.1.0","clientIp":"192.168.0.1"}`.
- Client-type API `/api/growth/external/stateless/openplatform/app/client/type/get` returns the app categories (`MOBILE`, `ANDRCAR`, …).

Adopted the documented example values verbatim for the assigned fields (`deviceType`/`os` = `openapi`, `channel`/`brand` = `iotapitest`, `netStatus` = `4g`, `osVer` = `8.1.0`), kept the real installation `appVer` as three numeric segments (e.g. `0.8.2`), kept the real device model and the stable installation `deviceId`. No public `clientIp` is invented. Device metadata saved by older builds no longer overrides the contract values; only `deviceId` (and an already-saved `clientIp`) survive.

- `node --test music.test.cjs`: 19 passed with the documented-device assertions.
- The Music page main control now uses hand-drawn SVG icons (play/pause/stop) with dynamic accessibility labels; no text toggling.
- Authorized Personal package **0.8.2-test / code 34**: 16,056,510 bytes, SHA256 `81c85922dc5a90041b05df76ccf80221d10a0cfbcc7f9bd82297509d613f150f`, `verify-apk.py personal` passed all 159 runtime assets, apksigner v2 verified, same certificate as 0.7.22; local artifact only.
- Not verified: whether the provider now accepts the request on Yueyue's phone; real account authorization; browser visual check of the icon change (syntax and directed tests only).

### Verified device contract · 2026-11-26

After Yueyue approved probe requests, the NetEase device JSON was tested directly against the live guest-authorization endpoint using the account's own AppID and private key (credentials stayed in the process environment; never written to disk, files or logs).

- Errors narrowed the contract: generic `400 公共参数校验失败，请检查os/channel/brand等` (wrong os/channel/brand), `2511 缺少clientIp` (device accepted, clientIp missing), `400 not supported brand type or client` (brand value unsupported).
- Successful **code 200** guest authorization was obtained with: `deviceType:"openapi"`, `os:"ncmcli"`, `channel:"ncmcli"`, `brand:"ncmcli"`, `clientIp:"192.168.0.1"`, `appVer` as numeric segments, `netStatus:"4g"`, `osVer:"8.1.0"`, the real model and a stable installation `deviceId`.
- The account's app is type `CLI` / platform `ncmcli`; the control centre exposes no assignable device values, and the official personal-access FAQ states that personal applications are expected to use ncm-cli.
- Probe usage stayed within the app quota (16 → about 40 of 5000). No tokens, keys or AppSecret were logged.
- Packaged as Personal **0.8.3-test / code 35** with the verified contract; 19 directed tests pass; `verify-apk.py` passed all 159 runtime assets; APK 16,056,502 bytes, SHA256 `740bf433391c14d33978eb1e72dae78822172e432190adf7243ca9e4d784e040`, apksigner v2-verified, same certificate.
- Remaining: phone installation, the full account-authorization flow on the phone, and a visual check of the new SVG control on device.

### Guest versus authorized scope · 2026-11-26

A live flow probe with the same verified device contract showed the guest token's real scope: `anonymous` returns `200`, the authorization QR endpoint returns `200` with a QR link, but `search` and `profile` return `301 用户未授权当前接口`. This matches the personal-access FAQ ("CLI 必须登录才能使用"). `check()` now skips the profile lookup when only a guest token exists and reports `Connected · Guest access`; the profile is queried only after the user authorizes, and search/playback require that authorized token.

Packaged as Personal **0.8.4-test / code 36**: 16,056,530 bytes, SHA256 `1004e48163f248636a387e32c6e0001b092e47ca36efa8abe6b4d5267726493e`, `verify-apk.py` passed all 159 runtime assets, apksigner v2 verified, same certificate.

### Music text colour · 2026-11-26

Yueyue reported that Music page text was invisible against the shared-glass background. The Music panel now receives the Settings font colour (`--if-theme-ink-rgb` / `--if-theme-muted-rgb`), the same rule already used by Messages; packaged as Personal **0.8.5-test / code 37** (16,056,526 bytes, SHA256 `b60ebdd6f5876c971eff2026aa096c9ee745ba745cb0f096a2292ed2007db161`, all 159 runtime assets verified).

### Playback interface authorization · 2026-11-26

`song/playurl/get/v2` returns `300 应用未授权当前接口` for this personal CLI app even when `appSecret` is added to the signed parameters. The official playback and full-trial documents state that playback/trial must be configured by NetEase ("需联系云音乐同事进行配置"). A guest probe showed that `song/detail/get/v2` with `withUrl:true` **is** authorized for the app (guest returns `301 用户未授权`, i.e. only the user token is missing), and the official trial guide documents this call returning a complete `playUrl`. `stream()` now reads `playUrl` from the song-detail endpoint; songs without rights or trial configuration still return no URL and surface an explicit message. Packaged as Personal **0.8.6-test / code 38** (16,056,598 bytes, SHA256 `9423cd4b098a48e4ee8aac922f2e0ae89f725231e78815896b21b334e0726c21`, 159 runtime assets verified).

### Native allowlist for song detail · 2026-11-26

The Android native transport's fixed endpoint allowlist did not include the new `song/detail/get/v2` path, so playback surfaced the fixed "Music transport failed" message before any request left the device. The path is now allowlisted with the same constraints (POST only, `openapi.music.163.com`, no query); packaged as Personal **0.8.7-test / code 39** (16,056,630 bytes, SHA256 `c8645274b83f7f91af4d9ce759d1db7583e9c98e2c52f2dce06ab62e311db6af`, 159 runtime assets verified, Android sources compiled offline).

### Playlist editing and home lyric preview · 2026-11-26

`rename()` and `destroy()` were added to the local playlist store, with an inline rename field and a two-tap delete confirmation on the Music page. The home quote carousel no longer includes the TLZY line and shows only one line when no song is playing; while music plays it keeps the existing two-line lyric preview from `recent().at(-2)/at(-1)`. Packaged as Personal **0.8.8-test / code 40**; 20 directed tests pass; 16,056,854 bytes, SHA256 `399098a83b81755d78051d8693c3ee5058decfd5eb3ae0990e8b4902a4291f30`, 159 runtime assets verified.

### Music text halo · 2026-11-26

Yueyue reported that Music text was still hard to read on the glass backdrop. `appearance.js` now computes the chosen ink's luminance and sets `--if-theme-ink-shadow-rgb` to white for dark ink or a near-black green for light ink; `music.css` applies a two-layer text-shadow inside the Music panel. The search source now defaults to NetEase Cloud Music. Packaged as Personal **0.8.9-test / code 41** (16,057,086 bytes, SHA256 `eb1701958e82f5f81496fce2a54fb1aa31ff283dfeea454c5e3df369d90a40ef`).

### Playlist toolbar icons · 2026-11-26

The playlist rename/delete/export/import controls are now one four-column row of hand-drawn SVG icons (pencil, bin, download, upload). Rename reveals an inline field pre-filled with the current name with Save/Cancel; delete keeps the two-tap confirmation; import uses a visually hidden file input inside its tile. Packaged as Personal **0.8.10-test / code 42** (16,057,718 bytes, SHA256 `9aa4c6db4ff21a4a7f1b21703bb7b217a1b62cd02f3e87b421291af129c57242`, 159 runtime assets verified).

### Import icon centring · 2026-11-26

The Import tile sits inside a `label`, which inherits the page's grid label rule; its icon appeared top-left. The tile now sets explicit flex centring and the SVG also receives `margin:auto`, so the icon centres whether flex or grid wins. Packaged as Personal **0.8.11-test / code 43** (16,057,738 bytes, SHA256 `bb9c63d6b16e71e169f347d1609ec029dc60d8fbb7ffee54471f60193de2ffc8`, 159 runtime assets verified).

### Playlist memory, auto-skip and companion music tools · 2026-11-26

The Music page persists the selected playlist (`if.music.view.v1`) and restores it on mount. When a stream request or the audio element fails, the player advances to the next `playable` song in the queue instead of stopping. A new built-in `music` tool (default on) gives every companion `search` / `play` / `current` / `lyrics`, with the latest search kept as the play pool. Packaged as Personal **0.8.12-test / code 44** (16,058,946 bytes, SHA256 `7b1d8cd0a1fef70471425f6f1f3973a031e2bace47aaf4653c015ba3567d2b80`, 159 runtime assets verified); 20 directed tests pass.

### Companion playback and media gesture policy · 2026-11-26

The `music` tool could select a song but the companion reported it could not play: WebView's default media gesture policy rejects `audio.play()` without a user gesture. The app now sets `setMediaPlaybackRequiresUserGesture(false)`, and the tool awaits `select()` and returns `playing` vs `selected` plus the player message, so the companion knows the real outcome. Packaged as Personal **0.8.13-test / code 45** (16,059,018 bytes, SHA256 `fe14eb8743f17b618ce25d86a8fa13f69558ca4982e3367183929956cfa5b59a`, 159 runtime assets verified).

### Playback mode selector · 2026-11-26

A Playback mode panel (same collapsible card as Music connections) offers List loop, Repeat one and Shuffle as a radio list, no pop-ups. The mode persists in `if.music.mode.v1`; list loop wraps at the queue end, repeat one restarts the current song, shuffle chooses another. Packaged as Personal **0.8.14-test / code 46** (16,059,746 bytes, SHA256 `c6f2a00337db10feae8b89011723680e3f516a3bd05b63132569380ac1783bac`, 159 runtime assets verified).

### Verification and package · 2026-11-26

Automatic device delivery is complete. `MusicTransport.device()` reports the installed version plus Android build model/brand/OS release; the web adapter uses explicit web/source-preview metadata when the bridge is absent, throws, or returns no usable fields (empty objects fall back rather than failing the save). Every request signs the exact transmitted `device` value, and the installation `deviceId` is generated once and persisted.

- `node --test music.test.cjs`: 19 passed, including native metadata, empty-bridge fallback, stable installation ID, exact transmitted-parameter signature coverage and legacy-field preservation.
- Android Java compiled offline with the existing Android35/JDK17 toolchain (BUILD SUCCESSFUL in 39s); no dependency, network or permission change.
- Yueyue explicitly authorized a new package (0.8.1) on 2026-11-26, superseding this correction's earlier no-APK limit; behavior scope is unchanged. Personal **0.8.1-test / code 33**: 16,055,966 bytes, SHA256 `4ccc5144e03db3598a5703f61dc51b45984fc18432e91e1e3d95f0e813e2786e`, `verify-apk.py personal` passed all 159 runtime assets byte-for-byte, apksigner v2 verified, same certificate as 0.7.22. Local artifact only; no General build.
- Not verified: phone installation, a real NetEase account request accepting the automatic device (Yueyue's phone test), browser CORS. No live account or provider call was made; all checks used synthetic keys and intercepted responses.

This amendment supersedes the earlier mandatory device form and opt-in co-listening implementation below; earlier outcomes remain historical evidence, not current behavior.

- Remove Device settings and its required local validation from the NetEase form. Save App ID/private key without supplying device JSON. Do not invent platform-assigned channel/type/OS/brand. New connections omit the device parameter completely (never stringify undefined); previously saved device metadata remains usable for the same App ID, without being exposed or overwritten by the form. Switching App ID does not reuse the old device metadata. Server errors remain explicit; accepting a device-less request is not confirmed by a mocked test.
- Remove the companion/group selector, its change handlers and the private/group prompt injection. Old sharing preferences may remain inert in local metadata; no migration or deletion of user playlists/credentials. Keep audio playback, lyric parsing and player snapshots intact.
- The future listening tool should be available to every companion without selecting recipients. Do not implement or expose that new tool in this amendment: Yueyue said to do it later. No HOME/Continuum tool changes.
- Touch only music connection/provider/player/store/view code, direct private/group injection sites, focused music tests and README/evidence. No APK/version/dependency/native transport changes. Verify save/check without device JSON, request omission and legacy preservation, absent selector, unchanged playback and no automatic private/group listening context, using existing isolated CLI fixtures at 390/320. Update HOME DEVLOG and the existing Memo outcome, then exact local commit on IF main (no remote).

### Amendment verification and outcome

Implemented the amendment: no Device settings field or required JSON validation, no companion/group selector and no automatic private/group listening injection. App ID/private key can be saved alone; requests omit absent device data before signing. Same-app legacy device metadata and blank saved credentials are preserved; switching App ID drops the unrelated device configuration and invalidates old tokens. The future universally available listening tool remains deferred, not exposed.

- `node --test music.test.cjs api-settings.test.cjs shared-connections.test.cjs`: 24 passed. Added device-less signed requests and explicit provider rejection coverage; retained independent RSA verification, existing-device requests, token races and audio/playlist checks.
- Reused `.tmp/verify-music-ui.js` and `.tmp/verify-music-chat.js` in the single `RPphone-IF` CLI window with an isolated fixture tab: 34 UI assertions (including repeated per-request signature/omission checks) and seven chat/export/lyric assertions passed. Actual silent-WAV playback, CD rotation/cover, 390/320, save/check without JSON, legacy preservation, App ID change and four intercepted private/group model requests verified. Even old enabled sharing preferences cannot trigger automatic injection. No page exceptions; the intentional missing-lyrics 404 remains a network console entry.
- Inspected updated `.tmp/music-390.png` and `music-320.png`. Initial navigation to the fixture host before route setup returned ERR_CONNECTION_CLOSED; route-backed fixture loading then succeeded. Fixture tab closed; original real-origin preview reloaded without editing its contacts or credentials. No live provider call, APK, dependency, native or version change.
- README current behavior updated. HOME navigation/file maps do not change: no new module, HOME responsibility or entry point. The prior initial-preview evidence below is retained as history and is superseded by this amendment where behavior differs.

## Scope

- Music app and existing home music area share one audio player. Search, cover, play/pause/seek/next/previous, queue, synced/plain lyrics and local named playlists. Store provider IDs and metadata, never audio downloads or expiring stream URLs. Preserve the favorite-words fallback when no song is selected.
- Yueyue explicitly confirms the home CD uses the current song cover, rotates during actual playback and pauses its rotation on pause; missing covers use a default disc. Navigating between apps keeps the same player running.
- Use one internal track shape and two thin adapters. Audius uses its official REST API and user API key; only accessible streams. LRCLIB provides optional lyrics fallback, with missing/plain/synced states explicit. NetEase uses official OpenAPI App ID/private key and user authorization; confirm signing, endpoints and payloads from public primary documentation before implementing. Do not substitute unofficial cookie APIs or guess contracts.
- Keys/tokens stay in existing credential storage, outside playlist metadata, exports and model prompts. HTTPS fixed official hosts; no backend installation/deployment or dependency changes. Browser/native transport adaptations only if required for this music workflow.
- Local playlist creation, adding/removing songs and export/import of metadata; optional provider playlist read/import if official contract can be verified. No remote writes or claimed bidirectional sync.
- Co-listening is explicitly enabled by the user for a conversation, including groups. Snapshot current song/playback position and up to five elapsed lyric lines for a reply; no music credentials, stream URL or unrelated playlist sent to the model. Fixed prompts remain before this changing context.
- Files: new music store/provider/player/view/CSS and focused tests; touch index.html, phone.js, quote-player.js, icon-theme.js, credential-store.js, messages.js/group-chat.js only for integration. Native transport/signing isolated to music if needed. README, icon sources, this evidence, HOME DEVLOG and existing Memo progress updated as appropriate.
- Native MusicTransport allows only the documented music JSON endpoints; MainActivity wires it into the existing bundled UI. ConversationFiles reuses its current system JSON saver for a separately validated music-playlist export. Compile the Java source without building an APK; existing Android permissions and package versions stay as they are.
- Browser verification uses existing Playwright CLI skill and RPphone-IF session, list before open, one window and isolated fixture origin; 390/320 layouts and real mocked audio/lyrics flows. No actual keys, user data, paid calls, installed APK or new dependencies. Existing docs/chatdiscribtion.txt remains untouched. IF local main has no remote; exact local commit.

## Starting evidence

- IF main 75339b2; only untracked docs/chatdiscribtion.txt, already documented by previous plans as unrelated.
- Home quote-player.js is a quote carousel with no audio. App dispatch lives in phone.js; existing credential-store.js supports Android encrypted storage and browser localStorage fallback.
- Audius official OpenAPI exposes artwork and stream routes, no lyrics property found. Official SDK docs describe API keys safe for client use and backend-only bearer tokens; do not require backend tokens for public listening.
- NetEase official NetEase/skills and @music163/ncm-cli 0.1.7 document App ID/privateKey and QR authorization. Developer portal public documentation inspection underway; no CLI installed or executed.

## Verification and outcome

Implemented the source preview and retained the favorite-words fallback. One Audio instance survives IF navigation; the home CD receives the song cover, rotates on actual playback and pauses on pause. Search, queue controls, seeking, synced/plain/instrumental/missing lyric states, local mixed-provider playlists and metadata-only JSON import/export are connected. Lyrics auto-follow within their own scroll area; lyric failures leave audio usable.

Credentials use the existing independent store. NetEase signs raw ASCII-sorted parameters with PKCS#8 RSA-SHA256, submits a form-encoded POST, supports guest tokens and official account authorization links, and optionally renews tokens using App secret. Account/device changes invalidate old tokens; late old-account responses cannot repopulate a changed connection. Device channel/type/OS/brand remain user-supplied platform settings. No unofficial API, Cookie login or installed CLI.

Co-listening is opt-in per private chat/group, with one playback snapshot per request/round appended after fixed personality text. Intercepted model requests verified that both group members receive the same authorized context, unselected private chats receive none, and credentials/audio URLs are excluded. Plain lyrics are not time-aligned.

Validation:

- `node --test music.test.cjs api-settings.test.cjs shared-connections.test.cjs`: 23 passed, including independent RSA verification, one-time encoding, renewal/account-edit race, playlist/quota isolation, lyric timing, restricted tracks, cancellation and stale-song responses.
- All Android Java sources compiled with existing Android35/JDK17; ten native URL allowlist cases passed in a JVM check. No APK/version change. Real bridge behavior, authorization return and OS background playback require phone testing.
- Single `RPphone-IF` CLI window, isolated `if-music-preview.test`: `.tmp/verify-music-ui.js` passed 22 assertions covering two providers, actual silent-WAV playback/pause/seek, CD rotation, 390/320, playlist/reload/sharing. `.tmp/verify-music-chat.js` passed seven more for intercepted private/group generations, JSON download/file import and missing lyrics. No page exceptions; intentional lyrics 404 is a browser network console entry.
- Inspected `.tmp/music-390.png`, `music-320.png`, `music-home-390.png`. Initial fixture attempts encountered unavailable Buffer/URL globals, stale routes and a WAV response without byte-range support; fixture corrections resolved them. Existing 4181 service is healthy, no restart.
- Fixture tab closed. Actual source preview is open on Music at `http://127.0.0.1:4181/` in the same window. Mock routes and Audio instrumentation were scoped to the closed fixture page, not this actual preview. Existing real-origin contacts/data were not edited.

Real APIs and phone remain for Yueyue's tests. Audius lyrics depend on LRCLIB coverage; official NetEase credentials, device settings and rights must be valid. Browser CORS may require the native transport in the next APK. Provider playlist sync is deferred; IF-11-25needs items 2–8 are untouched.

## Primary protocol references

- Audius: https://api.audius.co/v1/swagger.yaml ; https://docs.audius.co/sdk/
- LRCLIB: https://lrclib.net/docs
- NetEase official entry: https://developer.music.163.com/st/developer/ ; https://github.com/NetEase/skills
- RSA signing: https://developer.music.163.com/st/developer/document?docId=62d2c09579c241fa966de6fbd739d574
- Device parameters: https://developer.music.163.com/st/developer/document?docId=0f7801d7d6d24180b8fc9058d1ffe593
- Anonymous login: https://developer.music.163.com/st/developer/document?docId=1a5fb2c7b30b44609fa81129a8e1908d
- Authorization link/status: https://developer.music.163.com/st/developer/document?docId=2bb12a93e71a4be0842243b930c2f33c ; https://developer.music.163.com/st/developer/document?docId=4d0301c68c5d45d8811d7787ee37d2f6
- Token renewal: https://developer.music.163.com/st/developer/document?docId=2066d57bbed2445baeb18429e44b8689
- Search: https://developer.music.163.com/st/developer/document?docId=b175e0d52550427cbb7cd4735a9de765
- Lyrics: https://developer.music.163.com/st/developer/document?docId=803202bd65bc469587d05b507dcd31e7
- Playback: https://developer.music.163.com/st/developer/document?docId=3d2c9f695ff24f4ea37611614b7f7856
