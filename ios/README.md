# iOS 应用

iOS 16+ 的独立 WKWebView 应用，界面、跟读、接话及合集与 [手机共用层](../mobile/README.md)一致；本机中文翻译需要 iOS 18+。

- App.swift：播放器、透明字幕、全屏布局、系统翻译会话。
- Player.swift：仅本地页面可访问的消息桥、视频导航与保存。首次启动复制旧记录，原记录不删除。
- Captions.swift：ReplayKit 仅采集应用音轨，Speech 本机转写；不录麦克风。
- build.mjs：装配共用页面，不携带正式示例视频。
- PracticeUITests.swift：首页、合集持久化，以及实际视频声音、字幕、跟读和接话；QA 素材仅用于 Debug 测试。

`npm run build:ios` 后用 Xcode 打开 Shengge.xcodeproj。未签名归档不能直接安装；真机需要 Apple 签名 Team，TestFlight/App Store 分发需要开发者账号。

iOS Speech 无可靠通用音频语言检测接口：自动模式先取网站字幕轨语言；没有语言线索时提示手动选择，不假称已自动识别。设备必须支持所选语言的 on-device recognition。语音包不可用或网站拒绝音轨采集时使用已有网站字幕，并显示具体原因。

CI 编译及模拟器合集检查不能替代真机声音、逐句字幕、跟读、接话和系统授权验收。

原生“先播放、再跟读和接话”曾通过模拟器复测，但重跑出现暂停后定位超时，尚不稳定。首次直接跟读的解码准备修复已通过新增完整流程测试；ReplayKit/Speech 待验收。详细环境与状态见[播放复测记录](../docs/evidence/2026-12-09-platform-playback.md)。没有通过的项目不能归入“模拟器通过”。

模拟器构建单独使用 iOS 18.4 最低目标，规避 Apple 已确认的 [WebKit 293831](https://bugs.webkit.org/show_bug.cgi?id=293831) 库路径错误；真机归档仍以 iOS 16 为最低目标。
