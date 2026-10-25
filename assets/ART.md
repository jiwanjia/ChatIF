# 薄荷小屋第二版素材

`mint-study-v2.png` 使用内置 imagegen 生成，原图直接复制进本目录，没有用 CSS／SVG／Canvas 代替图片。厨房候选未采用；最终按月月最新要求使用简约薄荷绿书房。旧 kitchen.svg 和 door.svg 保留，只有 door.svg 继续作为已认可的独立移门层。

## 最终生成提示词（原文）

Create a minimalist illustrated small study room background for a mobile webpage, portrait 9:19. STRONG COLOR REQUIREMENT: cabinetry is pale desaturated MINT GREEN with clear cool blue-green tint, approximately #b7d8cc / #a8cdbc. NOT olive, NOT sage, NOT khaki, NOT yellow-green. Pure soft white walls, subtle white ceramic tile texture on the side walls. Refined softly painted photorealistic materials, uncluttered simple interior, plenty of negative space. Straight-on symmetrical view: one rectangular window in upper center, the window's single uninterrupted pane is a plain neutral pale gray placeholder with NO sky and NO mullions, for a real sky photograph to be placed into it afterward. Thin white window frame. A wall-length built-in mint-green cabinet below the window with only a few plain doors, dark chocolate wood accents restrained. A glossy BLACK crystalline stone writing desk surface extends across the foreground lower third, dark near-black with restrained tiny mineral grain and soft reflections, no giant glare or white stripe. One closed cream book and one small white cup at edge of desk only. No kitchen equipment, no sink, no faucet, no stove, no plants, no shelves of clutter, no people, no phone, no UI, no writing, no watermark. Overall simple quiet modern study, mint and white dominant, light neutral ambient illumination without yellow cast. Clean exact front-on window rectangle around x25%-75%, y20%-45%. Full scene reaches edges, no exterior door, no borders.

## 实拍天空来源

天空以本地 JPG 的 img 嵌入窗玻璃内，非实时天气，按浏览器本地小时换图。源文件只下载，无 AI 生成／重绘；浏览器 object-fit:cover 裁切显示。

| 文件 | 来源 |
| --- | --- |
| sky-dawn.jpg | Heather Morse，[Pastel sky](https://unsplash.com/photos/a-pink-and-blue-sky-with-a-few-clouds-Oh-HEJmxkXM)，[原图 CDN](https://images.unsplash.com/photo-1564115484-a4aaa88d5449) |
| sky-day.jpg | [Unsplash summer clouds 检索来源](https://unsplash.com/es/s/fotos/nubes-de-verano)，[原图 CDN](https://images.unsplash.com/photo-1531147646552-1eec68116469) |
| sky-dusk.jpg | Meina Yin，[Sunset clouds](https://unsplash.com/photos/p5pVG3GWT_U)，[原图 CDN](https://images.unsplash.com/photo-1635280922118-941457b13fe0) |
| sky-night.jpg | Arav Shah，[Night sky](https://unsplash.com/photos/a-black-night-sky-with-stars-and-a-full-moon-w00PYaJhY8w)，[原图 CDN](https://images.unsplash.com/photo-1718565958126-1e1b790a66bf) |

下载参数 `?auto=format&fm=jpg&w=1000&q=85`。使用范围为当前 UI 原型，商品发布另沿计划确认。照片来源按 Unsplash 页面登记，夜空所用照片实际画面以星点为主，不额外绘制月亮。


## IF 第三版背景素材（2026-10-09）

当前渲染：`mint-room-v3.png`，940×1672，内置 imagegen 生成；旧图原位保留。
背景只保留开放木地面、白墙、后墙薄荷绿柜子、黑色台面和方形九格美式窗。梦幻与浪漫质感由绘画中的柔和粉蓝日光与细腻材质提供，不增加前景家具。
沿用上表四张实拍天空。照片通过九个窗格裁切显示，保留 PNG 中原有窗框；图片按原比例覆盖画幅，避免窄屏把方窗拉成长窗。CSS 只定位、裁切与入场虚化，不绘制房间。

完整提示词：

```text
Use case: stylized-concept. Asset type: finished portrait mobile room backdrop 9:19.
A minimal softly dreamy romantic interior, beautiful refined painted architectural illustration, delicate pastel gouache with luminous soft diffusion. Front-facing symmetrical room with WHITE walls and a low row of COOL MINT GREEN cabinets attached to the far back wall, clean thin BLACK countertop directly atop cabinets. Mint is pale blue-green, distinctly mint, NOT sage or olive or yellow-green. Above them a perfectly SQUARE American colonial white grid window with nine panes (3 by 3); outer frame width EXACTLY equals outer frame height. Square window centered, occupying x20–80 percent and y14–42 percent of portrait canvas. Thick elegant white square frame and thin white mullions. Empty pale lavender-blue glass panes for later photographic sky compositing. Subtle powder pink and cool blue daylight on white walls, dreamy soft shadows, tiny delicate glow on window edges, restrained romantic mood, not sharp photoreal estate listing and not cartoon. Lower 40% ONLY empty pale warm wood floor with quiet soft sunlight, unobstructed entry all the way to cabinets. Only one surface: black countertop on back cabinets. Absolutely NO freestanding desk, table, chair, island, rug, sofa, decoration, plants, books or cups. Counter is empty. Pastel mint cabinets, white wall, black cabinet top, square white grid window, open floor. No text, no UI, no door, no logo, no stars or fantasy objects. Romantic quality comes from light, soft painterly texture, subtle airy pink-blue undertones. Clear geometry and ample negative space, elegant simplicity.
```


## IF 地面与门的最终校准（2026-10-09）

当前渲染改为 `mint-room-v4.png`，912×1724，内置 imagegen 生成；上节 v3 是保留的候选，不再渲染。
靠近后墙的正面构图，奶白哑光地面仅约14%，去掉大面积偏黄木地板透视；画面以薄荷绿柜、黑色台面和方形美式九格窗为主。粉蓝与淡粉日光保留梦幻浪漫质感，实拍天空仍沿用上表四张照片。九格掩模重新对齐此图，等比例覆盖画幅。
门继续使用原矢量素材 `door.svg`，删除两条把手路径，木色与木纹／边缘统一加深为深棕巧克力；结构和动画保持。

完整背景提示词：

```text
Use case: stylized-concept. Asset: portrait mobile UI background 9:19.
A tightly framed front-facing view of a dreamy romantic minimal room wall. COMPOSITION IS CRITICAL: do NOT use a wide room perspective or view from far away. Camera close to the back wall, no ceiling visible, only a NARROW strip of floor at bottom, floor begins at y85% and occupies the final FIFTEEN PERCENT of image. Everything above y85% is white wall, window and cabinet. Floor is cool pearl-white matte smooth microcement with extremely subtle lavender-pink reflected light, NO WOOD, NO YELLOW, NO BROWN, no planks.
Upper dominant focal point is a large SQUARE white American colonial grid window with nine panes 3x3, outer width exactly equals outer height, frontal orthogonal frame. Window fills most width, x12% to88%, top y15%, bottom y58%. White wall surrounding. Glass panes empty pale blue for real sky compositing. Below, ONLY one row of built-in COOL MINT GREEN shaker cabinets across full rear wall. A thin flat pure BLACK countertop at y62%; cabinets extend down to y85%. Mint cabinets clearly pale blue-green NOT olive or sage. Black counter entirely empty.
Soft dreamy painterly architectural illustration, fine gouache texture, romantic luminous powder pink and sky blue afternoon light on white walls, slight pearly softness, delicate shadows. Mint cabinets and large white gridded window are primary subjects, floor secondary tiny strip. No foreground furniture, no desk/table/chair/island/rug/decorations/plants/books/cups, no ceiling, no text/UI/logo/doors. There is only the black counter directly on the rear cabinets. Do not show foreground floor perspective lines or large empty floor area. Flat frontal elevation, close crop, elegant airy restrained romantic materials.
```

## 2026-10-22 Soft daylight (current)

当前room-art：mint-room-soft-v5.png（912×1724），内置imagegen编辑原v4；.local/style.jpg仅作光感参考，私人参考不提交。原v4保留。仅index.html的room-art引用变化；原四天空照片/窗掩模/room.css/door.svg与门层保持字节一致。

完整实际提示词（内置工具，非CLI）：

```text
Edit image 1 (the portrait mint cabinet room) only. Image 2 (white palace staircase) is a LIGHTING reference only, not an architectural subject to copy. Create a refined hazy luminous room background for a romantic phone lock screen. Preserve image 1 exactly in layout and geometry: frontal centered nine-pane square window in its same bounds, the same black counter, four mint cabinet panels and narrow floor strip. Keep the window FRAME shape/panes/positions unchanged. Do not add staircase, pillars, furniture or objects. Change lighting and finish only: pearly creamy whites, pale desaturated sage cabinet, very soft silvery grey-blue shadows, milky volumetric daylight with a beautiful ethereal veil and subtle bloom like image 2, far less pink/orange saturated patches. Details should remain legible through airy soft light, premium quiet dreamlike photographic atmosphere. Inside the nine panes keep simple pale sky-blue surfaces, these will be covered by separate real sky images at runtime. Full-bleed portrait image 912x1724 aspect ratio matching image 1. No doors, no text, no border, no UI. Output nontransparent.
```

相册为Blender程序建模，非图片冒充3D；生成源码assets/album/create_album.py、浏览器资产assets/album/silk-album.glb。玫瑰与雾林样例沿用profile/SOURCES.md来源，不增加外部图片下载。

## 2026-10-23 Padded satin album (current)

月月新增材质参考D:/mydsproject/.local/images/album.jpg。仅只读参考珍珠白缎光、鼓起的软垫和褶边，不复制品牌文字/照片，不上传私人原图。create_album.py重新生成双面起伏的软封面、细织纹normal map、连续波浪刺绣/荷叶边及25张在书脊上方拱成半圆的纸页，浏览器用本地RoomEnvironment实现缎光。没有调用imagegen制作本轮模型，运行模型仍silk-album.glb；旧房间图与其生成提示词保持。

2026-10-23 蕾丝细化：原粗褶缎边收窄为细缎边，新增同一曲线/网格内96组六瓣镂空小花及细连接线/花心/波浪边；纹样是真实几何，不用照片贴片。封面字撤下、原参考保留；当前glb5445960字节，仍原Blender脚本复现，无新图片生成或外部素材。


## 2026-10-25 Luminous room v6

内置imagegen编辑v5，style.jpg仅作光线参考；实际输出912×1724，保存assets/mint-room-soft-v6.png，v5及私人参考保留。静态散射光在room.css，保留四天空图及窗掩模位置。

完整实际提示词：

```text
Use case: lighting-weather. Edit image 1, the existing vertical IF room wallpaper, using image 2 ONLY as a reference for luminous pearly atmospheric softness. Keep image 1's EXACT framing, straight-on perspective, nine pane square window coordinates, mullions, plain wall, pale mint cabinets, countertop, floor geometry and all object placement unchanged. Preserve 912:1724 aspect ratio. Increase the sense of glowing scattered daylight and milky-white airy haze, with subtle highlight bloom and low contrast, closer to image 2's ethereal luminous feeling. Softer broad light, less busy sharp dapple patterns, elegant pale ivory whites, faint mint cabinet tone still discernible. Keep architecture readable. Do not add curtains, furniture, decorative carvings, stairs, people, text or logos. Do not copy image 2 architecture. Window must stay precisely aligned because a separate real-sky overlay fits it in the app. Save as a refined photorealistic wallpaper lighting edit, no UI.
```
