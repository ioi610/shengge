# Mac 本机编译安装

`runtime.py` 获取并验证浏览器运行时；`package.py` 制作供下载的源码安装包；`install.py` 在用户机器构建安装 app。中文用户说明为同目录 `安装说明.txt`，安装入口见[仓库首页](../../README.md)。

从仓库根运行 `npm run desktop:build` 后再运行 `python3 desktop/mac-source/package.py`。构建涉及运行时与模型下载，需保留各自的固定版本及校验。目标为 macOS 13+ Apple 芯片；不要将此流程标为 Intel 通用构建。

当前声格采用本机编译/ad-hoc 签名安装。浏览器运行时原厂签名不能替代声格自己的 Developer ID 公证。安装测试应覆盖带隔离属性的新下载包、旧记录保留、启动失败恢复与再次打开。自动化步骤见 [distribute.yml](../../.github/workflows/distribute.yml)。
