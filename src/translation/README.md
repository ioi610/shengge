# 译文与语境

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `english-translation.ts`：英文译文协调与修正。
- `context-translation.ts`、`session-translations.ts`：对话语境和当前记录的译文状态。
- `english-question.ts`、`paired-referent.ts`：问句、人称和指代约束。
- `japanese-reading.ts`、`chinese-reference.ts`、`printed-star-rating.ts`：日语读音、中文参考与画面词义线索。

## 输入、输出与依赖

输入是带源语言、原文和上下文的句子；输出英文译文或修正结果。依赖 core、captions 的语言信息；不负责推进播放器或修改已确认的音轨边界。

当前使用浏览器提供的本机 Translator，语境修正使用可用的本机 LanguageModel。相关 API、语言包和模型是否可用取决于浏览器；首次启用可能需要模型下载。不支持时说明原因并保留原文字幕，不能把它写成所有平台都具备的能力。

## 状态与失败处理

译文不能因语言未定或旧文本回调覆盖新结果。修正需保留否定、人称、问题与陈述的区别。没有可靠结果时保留原文，不能把猜测写成高置信度识别。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：english-translation.test.ts、context-translation.test.ts、paired-referent.test.ts、chinese-reference.test.ts、workspace-translations.test.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。
