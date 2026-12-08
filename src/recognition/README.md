# 识别与句子边界

[源码导航](../README.md) · [架构](../../docs/architecture/overview.md)

## 文件职责

- `live-speech.ts`：音轨、视觉字幕、说话人、语言和句子队列的实时协调。
- `recognition-dispatch/host/offscreen/worker.ts`：跨页面请求、准备、推理与取消；`recognition-model.ts` 校验权重，`recognition-audio.ts` 解码 PCM。
- `recognition-ready/warmup/timeout/resume/trace.ts`：启动状态、恢复、超时与诊断。
- `turn-client/host/model/worker.ts`、`speaker-turns.ts`、`corroborated-turns.ts`、`speech-band/onset.ts`：说话人和人声边界。
- `streaming-sentences.ts`、`sentence-confirmation.ts`、`transcript-segments.ts`、`utterance-transcript.ts`：流式结果与文本时间区间。
- `pending-turns.ts`、`reviewed-speech.ts`、`uncertain-turn.ts`：未确认、补充验证与重试状态。
- `prepared-audio/capture.ts`、`captured-frames.ts`、`prepare-timeline.ts`、`timeline-plan.ts`、`analysis-cache.ts`：提前采集、整段计划与缓存。
- `dialogue-search/lead-in.ts`、`live-boundary.ts`：寻找对白与衔接边界；`local-asr-client.ts` 是扩展消息传输，并非本机 HTTP 服务。

## 输入、输出与依赖

输入为视频音轨及字幕证据；输出带时间、语言与置信度的片段。依赖 playback、captions、core 与 extension 的环境校验。worker 发布在扩展输出根目录，ASR/WASM 的相对 URL 以该输出目录为准。

## 状态与失败处理

切视频、暂停、取消、seek 和恢复要丢弃过期结果，但不能任意丢弃尚未确认的对白。缓存、队列与视频时间不能混用墙钟时间。同一视频文档的字幕与复核共享顺序执行的 worker，可等待最多 4 个任务；已开始的推理不抢占，待执行复核优先。其他文档不能抢占，刷新只取消同一标签旧文档任务。模型须校验长度与 SHA-256；失败显示原因，不静默降到不可用的慢路径。

## 修改后验证

从根目录运行 `npm run check` 和 `npm test`。重点测试：streaming-sentences.test.ts、live-speech-lifecycle.test.ts、recognition-latency.test.ts、recognition-resume.test.ts、native-build.test.ts。测试入口见 [tests](../../tests/README.md)。涉及真实播放、模型或界面时另按[验收清单](../../docs/development/validation.md)检查；单元测试不代替设备验证。
