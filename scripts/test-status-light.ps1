param(
    [Parameter(Mandatory = $true)]
    [string]$Port,

    [Parameter(Mandatory = $true)]
    [ValidateSet('BUSY', 'IDLE')]
    [string]$State,

    [int]$BaudRate = 115200
)

$ErrorActionPreference = 'Stop'

$bundleRoot = Split-Path -Parent $PSScriptRoot
$sender = Join-Path $bundleRoot 'opencode-plugins\status-light-serial.ps1'

& $sender -Port $Port -State $State -BaudRate $BaudRate
exit $LASTEXITCODE
