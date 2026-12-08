# 字幕、视觉证据与语言

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `subtitles.ts`、`subtitle-file.ts`、`platform-captions.ts`：SRT/VTT、原生字幕轨及 B 站对应视频/分 P 的字幕读取。
- `original-captions.ts`、`background-captions.ts`、`review-caption.ts`：原字幕证据、后台识别结果与复核。
- `source-language.ts`、`caption-language-evidence.ts`：自动语言证据；`caption-continuity.ts` 处理连续性。
- `visual-caption-reader.ts`、`visual-character-dictionary.json`、`visual-kana/kanji.ts`：画面文字读取及字符校正。
- `checked-kanji-caption.ts`：无前文定位的纯汉字候选必须与自动音频识别的完整、对齐原文一致；不凭短句锁定整片语言。
- `printed-japanese-row.ts`：用连续假名字幕确认原文行位置；音轨已确认日语时，同一行的短汉字字幕可参与对白判断。
- `printed-caption-correction.ts`：用稳定画面证据校正已识别长句中的单个浊音／半浊音差异，不追加未识别后文。
- `visual-turns.ts`、`unconfirmed-visual-turns.ts`、`printed-language-history.ts`、`printed-reference-line.ts`、`printed-inference-cache.ts`：视觉字幕时间线、历史与缓存。
- `live-playback-captions.ts`、`playback-subtitle-timeline.ts`：普通播放自动字幕与延迟到达句子的显示队列。
- `subtitle-overlay.ts`、`subtitle-controls.ts`：透明叠加显示与开关。

## 输入、输出与依赖

输入可以是网站字幕、图像、音频识别结果；输出文本、时间线或语言证据。与 recognition 协作，不把 OCR 看到的文字直接当成已确认的音轨对白。普通播放字幕读取器不控制视频 seek。缺字幕的练习句（含接话提示和已揭晓答案）也可复用该读取器；已有字幕时停止新采集，保留已采集音频的待处理结果。

## 状态与失败处理

避免短感叹词误锁语言、迟到字幕丢失、上一集文本污染下一集。字幕开关和原站字幕互斥应保留；透明背景不能被播放器样式覆盖。自动语言重置随视频生命周期，手动选择优先。

采集窗口最多 4 秒，保留 1 秒重叠；积压时不扩大窗口。至少 1.6 秒上下文且 0.3 秒低能量停顿可提前提交，每次至少有 0.6 秒新音频。静音检测只决定提交时机，不裁剪音轨、不确定练习边界。对齐词必须有有限、正向且位于采集范围内的时间；不要靠降低文本置信度阈值填满字幕。

画面辅助模型随扩展和桌面包安装，继续校验大小与 SHA-256，首次播放不等待外网下载。360p 等低清视频的原文 OCR 保留三像素原图边缘，避免裁切破坏小假名笔画；不修改声音边界、语言门槛或把画面文字直接当成音轨。

纯汉字短句不能自行确认源语言。仅在音轨确认日语、同一视频先前至少两帧高置信假名字幕定位成功、原文行几何匹配且未过期时接纳；仍需同一时段的人声和重复画面。上方中文译文、语言切换、分辨率变化、回退到证据之前均不能沿用该定位。自动分句先听后回退时，可保留回退点之前已观察到的证据。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：original-captions.test.ts、caption-language-evidence.test.ts、source-language.test.ts、visual-turns.test.ts、live-playback-captions.test.ts、playback-subtitle-timeline.test.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。

冷启动纯汉字候选只进入音频核对，不直接预览或作为答案。首次核对不匹配时，可用已采集的最多两秒后续音轨追加一次自动核对；不前跳、不专门等待、不改变原句范围。后续词不能落入目标答案。字幕换行的第一帧保留旧行等待状态，第二帧完成闭合；整行匹配仅容忍一个 32 ms 音频帧的取整差，不放宽半句或跨人声匹配。

音轨已确认／手动选为日语时，有完整媒体映射的 2–6 秒短句优先从已接受的回放起点解码，不把额外前文送入首次推理；保留实采尾部余量、原始音轨和原有后备上下文。更短的回复、源语言未定及旧句补齐仍使用上下文，不增加正常句子的推理次数。
