# 原生推理桥

当前模块为 [browser-asr](browser-asr/README.md)：固定 whisper.cpp 源码和 Emscripten 工具链，把 C++ 推理桥编译为扩展内 WASM/WebGPU 运行时。

这里只维护推理运行时；视频采集、分句策略、字幕和练习逻辑在 src。发布资源位于 [assets/recognition](../assets/recognition/README.md)，源码到二进制的哈希关系记录在 build-info.json。

只有修改桥接或上游补丁时才重编译；不要为 TypeScript 目录变更换模型、重新训练或覆盖已验证 WASM。修改推理实现要做相同音频前后对照，而不只是确认编译成功。
