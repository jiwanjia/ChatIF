目的与需求：恢复未选歌时首页英文轮播的浅色上一句，将首页歌词区略上移、收小歌词与上方App的距离；月月澄清“边框”指这处空隙，不打包。

- 当前真实歌曲保留上一句/当前句两行，390/320与844/740/660/600八组未裁切。未选歌的showNext旧实现清空previous，Git记录表明原为单行预览；月月本次确认希望恢复浅色上一句。
- quote-player.js仅将上一句改为保留当前句后再轮播，首次无上一句时不编造内容。home-layout.css只将歌词文字区上移6px；不改歌曲、静态波形、播放、CD或卡片。
- 同一RPphone-IF CLI窗口隔离origin验证实际轮播第二句开始的浅色前句/当前句、暂停与恢复、歌曲两行及窄/矮屏，视觉检查截图。月月已确认只收小歌词与上方App的距离，6px上移即对应此需求。
- 无依赖、APK、系统或数据操作。结果追加本计划/README与HOME DEVLOG；IF main精确提交并push。

## Result

- Favorite words now carries the current phrase into the soft previous line before advancing. The first phrase naturally has no predecessor; from the second phrase onward both lines are shown. The existing 0.38 opacity and pause/resume behavior remain. Actual song projection is unchanged.
- Lyrics/quotes are translated upward by 6px to reduce the gap below the apps. The phone frame, controls and source data have no related change.
- Twelve CLI checks passed in the same RPphone-IF window at an isolated origin: actual timed quote advancement, faded previous text/opacity, pause/resume, two-line fit and 6px shift at 390/320 × 844/660. Screenshot .tmp/home-quotes-two-lines-390.png visually inspected; .tmp/quote-spacing-result.txt records checks. Earlier eight-size read-only song inspection confirmed both real lyric slots were still present.
- No Node tests added for this one-line presentation correction. No APK, dependency, runtime service or navigation change; README and HOME DEVLOG record the scoped correction.
