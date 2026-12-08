# 运行时资源与来源

- [recognition](recognition/README.md)：Whisper WASM/WebGPU 运行时、构建来源、模型与各依赖许可证。
- [visual-captions](visual-captions/README.md)：随包的画面字幕辅助模型、来源与许可。
- [speaker-turns](speaker-turns/README.md)：说话人模型及原有来源说明。

`scripts/vad-assets.mjs` 从固定 npm 依赖复制 VAD 与 ONNX 运行资源，同时带上必要许可。不要手改生成库，或只替换一个二进制而保留旧 build-info。模型权重约 190 MB，普通扩展首次下载，桌面包内置；来源、长度和摘要以 src/recognition/recognition-model.ts 为准。

项目根目录尚未声明总体许可证，不能据第三方资源许可推断整个声格的授权。新增素材需记录来源、版本、修改与分发条件。
