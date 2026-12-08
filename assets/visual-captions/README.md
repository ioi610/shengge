# 画面字幕辅助模型

PP-OCRv5 mobile recognition，PaddlePaddle / RapidAI。此文件与此前运行时下载的权重相同，没有训练或更换模型。

- [上游模型说明与 Apache-2.0 许可](https://huggingface.co/PaddlePaddle/PP-OCRv5_mobile_rec)
- [RapidOCR v3.10.0 ONNX 文件](https://www.modelscope.cn/models/RapidAI/RapidOCR/resolve/v3.10.0/onnx/PP-OCRv5/rec/ch_PP-OCRv5_rec_mobile.onnx)
- [RapidOCR 许可原文](https://github.com/RapidAI/RapidOCR/blob/v3.10.0/LICENSE)，随包保留于 LICENSE。
- 大小：16631306 字节。
- SHA-256：`5825fc7ebf84ae7a412be049820b4d86d77620f204a041697b0494669b1742c5`。

构建复制到 `vad/visual-captions.onnx`，运行时继续校验大小和摘要。安装包增加约 16.6 MB，以免首次播放时等待外网下载而错过前几句的画面证据。语音仍负责确认对白，低清晰度或无画面字幕的视频不能依赖 OCR 保证准确。
