目的与需求：修复月月真机反馈的卡片封面过小、头像溢出/缺失和聊天键盘顶栏上移，并在原播放器预留区轮播月月指定的两段文字，交付可覆盖安装的测试APK。

- 只处理本次五项反馈；原截图位于.tmp/android/bug/IF-problem1.jpg、IF-problem2.jpg，只读保留。原docs/chatdiscribtion.txt保持未跟踪，不混入提交。
- 封面改为卡片内绝对定位的约75%高度渐变底图，内容与背景分别布局；原拖动档位/主题/单双图/上传保持。卡片内容按实际卡片高度紧凑，头像在所有合法档位留在卡片内部，纪念日不遮挡。
- 头像缺失根因：home-layout.css/messages.css仍引用不打包的.local/profile-reference.jpg。用浏览器按原CSS选区渲染出两个独立头像，置于assets/profile，统一供主屏/Messages/Phone使用；不打包完整私人参考图，不覆盖自建联系人的头像和本机资料。
- 键盘问题先修root/body的最小560px强制高度与视口溢出，保留Android adjustResize；聊天顶栏固定在页面上部，只有消息区滚动、输入区随剩余高度可见。检查focus和resize行为，不改消息/API/凭据逻辑。
- 文字使用原music-area的lyrics-space，两行等大细小白色斜体衬线（类似A quiet moment但更小），上一行较淡，当前行较深；播放时新行从下进入、旧行上移。按原播放键开始/暂停，连续循环，不发音、不接歌曲或外部接口。原文仅按显示拆行，保留用户指定的文字及署名：Love is the only thing that we can carry with us when we go, and it makes the end so easy.--L.M.A；自由就是活在有你的世界里--TLZY。
- 预计修改home-layout.css、card-height.js、messages.css、room.css、phone.js、index.html，新建职责单一的quote-player.js与必要样式/定向验证；card-height同步实际高度供内部比例计算，避免新增尺寸容器改变既有测量。更新Android versionCode/versionName及构建/验包交付路径为0.2-test，沿同一签名和包名覆盖安装，不清空记录，不安装依赖。旧0.1 APK保留。
- 使用现有Playwright CLI，先list/tab-list，IF唯一会话RPphone-IF；复用4181服务，独立验收origin/标签页，保留原聊天记录与Key。验证320/375/390/430、短屏与中档/最大/最小卡片、各处头像、选封面与主题、播放器播放/暂停/循环/隐藏/减少动态效果、聊天输入及缩小viewport顶栏/输入区位置；查看截图。桌面模拟不冒充真机IME验收。
- 复跑相关API/JSON导出合同，offline打包/签名和包资源核对。README/本plan留具体行为/证据，DEVLOG短结果，Memo更新待月月试用；精确提交IF本地main，无remote，不扩HOME地图/Continuum或正式发布。

## Acceptance

- 已修复两张截图对应的前端根因：封面原来的min(40%,100%-180px)与头像负边距移除；内容按card-height.js提供的实际高度计算，背景独立占卡片75%；原.local参考图改为两个原CSS选区的192px浏览器渲染头像，完整参考图和本机资料不打包。
- body/root按可用高度布局，移除560px最小高度并锁定根滚动，保留原adjustResize；viewport附加interactive-widget=resizes-content供支持它的浏览器使用。没有新增原生IME适配或修改焦点/消息逻辑。参考[Chrome viewport](https://developer.chrome.com/blog/viewport-resize-behavior)、[Android WebView insets](https://developer.android.com/develop/ui/views/layout/webapps/understand-window-insets)，不把浏览器viewport模拟当真实Android键盘回执。
- 28项多尺寸/各合法卡片档位/头像与日期边界/75%背景比例/消息输入/470px视口/播放暂停循环/减少动态效果检查通过；13项普通动画/真实指针调高和刷新保持/头像实际解码/Phone与Messages/380px视口/主题/白色等大字体及上移/切App暂停恢复检查通过，页面异常0。
- 已查看390px中/大/小卡片、缩小后的聊天视口、默认与Rose主题文字轮播截图；产物在.tmp/feedback。普通动画检查首次受操作系统减少动画设置和浏览器规范化translateY(0px)断言影响，显式no-preference并按实际等价keyframe复核后通过；未为测试修改生产动画。头像读取的一次APIRequestContext受本机请求链影响，改在浏览器内实际Image.decode确认成功。
- 原7项API、4项对话合同与2项Android/浏览器导出检查13/13通过，quote-player.js语法与Git diff检查通过。无真实API调用、安装依赖或系统设置变更。
- offline构建0.2-test/versionCode2成功，15,475,699 bytes；79份包内运行资源与暂存文件逐字节一致、入口依赖和两个头像齐全，只有原INTERNET权限。签名v2通过，和0.1的签名证书SHA256一致，可覆盖升级；旧0.1包保留。新版APK SHA256为176482a2a036cf3ba110153807ad076e3f2a792a0d8f35088f4689010931e42d。
- 真机键盘/覆盖安装及最终视觉仍待月月试用。IF独立源码职责新增quote-player及打包头像，已在IF README/头像来源维护；HOME组件边界/入口无变化，不向HOME地图复制本轮进度。
