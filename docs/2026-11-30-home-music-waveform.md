目的与需求：将IF首页Music横向进度条改成整首歌的真实静态细竖线波形，播放时逐渐染亮；月月在实时跳动与静态之间授权哥哥选择，选择安静的整曲波形，不打包。

## Scope

- 仅首页Music条。CD大小、歌词、按钮、Music页seek、播放顺序和音源连接保持。无歌的Favorite words继续原来的进度展示。
- 从当前音源后台读取音频，用浏览器已有OfflineAudioContext解码，按整曲等时间段计算双声道幅度并绘成48根细竖线。解码不接扬声器/麦克风、不改变播放器输出，播放不等待波形。
- music-waveform.js只负责读取/解码/有界临时波形状态；music-player.js提供当前有效音源与取消信号；quote-player.js投影波形/播放进度；index.html/home-layout.css只改首页条。现有Node测试增补幅度、静音、竞态与回退验证，README/本计划/HOME DEVLOG同步结果。
- 只留当前歌曲48个幅度值，不保存音频或流地址、不新建代理、不新增依赖/权限/原生接口。读取受CORS约束；超时、超过32MiB/15分钟、格式或权限不支持时回退普通播放进度，不伪造波形、不影响音乐播放。
- 同一RPphone-IF CLI窗口，隔离origin/已知合成WAV验证整曲强弱、静音、进度染亮、暂停静态、切歌竞态、失败回退、390/320和无歌文字模式；不使用真实账号或模型。Git精确提交/push原main，不打包。

## Verification and delivery

- Source uses 48 equal-duration RMS bins across all decoded channels; opposite-phase stereo remains visible rather than canceling. A 22050Hz offline decoder limits transient PCM memory. No AudioContext output graph, microphone use, animation loop, dependency or native transport was added. Music continues using the original one Audio instance.
- 31 targeted Node tests passed (26 existing music and five waveform cases): true quiet/loud/silent order, stereo energy, immutable compact state/no URL exposure, old decode rejection, source cancellation, denied CORS/unsupported decoder and byte/duration limits.
- Same RPphone-IF CLI window, isolated if-waveform-preview.localhost origin: 17 checks passed using generated 12-second opposite-phase stereo WAVs with known quiet, loud and silent intervals. Real OfflineAudioContext decoding produced 48 bars, correct relative sizes, half-track highlight and a stable paused shape; 390/320 stayed within the Home strip. Words fallback, one media element, next-song replacement, stale fetch/decode races and denied-fetch fallback while actual media playback continued were checked with zero page exceptions. Audio output was muted by the test harness.
- `.tmp/verify-home-waveform.js`, `.tmp/waveform-node.txt`, `.tmp/waveform-browser.txt` and `.tmp/music-waveform-*.png` hold local evidence; generated WAVs are temporary test inputs. Screenshots were visually inspected. CORS denial was simulated only on the analysis request; no real account or provider request was made.
- Decoding requires an additional CORS-permitted audio read and may transfer the song again; limits and failure fall back to progress, never invented/random bars. Actual NetEase/Audius CDN access and Android OfflineAudioContext behavior remain unverified until provider/device use. No APK/version change.
- Primary API contract: https://webaudio.github.io/web-audio-api/#OfflineAudioContext and https://fetch.spec.whatwg.org/#http-cors-protocol . HOME maps/Continuum architecture have no new navigation facts; README names the new module responsibility.
