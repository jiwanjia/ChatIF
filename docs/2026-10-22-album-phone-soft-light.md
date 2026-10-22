按照月月的layout-phone.json与layout-photo.json制作IF电话/3D相册前端，并参考.local/style.jpg优化门后房间图的朦胧柔光，保留窗外底图与门层。

范围仅D:/RPphone-IF：
1. Phone：新增calls.js/calls.css，简洁联系人目录复用Messages视觉/头像；Yan/Yu花体姓名、头像点击缩小为可还原电话球、文本从上旧淡到下新实、左低右高音量、红色挂断按钮。样例明确preview，无通话/麦克风/语音合成/网络后台；音量控制本页预览状态。电话球可在主屏及其他App保留，锁屏结束本页通话预览。
2. Photo：使用D:/tools既有Blender后台脚本assets/album/create_album.py建模，输出silk-album.glb（可编辑模型来源脚本保留）；奶油浅粉丝绸封面与真实蕾丝几何，封面独立铰链。新增album-scene.js负责Three.js模型/旋转/开合/翻页/资源释放；album.js/album.css负责日期、导入图片本页预览、左右滑动/按钮/键盘翻看、书本展开/合上。日期显示用户导入时刻；现有风景图仅标记Sample。不写正式图片/不上传，不假称已持久保存。退出释放WebGL/临时图片URL；减少动画时静止，WebGL失败给可操作的平面相册降级。
3. Three.js及GLTFLoader复用D:/tools/threejs现有依赖，精确复制必需浏览器文件与许可证进assets/vendor/，不安装/联网CDN。
4. 图像：imagegen编辑原mint-room-v4.png，style.jpg仅为光感参考，新增mint-room-soft-v5.png不覆盖原图；只index的room-art引用变化。窗口分区/天空四图/door.svg/门和窗外叠层样式不变。
5. index.html仅新增样式/脚本/importmap和room-art引用；phone.js薄接线挂载/退出/电话球还原与Escape，其他主屏/Settings/Chat保持。
6. README、素材ART.md与本plan追加实际结果；家中DEVLOG按四段追加，并检查FILE_INDEX/PROJECT_MAP/任务清单，只记实际变化。IF本机main精确提交，无远端；HOME若有跟踪导航变动精确提交push。用户现有未跟踪docs/chatdiscribtion.txt不覆盖/不提交；.local原描述/参考图保持私有。

验证：Blender导出成功/模型部件与体积；JS语法；Playwright隔离静态路由320/390/430/1440、短屏横屏的目录/通话/最小化/跨App还原/音量/挂断/退出；3D成功/封面开合/左右滑图/按钮和键盘/导入时日期/边界/资源释放/减少动画/WebGL降级；锁屏/Chat/Settings相邻检查。查看关键截图，核对门/四天空/窗叠层hash不变。沿既有CLI可见预览，不启动曾被策略拒绝的4181服务，不安装/系统配置/删除原文件/后台/API/发布。

实施前联系人校准：Messages实际联系人为Yan/Yueyue，故Phone精确复用这两位及原头像；上文Yan/Yu为计划初稿笔误，不另新增Yu头像。相册左内页加入英文题字，保留书页厚度和轻微透视。

2026-10-22 实施与验证：已完成Phone目录/通话/电话球、Blender丝绸蕾丝3D相册/开合/翻页/导入日期与平面降级、柔光房间图接入。模型751308字节/107节点/84蕾丝线圈，Six Three.js source files total2288783字节，原MIT许可证保留。133项有效Chromium检查（121主流程+12生命周期/中屏/横屏）通过，核心流程修订后重验有效；11原保护文件hash一致，0page exceptions/网络写入/真实API。初次生命周期1.4秒等待不足以达到动画稳定阈值，改2.2秒后静止停绘通过，未以生产改动掩盖；验证辅助脚本两次PowerShell原生命令引用问题已改文件方式执行。最终短屏取景/平面内页文字与柔光日夜/通话截图已看。未改门/天空/窗叠层，未安装/服务启动/后台/发布。原用户docs/chatdiscribtion.txt保持未跟踪，.local描述/素材保持私有。最终本机Git与可见预览结果另补。

最终审计：全部133项与保护hash核对有效，模型结构实读107节点/84线圈/FrontCoverPivot。正常动画实时rp-phone停在3D相册预览。自有源码diff-check通过；上游three.core.js原49957行含space-before-tab，复制前后SHA256相同，保留上游正文，不为了样式检查改第三方源码。源码本机main精确提交结果以Git日志为准，无远端；原chatdiscribtion.txt仍由月月持有。

