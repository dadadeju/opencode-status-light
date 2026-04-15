# OpenCode Status Light

[English](README.md) | [简体中文](README.zh-CN.md)

这个仓库包含当前可用的 OpenCode LED 状态灯方案。

它由两部分组成：

- OpenCode 插件：负责识别 OpenCode 什么时候处于忙碌或空闲状态，并通过串口发送 `BUSY` / `IDLE`
- ESP8266 固件：负责接收串口命令，并在忙碌时让板载 LED 以呼吸灯效果工作

## 目录结构

- `opencode-plugins/`
  - 当前这台机器上 OpenCode 正在使用的插件文件
- `esp8266-firmware/status_light/status_light.ino`
  - ESP8266 固件源码
- `scripts/`
  - 安装、编译、烧录、手工测试脚本
- `SOURCE-OF-TRUTH.md`
  - 说明这些文件分别是从哪里提取出来的
- `HASHES.txt`
  - 文件的 SHA-256 校验值，方便核对

## 工作原理

1. OpenCode 开始处理聊天、命令或工具调用。
2. `opencode-plugins/status-light.js` 将当前会话标记为忙碌。
3. 插件调用 `opencode-plugins/status-light-serial.ps1`。
4. 这个脚本打开串口并发送 `BUSY` 或 `IDLE`。
5. `esp8266-firmware/status_light/status_light.ino` 接收到命令。
6. 当板子处于忙碌状态时，板载 LED 进入呼吸灯效果；空闲时熄灭。

## OpenCode 插件文件说明

### `opencode-plugins/status-light.js`

这是主插件文件。

- 监听 OpenCode 事件
- 在会话开始工作时发送 `BUSY`
- 在会话真正回到空闲后发送 `IDLE`
- 对最终空闲切换增加 `750ms` 延迟，避免闪烁
- 将调试日志写入安装目录下的 `status-light.log`

### `opencode-plugins/status-light-serial.ps1`

这是串口发送脚本。

- 打开串口
- 打开后等待 `900ms`
- 因为有些 ESP8266 板子在串口打开时会复位
- 向串口写入 `BUSY` 或 `IDLE`
- 最后关闭串口

### `opencode-plugins/status-light.config.json`

这是插件运行配置。

当前包内配置值：

- 串口：`COM10`
- 波特率：`115200`
- 自动识别设备时使用的 USB 产品名匹配规则

如果你准备把这个仓库公开，并且不想保留本机的串口号，可以在提交前把 `COM10` 改成空字符串。

## 脚本说明

### `scripts/install-opencode-status-light.ps1`

用于把插件安装到 OpenCode。

默认安装目标：

- `C:\Users\<user>\.config\opencode\plugins`

用法：

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\install-opencode-status-light.ps1" -Port COM10
```

这个脚本会：

- 复制 `status-light.js`
- 复制 `status-light-serial.ps1`
- 复制 `status-light.config.json`
- 如果传了 `-Port`，会把配置文件里的串口改成对应值

执行完后需要重启 OpenCode。

### `scripts/build-esp8266.ps1`

用于通过 `arduino-cli` 编译固件。

用法：

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\build-esp8266.ps1"
```

如果 `arduino-cli` 不在 `PATH` 中，也可以指定路径：

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\build-esp8266.ps1" -ArduinoCliPath "C:\path\to\arduino-cli.exe"
```

### `scripts/upload-esp8266.ps1`

用于编译并烧录固件到 ESP8266。

用法：

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\upload-esp8266.ps1" -Port COM10
```

如果 `arduino-cli` 不在 `PATH` 中，也可以指定路径：

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\upload-esp8266.ps1" -Port COM10 -ArduinoCliPath "C:\path\to\arduino-cli.exe"
```

### `scripts/test-status-light.ps1`

用于在不依赖 OpenCode 的情况下直接测试串口和板子。

用法：

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\test-status-light.ps1" -Port COM10 -State BUSY
powershell -ExecutionPolicy Bypass -File ".\scripts\test-status-light.ps1" -Port COM10 -State IDLE
```

建议先跑这个脚本，确认板子和串口工作正常，再去接 OpenCode。

## ESP8266 固件说明

固件文件：

- `esp8266-firmware/status_light/status_light.ino`

固件行为：

- 通过 `115200` 波特率接收 `BUSY`、`IDLE`、`PING`
- 收到 `BUSY` 时，设置内部忙碌标志
- 忙碌时持续驱动 `LED_BUILTIN` 输出平滑 PWM，形成呼吸灯效果
- 收到 `IDLE` 时，关闭 LED
- 同时会输出 `ACK BUSY`、`ACK IDLE` 和周期性的 `HEARTBEAT`

辅助脚本默认使用的开发板目标：

- `esp8266:esp8266:nodemcuv2`

## 环境要求

### OpenCode 端

- Windows
- 已安装 OpenCode
- 有权限访问 `C:\Users\<user>\.config\opencode\plugins`

### ESP8266 端

- 已安装 `arduino-cli`，并且在 `PATH` 中，或者通过 `-ArduinoCliPath` 指定路径
- `arduino-cli` 中已安装 ESP8266 Arduino Core
- 一块兼容的 ESP8266 板子，例如 NodeMCU
- 正确安装串口驱动

## 推荐使用流程

1. 先把固件烧录到 ESP8266 板子上。
2. 运行 `scripts/test-status-light.ps1` 做手工串口测试。
3. 确认发送 `BUSY` 后 LED 会呼吸，发送 `IDLE` 后 LED 熄灭。
4. 运行 `scripts/install-opencode-status-light.ps1` 安装 OpenCode 插件。
5. 重启 OpenCode。
6. 在 OpenCode 里发送一条消息，确认忙碌时 LED 呼吸，空闲时熄灭。

## 说明

- 这个仓库里的插件配置包含当前本机的实际运行配置。
- `opencode-plugins/` 里的插件文件来自这台机器当前运行中的 OpenCode 插件目录，不是旧工作目录里的副本。
- 固件和辅助脚本来自 `opencode-status-light-portable.zip`。
- 文件来源详情见 `SOURCE-OF-TRUTH.md`。
- 文件校验值见 `HASHES.txt`。
