目的与需求：分别处理月月反馈的三件事：音乐凭证保存后明确可见已保存状态；排查网易 Check connection 返回1402并修复有证据的请求问题；核验并完善今日Memo第6项已保存API connection的名字／URL／model展示、点击展开编辑／删除及点外收起。本轮源码与预览，不打包。

## Scope

- Music forms show persisted per-field credential presence without putting saved private keys, secrets or tokens into markup. Keep blank-to-retain semantics, App ID and credentials; refresh status after save/reopen/reload. Distinguish saved settings from a successful check. No real-account calls or automatic deletion.
- Inspect official NetEase protocol/error documentation and signing/auth flow. Correct only verified request defects. Preserve the code and bounded secret-redacted diagnostics with the failed operation instead of guessing credentials/permissions/quota. Never claim live 1402 resolution from fixtures. No invented device settings, proxy, login, dependency, native/network configuration or package changes.
- Reuse API list/inline editor; clearly show saved name, URL and default model (voice defaults for voice-only accounts). Preserve keys, per-companion choices, linked-delete protection, outside-click collapse and unsaved-edit cancellation. No new account store or data migration/deletion.
- Files: music-connections.js, music-netease.js, music.css, api-settings.js, api-settings.css, focused tests, README and this evidence; HOME DEVLOG and existing Memo outcome for verified results only. A small protocol helper is allowed only if needed for cohesive responsibilities. No unrelated UI, worldbook, keyboard or listening-tool changes.

## Verification and handoff

- Focused Node tests and synthetic regressions for saved status/retention, failed persistence, request format, operation-specific safe errors and API list behavior.
- Existing single Playwright CLI RPphone-IF window: list/tab-list before use; isolated fixture tab, synthetic credentials and intercepted music requests only. Verify 390/320, save/reopen/reload, optional secret, failed check retains saved state, API list/edit/save/collapse/delete and long URLs/models. Inspect screenshots; preserve original tab/data.
- Review exact diff, preserve untracked docs/chatdiscribtion.txt and unrelated HOME changes. Exact local IF main commit after verification; IF has no remote. No APK, phone installation or real provider authorization.

## Starting evidence

- Read current IF-11-25needs Memo (1645059d05) through the existing Mac Memo implementation: exposed MCP schema forwards an unsupported arguments parameter. Item6 asks for name/URL/model and inline edit/delete/outside-click collapse. Earlier outcome claims implementation; independently verify it here.
- IF starts with only unrelated untracked docs/chatdiscribtion.txt; HOME has unrelated modifications. App ID remains visible on phone but secret inputs clear by design. NetEase1402 currently uses a generic IF-written explanation without the service message or failed operation.

## Protocol findings

- Read the official public developer portal and its Document micro-app, then its read-only document catalog endpoint: https://developer.music.163.com/api/openplatform/developer/api/doc/category . No account, key or authenticated provider call was used. Cached public responses are temporary evidence, not production dependencies.
- Official public error-code document 920866a9a2c2439da4d85ee5c4d23700 defines 1402 as an invalid sign parameter. It is not a quota or interface-permission error. Java signing/verification document af60cf06b7e944189116d08f6ccd6a29 sorts the received parameter map, removes sign and verifies SHA256WithRSA.
- IF excluded an empty accessToken from canonical signing but still serialized accessToken= in anonymous/refresh POST bodies. The documented Java verifier includes that transmitted parameter, so the signed text and received text differ. New independent regression failed before the fix (signature verification false) and passed after omitting the empty parameter from the request. Nonempty anonymous/user tokens, legacy device metadata and one-time form encoding remain unchanged.
- Native MusicTransport writes the supplied UTF-8 body unchanged; no native change is needed for this client request correction. This proves a reproducible IF defect, not the exact complete state of Yueyue's live account. Official IOT parameter documentation also requires device metadata; its previous withdrawal remains respected, and device-less server acceptance is still not claimed.

## Outcome and verification

- Music now shows saved/missing state separately for API key, private key and optional App secret. State refreshes only after successful persistence and is rebuilt from stored credentials on reopen/reload. Saved values never enter music markup; blank inputs keep the stored values. Failed persistence retains both the previous credential and the typed replacement.
- API connections now explicitly labels/counts saved records, labels URL and Model / Speech model, and preserves the existing inline editor/collapse/delete protections. This verifies and clarifies the prior item6 implementation rather than introducing a second connection store.
- NetEase omits empty accessToken from the request, matching the signed parameter set. Error1402 shows signature rejection plus failed operation and bounded original service details; literal, URL/form-encoded and JSON-escaped credentials/signatures are redacted. No quota or permission explanation is guessed.
- `node --test --test-reporter=dot music.test.cjs api-settings.test.cjs shared-connections.test.cjs`: 27 passed. The new official-verifier regression first failed on old production behavior, then passed after the request fix. Covers existing renewal/account races and playlist behavior, saved presence with browser/native credential adapters, no secret markup, original diagnostics and redaction.
- `.tmp/verify-connection-save.js` in an isolated `if-connection-save.test` tab: 32 checks passed, no page exceptions, three intercepted music requests. Verified 390/320, actual synthetic RSA request against every transmitted parameter, save/reopen/reload/blank retention, failed save rollback/input preservation, failed check status retention, API name/URL/model/count, inline save/key retention, outside/row collapse, linked-delete protection, unlinked deletion and long URL/model wrapping. No real credentials, contacts or provider calls.
- Inspected `.tmp/connection-music-390.png`, `connection-music-320.png`, `connection-list-390.png`, `connection-list-320.png`. The fixture tab is closed after verification; original 4181 tab/data remain unchanged. `git diff --check` passes. HOME navigation/architecture/file responsibilities did not change, so no maps are modified.
- No APK/version/installation/native/dependency/network configuration changes. Real NetEase account/device acceptance remains for phone testing in a later explicitly requested package. Earlier 0.7.20 APK does not contain this correction. Unrelated docs/chatdiscribtion.txt and HOME edits remain untouched.
