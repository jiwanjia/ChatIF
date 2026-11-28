目的：把月月确认的 Music「CD 在上」排版落地，圆胶囊分段播放模式/音源、歌单卡片与其下方四个管理按钮统一样式，保留现有音乐功能与后端。

## Scope

- 月月已明确要求直接修改实际页面；此前 .tmp 预览仅作视觉参考。本轮不打包、不更新版本、不安装依赖、不改服务或凭据。
- 顺序：Music/Connections、CD/当前歌曲与播放/进度/歌词、Playback 三选、Source 二选与搜索、全部歌单卡片、Rename/Delete/Export/Import 四按钮、选中歌单标题与曲目。
- 分段控件参考月月 .local/别人的设定.jpg 中的横向三选，全部选项常显；使用更圆的胶囊外框与选中块，左标签右选择，窄屏优先同一行。
- 保留真实搜索/更多、播放与歌词、创建/切换/重命名/确认删除/导入导出/加减曲目、连接表单与旧数据。更换音源的页面读取改为已选 radio，不改 provider/播放器/存储/认证代码。
- 月月追加：搜索框左侧放可点击的放大镜，用原生 submit 开始搜索，保留键盘回车；右侧独立 Search 文字按钮合并进此入口。
- 复用 music-app.js 的事件逻辑；在 music-view.js 集中页面/歌单卡片模板，index.html 按依赖载入，music.css 统一按钮。仅有打包清单确需新资源时补资源登记，不执行构建。
- README 更新当前说明，本计划记录验证，HOME DEVLOG 留一条短结果；IF 本地 main 精确提交，无 remote，不提交本机截图与凭据。

## Baseline

- 当前 main；进入前已有 worldbook-app.js 与对应世界书计划的小图恢复改动，记录可归属但属另一任务，保持不动。本轮仅提交 Music 文件。
- 根目录既有用户截图与 docs/chatdiscribtion.txt 保持原位。本轮一次性验收脚本/截图放 .tmp。
- 原 Music 采用大块下拉/折叠播放模式、歌单下拉；四个图标按钮已存在并复用。Music Store/Player/Providers/Connections 保留。

## Verification and completion

- 定向 Node 音乐/相关反馈测试；不为纯样式添加实现镜像测试。
- 复用 RPphone-IF 单一浏览器会话，以隔离测试存储验证实际页面的空/多/长名歌单、三种播放模式及重开、两种音源搜索、四按钮位置与居中、创建/切换/改名/删除/JSON导入导出、错误输入保留、播放/歌词及连接入口仍在。
- 390/320px、明暗主题检查无溢出和控件选中可读，查看实际截图；不使用真实密钥或付费接口。
- 验证后记录结果、检查精确 diff/提交，交付实际4181页面；真机与真实平台请求仍待用户试用。

## Result

- 已实现 CD 顶部布局、右上 Connections 开关、圆胶囊 Playback/Source 原生单选、左侧可点击放大镜搜索、真实封面歌单卡片及选中边框；四个原图标操作按指定顺序位于所有卡片之后、曲目之前。搜索和播放仍接原模块。
- 模板由 music-view.js 负责，music-app.js 保留状态/事件；APK 现有 Gradle 的根目录 *.js 收集规则自动涵盖新文件，本轮未修改构建配置或构建安装包。
- `node --check` 两个 JS 通过；`node --test --test-reporter=dot music.test.cjs feedback-ui.test.cjs` 共31项通过。
- .tmp/verify-music-layout.js：25项实际页面检查通过，覆盖空库、创建/切换/改名、三播放模式及重挂载、两音源搜索/更多、加减曲目、真实 Audio 播放暂停、原连接表单/隐藏凭据、实际 JSON 下载再导入、两步删除保留图标、改名失败保留输入、390/320明暗色令牌与无溢出；零 pageerror。
- .tmp/music-layout-final-check.js：回车搜索、实际 seek 后歌词高亮、四个图标居中通过。验收音频使用有 Range/Content-Length 的本机静音夹具，未调用真实音乐接口。已查看顶部和歌单工具区截图。
- README 已登记新视图职责与当前布局；HOME 地图/内部架构与功能入口未变化。Memo 开发清单已读，本轮无需新增未完成事项。
- 交付源码页面；手机、实际平台账号/接口与 APK 更新待月月后续明确要求，不作为本轮已验证结果。
