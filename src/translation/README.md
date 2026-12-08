# 译文与语境

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `chinese-translation.ts`：当前产品的原文 → 中文本机翻译，逐句处理、缓存和取消保护。
- `english-translation.ts`：旧英文翻译与修正实现，保留回归证据；当前播放器不再调用。
- `context-translation.ts`、`session-translations.ts`：对话语境和当前记录的译文状态。
- `english-question.ts`、`paired-referent.ts`：问句、人称和指代约束。
- `japanese-reading.ts`、`chinese-reference.ts`、`printed-star-rating.ts`：日语读音、中文参考与画面词义线索。

## 输入、输出与依赖

输入是带源语言、原文和上下文的句子；输出中文译文。依赖 core、captions 的语言信息；不负责推进播放器或修改已确认的音轨边界。

当前使用浏览器提供的本机 Translator，目标语言固定为 `zh`。英文专用语法修正与 LanguageModel 不参与中文翻译。相关 API、语言包和模型是否可用取决于浏览器；首次启用可能需要模型下载。不支持时说明原因并保留原文字幕，不能把它写成所有平台都具备的能力。

## 状态与失败处理

译文不能因语言未定或旧文本回调覆盖新结果。修正需保留否定、人称、问题与陈述的区别。没有可靠结果时保留原文，不能把猜测写成高置信度识别。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：chinese-translation.test.ts、subtitle-file.test.ts、english-translation.test.ts、context-translation.test.ts、paired-referent.test.ts、chinese-reference.test.ts、workspace-translations.test.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。

## 持久化兼容

中文译文独立保存在 `Segment.chineseText`；旧 `englishText` 保留但不作为中文展示，也不阻止重新翻译。`SAVE_TRANSLATION` 使用 `targetLanguage: zh` 与 `chineseText`，继续兼容旧客户端的英文字段。原文修正时同时作废两种译文。复读次数、视频身份和学习记录不迁移。开关优先读取 `shengge.chineseSubtitles`，首次更新可沿用旧英文开关意愿；关闭后不显示已缓存译文。

原声为英语时可正常开启中文译文，原声为中文时提示无需翻译。首次使用需要点击开启以下载本机语言包；API 不可用时保留原文并显示错误。平台中文轨与可识别的双语文件可提供已有译文，多行外语原文不再误放入译文栏。

桌面启动器显式启用 `TranslationAPI`（含 Blink 开关），否则当前内置 Brave 会隐藏接口。启用接口只表示可请求语言包；首次模型下载和真实译文仍需独立验证。
