#!/usr/bin/env bash
set -euo pipefail

# Render build command. Install Arduino CLI locally so the service doesn't
# depend on a preinstalled binary or write into a hard-coded system directory.
GSE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$GSE_DIR/../.." && pwd)"
RUNTIME_DIR="$ROOT/Services/Runtime"
BIN_DIR="$RUNTIME_DIR/bin"
DATA_DIR="${ARDUINO_DATA_DIR:-${ARDUINO_DIRECTORIES_DATA:-$RUNTIME_DIR/arduino-data}}"
mkdir -p "$BIN_DIR" "$DATA_DIR"
export PATH="$BIN_DIR:$PATH"
export ARDUINO_DATA_DIR="$DATA_DIR"
export ARDUINO_DIRECTORIES_DATA="$DATA_DIR"
export ARDUINO_DIRECTORIES_USER="$DATA_DIR"
ESP32_INDEX="https://espressif.github.io/arduino-esp32/package_esp32_index.json"

if ! command -v arduino-cli >/dev/null 2>&1; then
  curl -fsSL https://raw.githubusercontent.com/arduino/arduino-cli/master/install.sh | BINDIR="$BIN_DIR" sh -s 1.5.1
fi

arduino-cli core update-index --additional-urls "$ESP32_INDEX"

core_is_installed() {
  arduino-cli core list 2>/dev/null | awk -v package="$1" '$1 == package { found = 1 } END { exit !found }'
}

core_version_is_installed() {
  arduino-cli core list 2>/dev/null | awk -v package="$1" -v version="$2" '$1 == package && $2 == version { found = 1 } END { exit !found }'
}

if core_is_installed "arduino:avr"; then
  echo "Arduino AVR core is already installed."
else
  arduino-cli core install arduino:avr
fi

if core_version_is_installed "esp32:esp32" "3.3.5"; then
  echo "ESP32 core 3.3.5 is already installed."
else
  echo "Installing ESP32 core 3.3.5. A fresh build downloads the ESP32 compiler toolchains."
  arduino-cli core install esp32:esp32@3.3.5 --additional-urls "$ESP32_INDEX"
fi
arduino-cli lib update-index
arduino-cli lib install Servo
arduino-cli lib install "ESP32Servo@3.0.9"
arduino-cli lib install "EspSoftwareSerial@8.1.0"
arduino-cli lib install "Adafruit BusIO"
arduino-cli lib install "Adafruit GFX Library"
arduino-cli lib install "Adafruit SSD1306"
arduino-cli lib install "DHT sensor library"

printf '\nArduino CLI: '; arduino-cli version
printf '\nInstalled cores:\n'; arduino-cli core list
printf '\nInstalled libraries:\n'; arduino-cli lib list
printf '\nBuild environment ready.\n'
