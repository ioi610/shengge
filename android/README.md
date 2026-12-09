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

## 本机签名与后续更新

也可从 CI 取 `app-release-unsigned.apk`，用官方 Android Build Tools 的 apksigner：

```sh
python3 android/sign-release.py app-release-unsigned.apk --apksigner /path/to/lib/apksigner.jar --out release/Shengge-Android-0.5.0.apk
```

首次执行在本机 `~/.config/shengge/android-signing/` 创建专用 PKCS12 签名和密码文件，后续必须复用同一套。此目录不在仓库内，应由所有者另外加密备份，不上传公开仓库。该脚本只用文件参数传递密码，不把密码写进命令行或日志。不得把 CI 每次生成的临时 debug 签名当作正式升级身份。

CI 会在 Android 35 x86_64 模拟器安装 Debug 包、检查合集重开恢复，并让实际 JNI 模型转写测试日语音频。该音频仅在测试 APK 中，正式应用不含示例。模拟器结果不代表手机真实网站音轨采集、性能或所有句子的识别精度。

`PlaybackFlowTest` 另用真实 WebView 视频执行字幕轨、跟读留白、接话隐藏/核对、自评及困难句重练，再单独测试 MediaProjection 捕获视频音轨并生成字幕。只替换测试站点 HTTP 响应，不伪造播放器、原生消息或识别结果。[原生复测与当前失败项](../docs/evidence/2026-12-09-platform-playback.md)分别记录，不以 JNI 离线转写代替视频采集通过。

`test-release.sh` 可对既有 Release APK 和测试 APK 执行相同原生检查，CI 会用显式的一次性证书签署二者、安装到模拟器并核对两项测试通过。该证书不用于分发，也不会随下载包提供。
