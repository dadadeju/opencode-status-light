param(
    [Parameter(Mandatory = $true)]
    [string]$Port,

    [string]$ArduinoCliPath = "arduino-cli"
)

$ErrorActionPreference = 'Stop'

$bundleRoot = Split-Path -Parent $PSScriptRoot
$firmwareRoot = Join-Path $bundleRoot 'esp8266-firmware'
$sketchDir = Join-Path $firmwareRoot 'status_light'
$buildDir = Join-Path $firmwareRoot '.build\status_light'

& $ArduinoCliPath compile --build-path $buildDir --fqbn esp8266:esp8266:nodemcuv2 --warnings all $sketchDir
if ($LASTEXITCODE -ne 0) {
    exit $LASTEXITCODE
}

& $ArduinoCliPath upload -p $Port --fqbn esp8266:esp8266:nodemcuv2 --input-dir $buildDir $sketchDir
exit $LASTEXITCODE
