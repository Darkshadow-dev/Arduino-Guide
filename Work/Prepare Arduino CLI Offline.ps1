$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = if (Test-Path -LiteralPath (Join-Path $scriptDir "Work\GSE\server.py")) { $scriptDir } else { Split-Path -Parent $scriptDir }
$runtime = Join-Path $root "Services\Runtime"
$binDir = Join-Path $runtime "bin"
$cli = Join-Path $binDir "arduino-cli.exe"
$setupDir = Join-Path $runtime "cli-setup"
$archive = Join-Path $setupDir "arduino-cli-windows-x64.zip"
$espIndex = "https://espressif.github.io/arduino-esp32/package_esp32_index.json"

try {
    New-Item -ItemType Directory -Force -Path $binDir, $setupDir | Out-Null
    if (-not (Test-Path -LiteralPath $cli)) {
        Write-Host "Downloading Arduino CLI from the official Arduino download host. This step needs internet."
        Invoke-WebRequest -Uri "https://downloads.arduino.cc/arduino-cli/arduino-cli_latest_Windows_64bit.zip" -OutFile $archive
        Expand-Archive -LiteralPath $archive -DestinationPath $binDir -Force
    }
    if (-not (Test-Path -LiteralPath $cli)) { throw "arduino-cli.exe was not found in the official archive." }

    $env:ARDUINO_CLI = $cli
    $env:ARDUINO_DIRECTORIES_DATA = Join-Path $runtime "arduino-data"
    $env:ARDUINO_DIRECTORIES_USER = $env:ARDUINO_DIRECTORIES_DATA
    New-Item -ItemType Directory -Force -Path $env:ARDUINO_DIRECTORIES_DATA | Out-Null
    & $cli core update-index --additional-urls $espIndex
    if ($LASTEXITCODE -ne 0) { throw "Arduino CLI could not update its board index." }
    & $cli core install arduino:avr
    if ($LASTEXITCODE -ne 0) { throw "The Arduino AVR board support did not install." }
    & $cli core install esp32:esp32@3.3.5 --additional-urls $espIndex
    if ($LASTEXITCODE -ne 0) { throw "The ESP32 board support did not install." }
    & $cli lib update-index
    if ($LASTEXITCODE -ne 0) { throw "Arduino CLI could not update its library index." }
    foreach ($library in @("Servo", "ESP32Servo@3.0.9", "EspSoftwareSerial@8.1.0", "Adafruit BusIO", "Adafruit GFX Library", "Adafruit SSD1306", "DHT sensor library")) {
        & $cli lib install $library
        if ($LASTEXITCODE -ne 0) { throw "Library installation failed: $library" }
    }
    Write-Host "The local Uno and ESP32 compiler toolchains are prepared. Compile and USB upload can now use this computer without the Render service." -ForegroundColor Green
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host "This setup needs internet once. Keep the Arduino CLI license file next to the downloaded executable."
    Read-Host "Press Enter to close"
    exit 1
}
