# 中文译文更新验证（2026-12-08）

## 范围与实现

扩展核心 0.8.33，macOS 桌面 0.3.8 / build 15。将当前播放器译文目标切换为中文 `zh`，原文字幕仍保留。英语视频不再被排除；中文原声提示无需翻译。普通播放、复读、跟读及接话揭晓使用同一译文路径。字幕背景保持透明。

中文译文独立存为 `chineseText`，旧 `englishText` 保留但不显示为中文。原文修正同时失效两种译文；不迁移视频记录、复读计数或接话评价。已有中文轨按时间匹配，双语字幕文件识别中文次行，多行外语文本保持完整原文。

## 自动化检查

- `npm run check`：通过。
- `npm test`：719 项通过，0 失败。
- 扩展构建及包校验：通过；扩展 ID 不变。
- `npm run build:ios`：共享资源构建通过，不代表 iOS 自动翻译或真机测试通过。
- macOS app 构建与 `codesign --verify --deep --strict`：通过。

## 播放器和真实翻译分开验证

使用独立临时配置与静音浏览器运行已打包的练习页。固定翻译结果用于验证普通英文字幕的中文显示、IndexedDB 独立存储、关闭后隐藏叠加字幕与侧栏译文、中文原声不翻译、接话揭晓前不泄露目标译文。5 个界面场景通过，无 pageerror；此部分不评价模型质量。

另用桌面同版 Brave 运行时的可见浏览器、独立临时配置和真实 Translator API 检查下载及翻译。发现默认运行时未暴露 Translator；桌面 macOS 与 Windows/Linux 启动器补充 `--enable-features=TranslationAPI` 和 `--enable-blink-features=TranslationAPI`。在这两个参数下 API 可用，`en → zh` 初始状态为 downloadable，点击后成功下载模型并得到：

- Hello. How are you? → 你好。 你好吗?
- What would you like to eat? → 你想吃什么？

这是真实模型结果；不保证任意长句、口音或其他语言全部准确。其他语言的目标参数与异步保护经单元测试覆盖，尚未逐个下载真实语言包验证。浏览器 API 与语言包说明参见 [Chrome Translator 文档](https://developer.chrome.com/docs/ai/translator-api)。

## 本机部署

已替换 `/Applications/声格.app` 与现有 Chrome 解压扩展目录，并验证安装文件与构建结果逐文件一致。旧版备份在 `.qa/deploy-20261208/144203`。学习配置目录未修改。Chrome 现有标签页需重新加载扩展并刷新视频才能使用新脚本。

本次没有发布全平台 GitHub Release。Windows/Linux 启动参数已随源码更新，未在这些系统安装验收；iOS 不使用 Chrome Translator，不宣称新增了 iOS 自动翻译。

临时详细日志：`.qa/chinese-final-tests.log`、`.qa/chinese-translation/browser-results.json`、`.qa/chinese-translation/native-real-results.json`。
