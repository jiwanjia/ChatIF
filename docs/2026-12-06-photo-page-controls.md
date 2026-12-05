按月月截图把 Photo 页左右翻页按钮外圆缩小并略微下移，修正箭头居中。

Scope: only album.css .album-controls button, 34px circle to 28px, down 3px, zero padding/grid centering with 20px glyph and unit line-height. Keep page count, navigation, book layout and all behavior. Scoped diff check only; no browser/test/build for this small reversible style change. Exact commit/push main, local short DEVLOG; no file responsibilities or task-state changes.

Follow-up explicitly requested: move the same circle down 2px more, changing translateY from 3px to 5px. No other change; scoped diff check only.
