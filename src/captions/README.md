# 字幕、视觉证据与语言

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `subtitles.ts`、`subtitle-file.ts`、`platform-captions.ts`：SRT/VTT、原生字幕轨及 B 站对应视频/分 P 的字幕读取。
- `original-captions.ts`、`background-captions.ts`、`review-caption.ts`：原字幕证据、后台识别结果与复核。
- `source-language.ts`、`caption-language-evidence.ts`：自动语言证据；`caption-continuity.ts` 处理连续性。
- `visual-caption-reader.ts`、`visual-character-dictionary.json`、`visual-kana/kanji.ts`：画面文字读取及字符校正。
- `visual-turns.ts`、`unconfirmed-visual-turns.ts`、`printed-language-history.ts`、`printed-reference-line.ts`、`printed-inference-cache.ts`：视觉字幕时间线、历史与缓存。
- `live-playback-captions.ts`、`playback-subtitle-timeline.ts`：普通播放自动字幕与延迟到达句子的显示队列。
- `subtitle-overlay.ts`、`subtitle-controls.ts`：透明叠加显示与开关。

## 输入、输出与依赖

输入可以是网站字幕、图像、音频识别结果；输出文本、时间线或语言证据。与 recognition 协作，不把 OCR 看到的文字直接当成已确认的音轨对白。普通播放字幕读取器不控制视频 seek。

## 状态与失败处理

避免短感叹词误锁语言、迟到字幕丢失、上一集文本污染下一集。字幕开关和原站字幕互斥应保留；透明背景不能被播放器样式覆盖。自动语言重置随视频生命周期，手动选择优先。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：original-captions.test.ts、caption-language-evidence.test.ts、source-language.test.ts、visual-turns.test.ts、live-playback-captions.test.ts、playback-subtitle-timeline.test.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。
