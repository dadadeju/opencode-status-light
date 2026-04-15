param(
    [string]$Port = "",
    [string]$TargetRoot = $(Join-Path $env:USERPROFILE ".config\opencode\plugins")
)

$ErrorActionPreference = 'Stop'

$bundleRoot = Split-Path -Parent $PSScriptRoot
$sourceRoot = Join-Path $bundleRoot 'opencode-plugins'

if (-not (Test-Path $sourceRoot)) {
    throw "Bundle plugin directory not found: $sourceRoot"
}

New-Item -ItemType Directory -Force -Path $TargetRoot | Out-Null

Copy-Item (Join-Path $sourceRoot 'status-light.js') $TargetRoot -Force
Copy-Item (Join-Path $sourceRoot 'status-light-serial.ps1') $TargetRoot -Force
Copy-Item (Join-Path $sourceRoot 'status-light.config.json') $TargetRoot -Force

$configPath = Join-Path $TargetRoot 'status-light.config.json'
$config = Get-Content $configPath -Raw | ConvertFrom-Json

if ($Port) {
    $config.port = $Port
}

$config | ConvertTo-Json -Depth 4 | Set-Content -Path $configPath -Encoding ascii

Write-Host "OpenCode status-light plugin installed to: $TargetRoot"
if ($Port) {
    Write-Host "Configured port: $Port"
} else {
    Write-Host "Port left blank for auto-detection."
}
Write-Host "Restart OpenCode after installation."
