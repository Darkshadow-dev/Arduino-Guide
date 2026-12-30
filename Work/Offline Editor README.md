# Arduino Guide offline editor for Windows

This ZIP contains the guide pages, editor, simulator assets, local GSE API source, and offline Python wheels. Its top level has `Assets`, `Guide`, `Work`, and `Services` plus launch and documentation files. Guide pages and shared CSS/JavaScript live under `Guide`; learning images and wiring images live under root `Assets`; editor and simulator code lives under `Work`. `Private` legal drafts and protected code are not included.

## Start the editor

1. Extract the entire ZIP to a writable folder.
2. Install 64-bit Python 3.10, 3.11, 3.12, 3.13, or 3.14 before going offline. The bundle includes offline wheels for the GSE API's Python packages.
3. Double-click `Start Offline Editor.cmd` at the extracted ZIP root. In the source guide folder, use `Work/Start Offline Editor.cmd`. It creates a private Python environment from the included wheels, starts a local web server and GSE API, then opens `Work/Arduino Code.html`.
4. Use the Workspace button for the local offline state. The editor and GSE simulator use only the services at `127.0.0.1`.
5. When finished, double-click `Stop Offline Editor.cmd`.

The local editor and GSE simulator work without an internet connection after extraction and startup. Keep the extracted folder intact because the editor loads its pages, code, images, models, and local API from that folder. In a full guide checkout, rebuild the separate GSE API download with `Work/GSE/build-gse-server-pack.ps1` before rebuilding this full editor ZIP.

## Real Arduino compilation and USB upload

GSE simulation does not need Arduino CLI. Real compilation and USB upload need Arduino CLI, the AVR and ESP32 board cores, and the listed Arduino libraries. Run `Prepare Arduino CLI Offline.cmd` from the extracted ZIP root, or `Work/Prepare Arduino CLI Offline.cmd` from the source guide, once while connected to the internet. It downloads Arduino CLI from Arduino's official download host and installs the board packages and libraries into `Services/Runtime`. Those downloads can be large. After setup finishes, local compile and upload requests stay on this computer and can work offline.

## Data and file access

Sketches and local GSE/build files are stored in your browser profile and the extracted folder's `Services/Runtime` directory. Back up files you need. This is a Windows x64 convenience bundle, not a protected executable: HTML, CSS, JavaScript, sketches, and guide text delivered to a browser can be opened or copied. The ZIP excludes `Private`; it cannot keep source delivered to the browser secret.

The local API binds to `127.0.0.1` and accepts browser requests from localhost pages. It is not intended to be exposed to other computers on a network.
