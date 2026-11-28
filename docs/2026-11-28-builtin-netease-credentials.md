# Built-in NetEase connection for test audiences

2026-11-28. Scope: Yueyue asked that the test group no longer types a NetEase App ID, private key or App secret in Music settings; the APK should carry her app credentials while every member still authorizes their own NetEase account by QR. Personal and General test packages both include the built-in connection.

## Implementation

- `.local/netease-builtin.json` (gitignored, never committed) holds `appId`, `privateKey` (PKCS#8, single line) and `appSecret`.
- `android/app/build.gradle`: both `stage*WebAssets` tasks declare that file as an input; `doLast` XOR-seals the credential JSON with a per-build random UUID mask (the mask is split into three parts in the generated file) and overwrites the staged `netease-builtin.js`. The repository keeps a credential-free placeholder so browser previews and source checkouts behave as before.
- `music-store.js`: new `builtin()` (lazy decode, cached) and `neteaseAccess()` — saved personal credentials win, otherwise the sealed built-in pair, otherwise empty. Anonymous/user tokens are still written only to the device credential store; the built-in pair is never copied into it.
- `music-netease.js`: `request()`, anonymous authorization, QR poll and token refresh all use `neteaseAccess()`; the "connection changed during the request" guard compares the effective pair. Error redaction covers the effective private key and App secret.
- `music-connections.js`: when the built-in pair is active, the App ID / private key / App secret fields and the Save button carry the `hidden` attribute (code retained, not deleted); Check connection and Authorize account remain, and the copy explains the built-in connection. Audius keeps its own form unchanged.
- `android/verify-apk.py`: treats `netease-builtin.js` like the generated `edition-config.js` (staged-only content), asserts the sealed payload format, and asserts the plaintext private key (and its 40-character head) never appears in the packaged file. `netease-builtin.js` is now a required core asset.

## Verification

- 22 directed Node tests in `music.test.cjs` pass, including 3 new ones: built-in access/signing with an independently verified RSA signature, saved personal credentials taking priority, and the hidden form; 5 feedback UI tests also pass.
- Offline dual build passed; apksigner v2 verified both packages with the existing certificate.
- `verify-apk.py` passed: Personal 0.8.16 (code 48), 180 runtime files, 16,110,425 bytes, SHA256 `9bbe1b90b7eb3f52e0d99d57b47b5851e27beef26596c8dee3a1df668599aa17`; General 171 files, 9,376,153 bytes, SHA256 `5ec3aa8e0c968ae3f6b162bc428abef397e4e6141715cbe52e7155711661bc16`. No plaintext private key in either APK.
- No live NetEase request was made in this round (house rule); real anonymous authorization, quota behavior and phone installation remain for Yueyue's test group.

## Deliberate limits

- The seal raises the cost of casual unpacking; it is not protection against a determined reverse engineer (the decode routine ships in the same APK).
- All testers share one App ID, hence one quota (Yueyue observed ~5,000). Rotating the RSA key pair on the NetEase console and rebuilding invalidates anything extracted from an old package.
- A server-side signing proxy remains the only way to both hide the key and control abuse; deferred, not built in this round.
