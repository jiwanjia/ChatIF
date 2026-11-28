# Built-in NetEase connection for test audiences

2026-11-28. Scope: Yueyue asked that the test group no longer types a NetEase App ID, private key or App secret in Music settings; the APK should carry her app credentials while every member still authorizes their own NetEase account by QR. Personal and General test packages both include the built-in connection.

## Implementation

- `.local/netease-builtin.json` (gitignored, never committed) holds `appId`, `privateKey` (PKCS#8, single line) and `appSecret`.
- `android/app/build.gradle`: both `stage*WebAssets` tasks declare that file as an input; `doLast` XOR-seals the credential JSON with a per-build random UUID mask (the mask is split into three parts in the generated file) and overwrites the staged `netease-builtin.js`. The repository keeps a credential-free placeholder so browser previews and source checkouts behave as before.
- `music-store.js`: new `builtin()` (lazy decode, cached) and `neteaseAccess()` — saved personal credentials win, otherwise the sealed built-in pair, otherwise empty. Anonymous/user tokens are still written only to the device credential store; the built-in pair is never copied into it.
- `music-netease.js`: `request()`, anonymous authorization, QR poll and token refresh all use `neteaseAccess()`; the "connection changed during the request" guard compares the effective pair. Error redaction covers the effective private key and App secret.
- `music-connections.js`: the NetEase App ID / private key / App secret fields and the Save button carry the `hidden` attribute in every build and browser preview (code retained, not deleted); only Check connection and Authorize account remain visible. Audius keeps its own form unchanged.
- `index.html`: loads `netease-builtin.js` before `music-store.js`; without that script the sealed pair is never decoded and the earlier package showed the old form — reported by Yueyue from the 0.8.16 build and fixed, with a regression test and a packaging assertion (`'netease-builtin.js' in html`).
- `android/verify-apk.py`: treats `netease-builtin.js` like the generated `edition-config.js` (staged-only content), asserts the sealed payload format, and asserts the plaintext private key (and its 40-character head) never appears in the packaged file. `netease-builtin.js` is now a required core asset.

## Verification

- 24 directed Node tests in `music.test.cjs` pass, including 5 new ones: built-in access/signing with an independently verified RSA signature, saved personal credentials taking priority, the hidden form with and without a built-in pair, and the `index.html` script reference; 5 feedback UI tests also pass.
- Offline dual build passed; apksigner v2 verified both packages with the existing certificate.
- `verify-apk.py` passed: Personal 0.8.16 (code 48), 180 runtime files, 16,113,546 bytes, SHA256 `7c94bb63d186d5efb57d4760ef3daad24ef9d02bfd880396c25abf826a9101b9`; General 171 files, 9,379,274 bytes, SHA256 `6ba12e0edf75b0fee77b58fb72071bc4ce07473f21c685d0fd4a930041b790bd`. No plaintext private key in either APK.
- No live NetEase request was made in this round (house rule); real anonymous authorization, quota behavior and phone installation remain for Yueyue's test group.

## Deliberate limits

- The seal raises the cost of casual unpacking; it is not protection against a determined reverse engineer (the decode routine ships in the same APK).
- All testers share one App ID, hence one quota (Yueyue observed ~5,000). Rotating the RSA key pair on the NetEase console and rebuilding invalidates anything extracted from an old package.
- A server-side signing proxy remains the only way to both hide the key and control abuse; deferred, not built in this round.
