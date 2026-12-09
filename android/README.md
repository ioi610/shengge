# Android 应用

Android 11+，arm64 手机与 x86_64 模拟器。独立声格应用；原站视频与离线练习界面在同一个 Activity，使用与 iOS 相同的手机端逻辑。

## 构建

需要 JDK 21、Android SDK 36、NDK 28.2.13676358、CMake 3.22.1。执行 `npm ci`、`SHENGGE_MODEL_PATH=/模型路径/ggml-small-q5_1.bin node android/prepare.mjs`，再在本目录执行 `./gradlew assembleDebug assembleRelease lintDebug`。语音权重与 Mac 相同，打包前必须通过固定 SHA-256 校验；CMake 使用固定 whisper.cpp 提交。

Debug APK 可安装验证，不作为正式发行。Release 需提供 SHENGGE_ANDROID_KEYSTORE、SHENGGE_ANDROID_STORE_PASSWORD、SHENGGE_ANDROID_KEY_ALIAS、SHENGGE_ANDROID_KEY_PASSWORD 才会签名；不要把签名文件或密码提交 Git。持续更新必须使用同一正式签名。

## 音轨与隐私

MediaProjection 由用户主动授权；前台服务只捕获本应用 UID 的媒体输出，不使用麦克风。仅在播放页面识别，离开或系统撤销捕获时停止。Whisper 在本机推理，不向第三方上传音频。采集不到音轨时给出错误，不能以假字幕或麦克风录音降级。

中文译文用 ML Kit 本机模型，首次使用需联网下载；完成后在设备端翻译。语言自动识别使用 Whisper，用户手动语言优先。设备性能、DRM 和网站播放限制会影响可用性；构建成功不代表所有手机字幕精度或实时性达标。

## 文件

- MainActivity.java：双 WebView、同窗口导航、消息白名单、保存、字幕和翻译。
- CaptureService.java：前台音轨采集、按停顿切片、推理时暂停防止积压。
- Whisper.java / cpp：JNI 本机识别。
- 共用界面：[mobile](../mobile/README.md)。
