param(
    [Parameter(Mandatory = $true)]
    [string]$Port,

    [Parameter(Mandatory = $true)]
    [ValidateSet('BUSY', 'IDLE')]
    [string]$State,

    [int]$BaudRate = 115200
)

$ErrorActionPreference = 'Stop'

$serial = New-Object System.IO.Ports.SerialPort $Port, $BaudRate, 'None', 8, 'one'
$serial.NewLine = "`n"
$serial.DtrEnable = $false
$serial.RtsEnable = $false
$serial.Handshake = [System.IO.Ports.Handshake]::None
$serial.ReadTimeout = 250
$serial.WriteTimeout = 250

try {
    $serial.Open()
    # Some ESP8266 boards still reboot when the port is opened; give the firmware time to boot.
    Start-Sleep -Milliseconds 900
    if ($serial.BytesToRead -gt 0) {
        $serial.DiscardInBuffer()
    }
    $serial.WriteLine($State)
    $serial.BaseStream.Flush()
}
finally {
    if ($serial.IsOpen) {
        $serial.Close()
    }
    $serial.Dispose()
}
