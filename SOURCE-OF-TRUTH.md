# Source Of Truth

This bundle was assembled from two different verified sources on purpose.

## OpenCode plugin source

The plugin files in `opencode-plugins/` were copied from the current live OpenCode plugin directory, not from any working folder copy.

Exact source paths:

- `C:\Users\Administrator\.config\opencode\plugins\status-light.js`
- `C:\Users\Administrator\.config\opencode\plugins\status-light-serial.ps1`
- `C:\Users\Administrator\.config\opencode\plugins\status-light.config.json`

These are the files OpenCode is currently using on this machine.

## ESP8266 firmware source

The firmware source was extracted from this archive specified by the user:

- `C:\Users\Administrator\Desktop\tmp\1\opencode-status-light-portable\opencode-status-light-portable.zip`

Extracted archive entry:

- `esp8266-firmware/status_light/status_light.ino`

## Helper scripts source

The helper scripts in `scripts/` were extracted from the same zip archive:

- `scripts/build-esp8266.ps1`
- `scripts/install-opencode-status-light.ps1`
- `scripts/upload-esp8266.ps1`
- `scripts/test-status-light.ps1`

## Packaging rule used

- Plugin: always trust the installed OpenCode runtime directory
- Firmware and helper scripts: extract from the provided zip bundle
- Do not trust older unpacked working copies when building this GitHub bundle
