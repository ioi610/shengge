# ASR 发布资源

`shengge-asr.mjs` 与 `shengge-asr.wasm` 是随扩展发布的运行时；`build-info.json` 记录源码、工具链、构建参数和摘要，现有 `tests/native-build.test.ts` 校验来源与产物。构建步骤见 [native/browser-asr](../../native/browser-asr/README.md)。

各 `*-LICENSE.txt` 分别属于模型或运行时依赖，发布时一并保留。权重下载 URL、长度和 SHA-256 在 [recognition-model.ts](../../src/recognition/recognition-model.ts) 中维护。普通扩展包不含权重，桌面构建加入通过同一摘要校验的权重。

更新流程：固定上游源码 → 应用可重复补丁 → 编译 → 相同音频对照 → 更新 build-info 与相关许可 → 包校验。不要把临时 CPU-only 或调试运行时混进发布包。
