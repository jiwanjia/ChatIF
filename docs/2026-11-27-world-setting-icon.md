为無相内部试画图标并交付独立预览：保留已认可的旋线圆环给人设区，新增从中心向外发散的直线图标给世界设定区。

## Scope

- 本轮仅制作世界设定模块图标，不涉及無相 App 自身图标或世界书功能。
- 复用 assets/icons，新增原创 world-setting.svg；透明背景、单色细线。
- 在 .tmp 提供独立预览，查看大图与 24/32/48px、明暗底色效果。
- 使用现有 Playwright CLI，固定 RPphone-IF 会话；不安装、不打包。
- 仅精确提交本轮素材与计划；现有 docs/chatdiscribtion.txt 保留。

## Verification

## Authorized revision

月月认可原旋线圆环并指定给人设区；世界设定区改为类似放射花形的直线，从共同中心向外发散。新增 assets/icons/world-setting-rays.svg，不改原圆环几何；更新来源说明与 .tmp 独立预览，检查小尺寸和明暗底色。仅图标素材，不接功能或打包。

修订验证：复用 RPphone-IF 浏览器窗口，.tmp/world-setting-rays-preview.html 并排展示两个图标；已查看 860×660 截图 .tmp/world-setting-rays-preview.png，24/32/48px 明暗底均可见。直线版24道射线共用中心，原圆环几何保持。预览仍待月月反馈。

SVG 已在现有 Playwright CLI 的 RPphone-IF 单窗口渲染，并检查 .tmp/world-setting-preview.png：18 道椭圆形成留空圆环，24/32/48px 明暗底均显示正常；24px 呈密集纹样。仅 favicon.ico 缺失 404，无图标加载错误。

预览地址 http://127.0.0.1:4181/.tmp/world-setting-preview.html；页面和截图位于 .tmp，SVG 与来源说明保留在 assets/icons。待月月审美反馈，未接入正式页面。
