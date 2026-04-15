# OpenCode Status Light

[English](README.md) | [简体中文](README.zh-CN.md)

This repository contains the current working OpenCode LED status-light setup.

It has two parts:

- OpenCode plugin files that detect when OpenCode is busy or idle and send `BUSY` / `IDLE` over serial
- ESP8266 firmware that receives those commands and drives the built-in LED as a breathing light while busy

## Directory Layout

- `opencode-plugins/`
  - the exact plugin files currently used by OpenCode on this machine
- `esp8266-firmware/status_light/status_light.ino`
  - the ESP8266 firmware sketch
- `scripts/`
  - helper scripts for install, build, upload, and manual testing
- `SOURCE-OF-TRUTH.md`
  - where the plugin and firmware files were copied from
- `HASHES.txt`
  - SHA-256 hashes for auditability

## How It Works

1. OpenCode starts processing a chat, command, or tool call.
2. `opencode-plugins/status-light.js` marks the session as busy.
3. The plugin runs `opencode-plugins/status-light-serial.ps1`.
4. The script opens the configured COM port and sends `BUSY` or `IDLE`.
5. `esp8266-firmware/status_light/status_light.ino` receives the command.
6. When the board is busy, the built-in LED breathes. When idle, the LED turns off.

## OpenCode Plugin Files

### `opencode-plugins/status-light.js`

Main OpenCode plugin.

- listens to OpenCode events
- sends `BUSY` when a session starts doing work
- sends `IDLE` after the session returns to idle
- delays the final idle transition by `750ms` to avoid flicker
- writes debug logs to `status-light.log` in the installed plugin directory

### `opencode-plugins/status-light-serial.ps1`

Serial transport script.

- opens the serial port
- waits `900ms` after opening because some ESP8266 boards reboot on port open
- writes `BUSY` or `IDLE`
- closes the port cleanly

### `opencode-plugins/status-light.config.json`

Plugin runtime configuration.

Current bundle values:

- serial port: `COM10`
- baud rate: `115200`
- USB product match patterns for auto-detection

If you do not want to commit a machine-specific port, replace `COM10` with an empty string before pushing.

## Scripts

### `scripts/install-opencode-status-light.ps1`

Installs the plugin files into OpenCode.

Default target:

- `C:\Users\<user>\.config\opencode\plugins`

Usage:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\install-opencode-status-light.ps1" -Port COM10
```

What it does:

- copies `status-light.js`
- copies `status-light-serial.ps1`
- copies `status-light.config.json`
- optionally rewrites the configured port

After running it, restart OpenCode.

### `scripts/build-esp8266.ps1`

Builds the firmware using `arduino-cli`.

Usage:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\build-esp8266.ps1"
```

Optional custom `arduino-cli` path:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\build-esp8266.ps1" -ArduinoCliPath "C:\path\to\arduino-cli.exe"
```

### `scripts/upload-esp8266.ps1`

Builds and uploads the firmware to the ESP8266 board.

Usage:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\upload-esp8266.ps1" -Port COM10
```

Optional custom `arduino-cli` path:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\upload-esp8266.ps1" -Port COM10 -ArduinoCliPath "C:\path\to\arduino-cli.exe"
```

### `scripts/test-status-light.ps1`

Manual serial test without OpenCode.

Usage:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\test-status-light.ps1" -Port COM10 -State BUSY
powershell -ExecutionPolicy Bypass -File ".\scripts\test-status-light.ps1" -Port COM10 -State IDLE
```

Use this first if you want to verify the board and serial path before involving OpenCode.

## ESP8266 Firmware

Firmware file:

- `esp8266-firmware/status_light/status_light.ino`

Behavior:

- receives `BUSY`, `IDLE`, and `PING` over serial at `115200`
- on `BUSY`, sets an internal busy flag
- while busy, continuously drives `LED_BUILTIN` with a smooth PWM breathing curve
- on `IDLE`, turns the LED off
- prints `ACK BUSY`, `ACK IDLE`, and periodic `HEARTBEAT` lines to serial

Target board used by the helper scripts:

- `esp8266:esp8266:nodemcuv2`

## Requirements

### OpenCode side

- Windows
- OpenCode installed
- access to `C:\Users\<user>\.config\opencode\plugins`

### ESP8266 side

- `arduino-cli` installed and available in `PATH`, or pass `-ArduinoCliPath`
- ESP8266 Arduino core installed in `arduino-cli`
- a compatible ESP8266 board such as NodeMCU
- the correct serial driver installed

## Recommended Setup Flow

1. Upload the firmware to the ESP8266 board.
2. Run the manual serial test with `scripts/test-status-light.ps1`.
3. Confirm `BUSY` makes the LED breathe and `IDLE` turns it off.
4. Install the OpenCode plugin with `scripts/install-opencode-status-light.ps1`.
5. Restart OpenCode.
6. Send a message in OpenCode and verify the LED breathes while busy and turns off when idle.

## Notes

- This bundle includes the exact current local OpenCode plugin configuration.
- The plugin source in `opencode-plugins/` was copied from the live OpenCode runtime directory on this machine, not from an old workspace copy.
- The firmware source and helper scripts were extracted from `opencode-status-light-portable.zip`.
- For precise provenance, see `SOURCE-OF-TRUTH.md`.
- For file integrity checks, see `HASHES.txt`.
