# Arduino Guide — simulator, GSE and compiler API

This folder contains the Arduino Code editor page, Arduino Uno simulator, and simulator/compiler API.

## The two execution paths

- **Compile** (`POST /compile`) uses the real Arduino CLI toolchain. Uno builds produce `.hex` files and ESP32 builds produce application `.bin` files. Library and compiler errors are returned to the editor.
- **Run Simulator** (`POST /create`) translates the supported Arduino sketch subset into GSE instructions. The simulator loads the returned token from `GET /gse/<token>` and executes those instructions against the browser components.

GSE is not a full C++ compiler. Arduino CLI remains the authority for whether a sketch is valid Arduino C++ and whether its libraries compile. The simulator can only execute syntax and APIs represented in GSE and the browser runtime.

## Local Windows testing

1. Install Python 3.10 or newer.
2. Install Arduino CLI and ensure `arduino-cli.exe` is on `PATH`, or set `ARDUINO_CLI` to its full path.
3. Open a terminal in this folder and run `python -m pip install -r requirements.txt`.
4. Start the API in one terminal with `python server.py`, or double-click `Start GSE API.cmd` (API is `http://127.0.0.1:5000`).
5. In a second terminal, run `python -m http.server 8000`.
6. Open `http://127.0.0.1:8000/Arduino%20Code.html`.

The editor, simulator, workbenches and quiz use the shared endpoint map in `js/gse-config.js`: local pages select `http://127.0.0.1:5000`, while the published site selects `https://arduino-guide-6.onrender.com`. See `GSE and Arduino CLI.html` for API routes, source entry points and official download links.

Before the first real compile on Windows, install the cores and libraries in the same directory used by the API. Run these PowerShell commands from the guide folder.

```text
$env:ARDUINO_DIRECTORIES_DATA = Join-Path (Get-Location) '.arduino'
$env:ARDUINO_DIRECTORIES_USER = $env:ARDUINO_DIRECTORIES_DATA
$espIndex = 'https://espressif.github.io/arduino-esp32/package_esp32_index.json'
arduino-cli core update-index --additional-urls $espIndex
arduino-cli core install arduino:avr
arduino-cli core install esp32:esp32@3.3.5 --additional-urls $espIndex
arduino-cli lib update-index
arduino-cli lib install Servo
arduino-cli lib install "ESP32Servo@3.0.9"
arduino-cli lib install "EspSoftwareSerial@8.1.0"
arduino-cli lib install "Adafruit BusIO"
arduino-cli lib install "Adafruit GFX Library"
arduino-cli lib install "Adafruit SSD1306"
arduino-cli lib install "DHT sensor library"
```

## Offline Workspace and exports

Run the guide through HTTPS or localhost so the browser can use its service worker. Click the Workspace button and wait for every listed file to save; the guide pages, local editor, code blocks, styles, scripts, learning images, bundled 3D renderer and Uno/breadboard models will then be available from the browser cache. For GitHub Pages branch deployments, keep a root `.nojekyll` marker and publish every file in `offline-manifest.json`, including the underscore-prefixed `__offline_export__` directory. Community, cloud compilation, the online simulator, and challenge submissions need an internet connection.

On the Feedback page, select chapters and create a PDF, Word document or plain text export. Workspace also caches the PDF and Word export libraries while online, so those formats remain available after offline preparation. Plain text export does not need an export library. Interactive editor, simulator, 3D and Community content is excluded from guide exports.

## Render deployment

- Build command: `bash build.sh`
- Start command: `python server.py`
- Health check: `/health`

The build script installs Arduino CLI, the AVR and ESP32 cores, and the sketch libraries into the API's `.arduino` directory. Redeploy the Render service with `bash build.sh` after changing the script. If the API hostname changes, update `js/gse-config.js`.

## Simulator component support

The current GSE/runtime supports common digital and PWM LED output, push/toggle input (`INPUT_PULLUP` and ESP32-style `INPUT_PULLDOWN`), serial output and command input (`available`, `read`, `peek`, `parseInt`, `readString`, and `readStringUntil`), `SoftwareSerial` TX and two-board RX, delays, common control flow, numeric casts/suffixes and bitwise expressions, Servo `attach`/`write`/`writeMicroseconds`/`detach`/`read`/`attached`, EEPROM read/write/update/put/get, Wire/SPI initialization, and common Adafruit SSD1306-style OLED operations: initialization, clear, text, pixels, lines, rectangles, circles and basic display settings. The 4-pin and 16-pin OLED components keep separate framebuffers; I2C/first display objects map to the 4-pin panel, while SPI or a second display object maps to the 16-pin panel. Hardware scrolling is reported but not animated. GSE reports included headers that it cannot emulate; unsupported C++ constructs and APIs must use **Compile** for real compiler validation and may still need a dedicated GSE implementation before they can run in the simulator.

The simulator is an educational model, not cycle-accurate hardware emulation. Cloud-hosted `/ports` and `/upload` cannot access a USB Arduino plugged into a user's own computer; use a local API for physical USB upload.
