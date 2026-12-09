# 测试导航

根目录 `npm test` 执行这里的 `*.test.ts`。TypeScript 检查还覆盖浏览器检查入口；文件被编译不表示其浏览器场景已运行。fixture 保留在 `fixtures/`，可公开、可复现，禁止夹带个人数据。

| 模块 | 重点测试 |
| --- | --- |
| 领域 / 练习 | domain、engine、training-flow、workspace-translations |
| 记录 / 并发 | storage、client、record-actions、transcript-metadata |
| 页面 / 播放 | content-reconnect、current-page-sender、player、page-audio、page-volume、media-end、native-media-gaps |
| 识别生命周期 | live-speech-*、recognition-resume、recognition-timeout、recognition-latency、pending-turns |
| 声学与分句 | speaker-turns、speech-onset、streaming-sentences、sentence-confirmation、utterance-transcript |
| 字幕 / 语言 | original-captions、caption-*、source-language、visual-*、printed-*、live-playback-captions、playback-subtitle-timeline |
| 译文 | english-translation、context-translation、paired-referent、chinese-reference |
| 原生来源 | native-build；C++/补丁测试另在 native/browser-asr |

表中名称对应 `*.test.ts` 文件或前缀。`*browser*.ts`、`*-qa.ts`、`flow-browser.ts` 等是浏览器侧场景，需要单独打包和宿主驱动，当前没有统一 npm 运行入口。`npm test` 不执行这些场景，也不验证真实网站音轨、WebGPU、全屏或系统安装。

完整检查层次与记录要求见[测试与验收](../docs/development/validation.md)。调整源路径时同时更新浏览器入口和 mock 的模块路径；fixture 内容与算法阈值不应随目录迁移改变。

手机共用界面集成检查：`npm run build:mobile && node tests/mobile-ui.mjs`，需要已安装 Chrome。使用模拟原生消息桥验证跟读/接话交互及全屏布局，不冒充真实手机音轨验收。

原生跨平台检查：`platform/desktop-playback.mjs` 接收已安装 Electron 程序路径，以实际 MP4 和字幕轨检查音频输出、透明字幕、跟读暂停/续播、接话隐藏/核对/自评，再执行真实识别；不替换模型结果。`platform/desktop-site.mjs` 单独访问真实 B 站。两者结果不能混为同一通过项。Android 的 `PlaybackFlowTest` 使用真实 Activity / WebView / MediaProjection；iOS 的 `PracticeUITests` 使用真实 WKWebView，测试素材仅进入 QA 构建。环境、失败与证据见[原生复测记录](../docs/evidence/2026-12-09-platform-playback.md)。
