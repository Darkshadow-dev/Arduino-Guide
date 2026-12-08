# Arduino Guide — simulator, GSE and compiler API

This folder contains the Arduino Code editor page, Arduino Uno simulator, and simulator/compiler API.

## The two execution paths

- **Compile** (`POST /compile`) uses the real Arduino CLI toolchain. A successful build must produce an actual `.hex` file; library/compiler errors are returned to the editor.
- **Run Simulator** (`POST /create`) translates the supported Arduino sketch subset into GSE instructions. The simulator loads the returned token from `GET /gse/<token>` and executes those instructions against the browser components.

GSE is not a full C++ compiler. Arduino CLI remains the authority for whether a sketch is valid Arduino C++ and whether its libraries compile. The simulator can only execute syntax and APIs represented in GSE and the browser runtime.

## Local Windows testing

1. Install Python 3.10 or newer.
2. Install Arduino CLI and ensure `arduino-cli.exe` is on `PATH`, or set `ARDUINO_CLI` to its full path.
3. Open a terminal in this folder and run `python -m pip install -r requirements.txt`.
4. Start the API in one terminal with `python server.py`, or double-click `Start GSE API.cmd` (API is `http://127.0.0.1:5000`).
5. In a second terminal, run `python -m http.server 8000`.
6. Open `http://127.0.0.1:8000/Arduino%20Code.html`.

The editor and simulator automatically use the local API when the page is opened on `localhost` or `127.0.0.1`. On the published GitHub Pages site they use `https://arduino-guide-6.onrender.com`.

Before the first real compile on a local machine, install the Uno AVR core and libraries in Arduino CLI:

```text
arduino-cli core update-index
arduino-cli core install arduino:avr
arduino-cli lib update-index
arduino-cli lib install Servo
arduino-cli lib install "Adafruit BusIO"
arduino-cli lib install "Adafruit GFX Library"
arduino-cli lib install "Adafruit SSD1306"
```

## Offline Workspace and exports

Run the guide through HTTPS or localhost so the browser can use its service worker. Click the Workspace button and wait for every listed file to save; the guide pages, local editor, code blocks, styles, scripts, learning images, bundled 3D renderer and Uno/breadboard models will then be available from the browser cache. For GitHub Pages branch deployments, keep a root `.nojekyll` marker and publish every file in `offline-manifest.json`, including the underscore-prefixed `__offline_export__` directory. Community, cloud compilation, the online simulator, and challenge submissions need an internet connection.

On the Feedback page, select chapters and create a PDF, Word document or plain text export. Workspace also caches the PDF and Word export libraries while online, so those formats remain available after offline preparation. Plain text export does not need an export library. Interactive editor, simulator, 3D and Community content is excluded from guide exports.

## Render deployment

- Build command: `bash build.sh`
- Start command: `python server.py`
- Health check: `/health`

The build script installs Arduino CLI, the AVR core, Servo, and the Adafruit SSD1306 dependencies. If a Servo build reports a missing `Servo.h`, rerun `arduino-cli core install arduino:avr` and `arduino-cli lib install Servo` in the same CLI data directory used by the API. If the API hostname changes, update the API constants in `Arduino Code.html` and `Arduino Uno.html`.

## Simulator component support

The current GSE/runtime supports common digital and PWM LED output, push/toggle input (including `INPUT_PULLUP`), serial output, `SoftwareSerial` TX in the Serial Monitor (RX is an empty input), delays, common control flow, numeric casts/suffixes and bitwise expressions, Servo `attach`/`write`/`writeMicroseconds`/`detach`/`read`/`attached`, EEPROM read/write/update/put/get, Wire/SPI initialization, and common Adafruit SSD1306-style OLED operations: initialization, clear, text, pixels, lines, rectangles, circles and basic display settings. The 4-pin and 16-pin OLED components keep separate framebuffers; I2C/first display objects map to the 4-pin panel, while SPI or a second display object maps to the 16-pin panel. Hardware scrolling is reported but not animated. GSE reports included headers that it cannot emulate; unsupported C++ constructs and APIs must use **Compile** for real compiler validation and may still need a dedicated GSE implementation before they can run in the simulator.

The simulator is an educational model, not cycle-accurate hardware emulation. Cloud-hosted `/ports` and `/upload` cannot access a USB Arduino plugged into a user's own computer; use a local API for physical USB upload.
