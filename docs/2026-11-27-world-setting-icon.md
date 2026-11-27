为無相内部的世界设定入口试画细线绕共同中点旋转的 SVG 图标，并交付独立视觉预览。

## Scope

- 本轮仅制作世界设定模块图标，不涉及無相 App 自身图标或世界书功能。
- 复用 assets/icons，新增原创 world-setting.svg；透明背景、单色细线。
- 在 .tmp 提供独立预览，查看大图与 24/32/48px、明暗底色效果。
- 使用现有 Playwright CLI，固定 RPphone-IF 会话；不安装、不打包。
- 仅精确提交本轮素材与计划；现有 docs/chatdiscribtion.txt 保留。

## Verification

SVG 已在现有 Playwright CLI 的 RPphone-IF 单窗口渲染，并检查 .tmp/world-setting-preview.png：18 道椭圆形成留空圆环，24/32/48px 明暗底均显示正常；24px 呈密集纹样。仅 favicon.ico 缺失 404，无图标加载错误。

预览地址 http://127.0.0.1:4181/.tmp/world-setting-preview.html；页面和截图位于 .tmp，SVG 与来源说明保留在 assets/icons。待月月审美反馈，未接入正式页面。
