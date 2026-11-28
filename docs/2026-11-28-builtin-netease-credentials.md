# Built-in NetEase connection for test audiences

2026-11-28. Scope: Yueyue asked that the test group no longer types a NetEase App ID, private key or App secret in Music settings; the APK should carry her app credentials while every member still authorizes their own NetEase account by QR. Personal and General test packages both include the built-in connection.

## Implementation

- `.local/netease-builtin.json` (gitignored, never committed) holds `appId`, `privateKey` (PKCS#8, single line) and `appSecret`.
- `android/app/build.gradle`: both `stage*WebAssets` tasks declare that file as an input; `doLast` XOR-seals the credential JSON with a per-build random UUID mask (the mask is split into three parts in the generated file) and overwrites the staged `netease-builtin.js`. The repository keeps a credential-free placeholder so browser previews and source checkouts behave as before.
- `music-store.js`: new `builtin()` (lazy decode, cached) and `neteaseAccess()` — saved personal credentials win, otherwise the sealed built-in pair, otherwise empty. Anonymous/user tokens are still written only to the device credential store; the built-in pair is never copied into it.
- `music-netease.js`: `request()`, anonymous authorization, QR poll and token refresh all use `neteaseAccess()`; the "connection changed during the request" guard compares the effective pair. Error redaction covers the effective private key and App secret.
- `music-connections.js`: the NetEase App ID / private key / App secret fields and the Save button carry the `hidden` attribute in every build and browser preview (code retained, not deleted); only Authorize account and Check connection remain visible, in that order. Audius keeps its own form unchanged.
- `music.css`: the `hidden` attribute alone did not hide the fields because `.music-page label { display:grid }` overrode it (author display beats the UA `[hidden]` rule). A scoped `.music-page label[hidden],.music-page button[hidden] { display:none!important }` rule now enforces it; verified with computed styles in a real browser (`display=none` for all three fields and Save).
- `index.html`: loads `netease-builtin.js` before `music-store.js`; without that script the sealed pair is never decoded and the earlier package showed the old form — reported by Yueyue from the 0.8.16 build and fixed, with a regression test and a packaging assertion (`'netease-builtin.js' in html`).
- `android/verify-apk.py`: treats `netease-builtin.js` like the generated `edition-config.js` (staged-only content), asserts the sealed payload format, and asserts the plaintext private key (and its 40-character head) never appears in the packaged file. `netease-builtin.js` is now a required core asset.

## Verification

- 24 directed Node tests in `music.test.cjs` pass, including 5 new ones: built-in access/signing with an independently verified RSA signature, saved personal credentials taking priority, the hidden form with and without a built-in pair, and the `index.html` script reference; 5 feedback UI tests also pass.
- Offline dual build passed; apksigner v2 verified both packages with the existing certificate.
- `verify-apk.py` passed: Personal 0.8.18 (code 50), 180 runtime files, 16,110,445 bytes, SHA256 `94d7dfef8ed9913dfe37a1a75df21fb03ec0a7612683d4433c0be32f2d54393d`; General 171 files, 9,376,165 bytes, SHA256 `dd584f920bd11d6f2f2b88e3e209f9e1db7b504187c5b922708b6f00afcff8d6`. No plaintext private key in either APK; direct APK inspection confirms the page loads the sealed file, the `[hidden]` CSS rule and field markup are packaged, and Authorize precedes Check.
- Version note: the first fixed 0.8.16 rebuild kept the same version code, so an installed old 0.8.16 could not be distinguished from the repaired build. The repaired delivery is 0.8.17 / code 49; check the installed version before judging the form.
- No live NetEase request was made in this round (house rule); real anonymous authorization, quota behavior and phone installation remain for Yueyue's test group.

## Deliberate limits

- The seal raises the cost of casual unpacking; it is not protection against a determined reverse engineer (the decode routine ships in the same APK).
- All testers share one App ID, hence one quota (Yueyue observed ~5,000). Rotating the RSA key pair on the NetEase console and rebuilding invalidates anything extracted from an old package.
- A server-side signing proxy remains the only way to both hide the key and control abuse; deferred, not built in this round.

## November 29 source correction

The 0.8.18 payload is present and decodes correctly in both APKs, but Check/Authorize still called the old hidden-form save validation before reaching the service. This blocked new users with empty personal fields. The source now sends NetEase Check/Authorize/Poll through the effective connection without saving the hidden form. Button-event and real-page mock checks pass; existing APKs remain unchanged. See [current correction and evidence](2026-11-29-netease-connection-actions.md).
