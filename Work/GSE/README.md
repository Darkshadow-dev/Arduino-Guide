# GSE local API pack

This pack runs the Arduino Guide simulator API on Windows. It includes `server.py`, `GSE.py`, `requirements.txt`, and `Start GSE API.cmd`.

1. Install Python 3.10 or newer.
2. Extract the ZIP to a writable folder.
3. Open a terminal in that folder and run `py -3 -m pip install -r requirements.txt`.
4. Double-click `Start GSE API.cmd`.
5. The local API listens on `http://127.0.0.1:5000`.

The GSE simulator runs without Arduino CLI. To compile sketches, install the official [Arduino CLI](https://github.com/arduino/arduino-cli/releases), then install the matching board core and libraries. The guide's [Arduino CLI instructions](https://darkshadow-dev.github.io/Arduino-Guide/Guide/Learn/Arduino%20Tutorial.html#ide/cli-install) cover those steps.

The simulator is an educational model for the Arduino APIs implemented by GSE and the browser runtime. It is not a full C++ compiler or cycle-accurate board emulator.

In the full guide folder, regenerate this downloadable pack after changing its sources with `powershell -ExecutionPolicy Bypass -File .\Work\GSE\build-gse-server-pack.ps1`. Then rebuild the full offline editor archive with `powershell -ExecutionPolicy Bypass -File .\Work\build-offline-editor.ps1`.
