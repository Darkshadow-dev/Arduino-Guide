from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import subprocess
import os
import json
import secrets
import shutil
import threading
import time
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import GSE

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": [
    r"^https?://localhost(?::\d+)?$",
    r"^https?://127\.0\.0\.1(?::\d+)?$",
    "https://darkshadow-dev.github.io",
]}})

# Keep long Arduino builds outside the HTTP request lifetime.
compile_pool = ThreadPoolExecutor(max_workers=1, thread_name_prefix="arduino-build")
compile_jobs = {}
compile_jobs_lock = threading.Lock()


@app.post("/compile-jobs")
def start_compile_job():
    data = request.get_json(silent=True) or {}
    if not isinstance(data, dict):
        return jsonify(error="Invalid compile request."), 400
    if not isinstance(data.get("code"), str) or not data["code"].strip():
        return jsonify(error="No Arduino source code provided."), 400
    if data.get("board", "arduino:avr:uno") not in ("arduino:avr:uno", "esp32:esp32:esp32"):
        return jsonify(error="Unsupported board."), 400
    request_id = data.get("request_id")
    if request_id is not None and (not isinstance(request_id, str) or not request_id or len(request_id) > 128):
        return jsonify(error="Invalid build request ID."), 400
    host = request.url_root
    job_id = secrets.token_urlsafe(18)
    now = time.time()
    with compile_jobs_lock:
        if request_id:
            for existing_id, existing in compile_jobs.items():
                if existing.get("request_id") == request_id:
                    return jsonify(job_id=existing_id, status=existing["status"]), 202
        for key in list(compile_jobs):
            job = compile_jobs[key]
            if job["status"] in ("done", "error") and now - job["created"] > 1800:
                del compile_jobs[key]
        if sum(job["status"] in ("queued", "running") for job in compile_jobs.values()) >= 8:
            return jsonify(error="The compiler queue is full. Please try again later."), 503
        compile_jobs[job_id] = {"status": "queued", "created": now, "request_id": request_id}

    def run_job():
        with compile_jobs_lock:
            compile_jobs[job_id]["status"] = "running"
        try:
            with app.test_request_context("/compile", method="POST", json=data, base_url=host):
                response = app.make_response(compile_code())
                result = response.get_json() or {"success": False, "output": "Empty compiler response."}
            with compile_jobs_lock:
                compile_jobs[job_id].update(status="done", result=result)
        except Exception as error:
            with compile_jobs_lock:
                compile_jobs[job_id].update(status="error", result={"success": False, "output": str(error)})

    compile_pool.submit(run_job)
    return jsonify(job_id=job_id, status="queued"), 202


@app.get("/compile-jobs/<job_id>")
def get_compile_job(job_id):
    with compile_jobs_lock:
        job = compile_jobs.get(job_id)
        if job is None:
            return jsonify(error="Build job expired or the compiler service restarted."), 404
        return jsonify(status=job["status"], result=job.get("result"))

# ============================================================
# ARDUINO CLI CONFIG
# ============================================================

APP_DIR = os.path.dirname(os.path.abspath(__file__))
# Keep source-checkout runtime data in the guide-level Services folder. The
# small standalone GSE API ZIP has no guide parent, so it stores runtime beside
# server.py instead.
PROJECT_ROOT_CANDIDATE = os.path.abspath(os.path.join(APP_DIR, "..", ".."))
PROJECT_ROOT = PROJECT_ROOT_CANDIDATE if os.path.isdir(os.path.join(PROJECT_ROOT_CANDIDATE, "Services")) else APP_DIR
LOCAL_RUNTIME = os.path.join(PROJECT_ROOT, "Services", "Runtime")
ARDUINO_DATA_DIR = os.environ.get("ARDUINO_DATA_DIR") or os.environ.get("ARDUINO_DIRECTORIES_DATA") or os.path.join(LOCAL_RUNTIME, "arduino-data")
LOCAL_BIN = os.path.join(LOCAL_RUNTIME, "bin")
CLI_CANDIDATES = [
    os.environ.get("ARDUINO_CLI"),
    os.path.join(LOCAL_BIN, "arduino-cli"),
    os.path.join(LOCAL_BIN, "arduino-cli.exe"),
    shutil.which("arduino-cli"),
    shutil.which("arduino-cli.exe"),
]
CLI = next((candidate for candidate in CLI_CANDIDATES if candidate and (os.path.isfile(candidate) or shutil.which(candidate))), "arduino-cli")
os.environ["ARDUINO_DATA_DIR"] = ARDUINO_DATA_DIR
os.environ["ARDUINO_DIRECTORIES_DATA"] = ARDUINO_DATA_DIR
os.environ["ARDUINO_DIRECTORIES_USER"] = os.environ.get("ARDUINO_DIRECTORIES_USER", ARDUINO_DATA_DIR)
os.environ["PATH"] = LOCAL_BIN + os.pathsep + os.environ.get("PATH", "")

# ============================================================
# DIRECTORIES
# ============================================================

BASE = os.path.join(LOCAL_RUNTIME, "sketches")
os.makedirs(BASE, exist_ok=True)

GSE_BASE = os.path.join(LOCAL_RUNTIME, "gse")
os.makedirs(GSE_BASE, exist_ok=True)

HEX_BASE = os.path.join(LOCAL_RUNTIME, "hex")
os.makedirs(HEX_BASE, exist_ok=True)

# ============================================================
# SIMULATOR
# ============================================================

SIMULATOR_URL = (
    "https://darkshadow-dev.github.io/"
    "Arduino-Guide/Work/Arduino%20Uno.html"
)

# ============================================================
# COMMAND RUNNER
# ============================================================
def run_cmd(cmd, timeout=180):
    try:
        env = os.environ.copy()

        env["ARDUINO_DATA_DIR"] = ARDUINO_DATA_DIR
        env["ARDUINO_DIRECTORIES_DATA"] = ARDUINO_DATA_DIR
        env["ARDUINO_DIRECTORIES_USER"] = os.environ.get("ARDUINO_DIRECTORIES_USER", ARDUINO_DATA_DIR)

        env["PATH"] = LOCAL_BIN + os.pathsep + env.get("PATH", "")

        library_path = os.path.join(
            ARDUINO_DATA_DIR,
            "libraries"
        )

        env["ARDUINO_LIBRARY_ENABLE_UNSAFE_INSTALL"] = "true"

        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            env=env,
            timeout=timeout
        )

        return {
            "success": result.returncode == 0,
            "output": result.stdout + result.stderr
        }

    except subprocess.TimeoutExpired:
        return {"success": False, "output": f"Arduino CLI command timed out after {timeout} seconds."}
    except Exception as e:
        return {
            "success": False,
            "output": str(e)
        }

# ============================================================
# NAME SANITIZER
# ============================================================

def clean_name(name):
    name = "".join(
        c for c in name
        if c.isalnum() or c in ("_", "-")
    ).strip()

    if not name:
        name = "project"

    return name

# ============================================================
# COMPILE
# ============================================================

@app.route("/compile", methods=["POST"])
def compile_code():
    data = request.json or {}

    code = data.get("code", "")
    name = clean_name(data.get("name", "project"))
    board = data.get("board", "arduino:avr:uno")
    if board not in ("arduino:avr:uno", "esp32:esp32:esp32"):
        return jsonify({"success": False, "output": "Unsupported board: " + str(board), "hex_url": None}), 400

    files = data.get("files")
    source_files = []
    if files is not None:
        if not isinstance(files, list) or len(files) > 48:
            return jsonify({"success": False, "output": "The project can compile up to 48 source files.", "hex_url": None}), 400
        seen = set()
        total_bytes = 0
        for item in files:
            if not isinstance(item, dict) or not isinstance(item.get("name"), str) or not isinstance(item.get("code"), str):
                return jsonify({"success": False, "output": "Every source file needs a name and text content.", "hex_url": None}), 400
            filename = item["name"]
            if os.path.basename(filename) != filename or not re.fullmatch(r"[A-Za-z0-9_-][A-Za-z0-9_.-]{0,78}\.(?:ino|cpp|h|hpp|c)", filename, re.IGNORECASE):
                return jsonify({"success": False, "output": "Unsafe or unsupported source filename: " + filename, "hex_url": None}), 400
            folded = filename.casefold()
            if folded in seen:
                return jsonify({"success": False, "output": "Duplicate source filename: " + filename, "hex_url": None}), 400
            seen.add(folded)
            total_bytes += len(item["code"].encode("utf-8"))
            source_files.append((filename, item["code"]))
        if total_bytes > 1_000_000:
            return jsonify({"success": False, "output": "The project source files exceed the 1 MB compile limit.", "hex_url": None}), 413
        if not any(filename.lower().endswith(".ino") and contents.strip() for filename, contents in source_files):
            return jsonify({"success": False, "output": "The project needs at least one non-empty .ino sketch file.", "hex_url": None}), 400

    if (not isinstance(code, str) or not code.strip()) and not source_files:
        return jsonify({
            "success": False,
            "output": "No Arduino source code provided.",
            "hex_url": None
        }), 400

    # --------------------------------------------------------
    # Show installed libraries for debugging.
    # --------------------------------------------------------

    library_check = run_cmd([
        CLI,
        "lib",
        "list"
    ])

    # --------------------------------------------------------
    # Create project directory.
    # --------------------------------------------------------

    build_id = secrets.token_urlsafe(12)
    project_path = os.path.join(BASE, name + "-" + build_id.replace("-", "").replace("_", "")[:12])
    os.makedirs(project_path, exist_ok=True)

    ino_path = os.path.join(
        project_path,
        f"{name}.ino"
    )

    if source_files:
        ino_code = "\n\n".join(contents for filename, contents in source_files if filename.lower().endswith(".ino"))
        with open(ino_path, "w", encoding="utf-8") as f:
            f.write(ino_code)
        for filename, contents in source_files:
            if filename.lower().endswith(".ino"):
                continue
            with open(os.path.join(project_path, filename), "w", encoding="utf-8") as f:
                f.write(contents)
    else:
        with open(ino_path, "w", encoding="utf-8") as f:
            f.write(code)

    # --------------------------------------------------------
    # Create unique build directory.
    # --------------------------------------------------------

    build_path = os.path.join(
        project_path,
        "build",
        build_id
    )

    os.makedirs(build_path, exist_ok=True)

    # --------------------------------------------------------
    # Compile with explicit Arduino data/library directory.
    # --------------------------------------------------------
    library_directory = os.path.join(
        ARDUINO_DATA_DIR,
        "libraries"
    )

    print("=== ARDUINO LIBRARY DIRECTORY ===")
    print(library_directory)

    if os.path.isdir(library_directory):

        for item in os.listdir(library_directory):
            print("LIBRARY:", item)

    else:

        print("LIBRARY DIRECTORY DOES NOT EXIST")

    print("=== END LIBRARY DIRECTORY ===")
    result = run_cmd([

        CLI,
        "compile",
        "--fqbn",
        board,
        "--libraries",
        os.path.join(
            ARDUINO_DATA_DIR,
            "libraries"
        ),
        "--output-dir",
        build_path,
        project_path
    ], timeout=600)

    # --------------------------------------------------------
    # If compilation failed, return immediately.
    # --------------------------------------------------------

    if not result["success"]:
        compile_output = result["output"]
        if "Servo.h" in compile_output and (
            "No such file" in compile_output
            or "fatal error" in compile_output.lower()
        ):
            compile_output += (
                "\n\nServo support is provided by the Arduino AVR core for the Uno. "
                "Install or refresh that core with `arduino-cli core install arduino:avr`, "
                "then confirm it appears in `arduino-cli core list`. The simulator's "
                "Servo shim does not replace the library needed for a hardware build."
            )
        if "platform not installed" in compile_output.lower() or "platform 'esp32:esp32' not found" in compile_output.lower():
            core_id = "esp32:esp32" if board.startswith("esp32:") else "arduino:avr"
            install_hint = (
                "arduino-cli core install esp32:esp32@3.3.5 --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json"
                if core_id == "esp32:esp32" else "arduino-cli core install arduino:avr"
            )
            compile_output += (
                f"\n\nThe build service is missing {core_id} board support. "
                f"Check the Render build log for the core-install step. To install it locally, run: {install_hint}"
            )
        return jsonify({
            "success": False,
            "output": compile_output,
            "libraries": library_check["output"],
            "hex_url": None
        })

    # --------------------------------------------------------
    # Find generated HEX file.
    # --------------------------------------------------------

    extension = ".bin" if board == "esp32:esp32:esp32" else ".hex"
    artifact_path = None

    for root, _, files in os.walk(build_path):
        for filename in files:
            if filename.lower().endswith(extension) and not filename.lower().endswith((".bootloader.bin", ".partitions.bin", ".merged.bin")):
                artifact_path = os.path.join(
                    root,
                    filename
                )
                break

        if artifact_path:
            break

    # --------------------------------------------------------
    # No HEX found.
    # --------------------------------------------------------

    if not artifact_path:
        return jsonify({
            "success": False,
            "output": (
                result["output"]
                + "\n\nCompilation succeeded, "
                f"but no {extension} file was found."
            ),
            "libraries": library_check["output"],
            "hex_url": None
        })

    # --------------------------------------------------------
    # Move/copy HEX into a public-token directory.
    # --------------------------------------------------------

    hex_token = secrets.token_urlsafe(24)

    public_hex_path = os.path.join(
        HEX_BASE,
        hex_token + extension
    )

    with open(artifact_path, "rb") as source:
        with open(public_hex_path, "wb") as destination:
            destination.write(source.read())

    # --------------------------------------------------------
    # Public download URL.
    # --------------------------------------------------------

    hex_url = request.host_url.rstrip("/") + "/download-hex/" + hex_token

    return jsonify({
        "success": True,
        "output": result["output"],
        "libraries": library_check["output"],
        "artifact_type": extension[1:].upper(),
        "hex_url": hex_url
    })

# ============================================================
# CREATE GSE
# ============================================================

@app.route("/create", methods=["POST"])
def create_gse():
    data = request.json or {}

    code = data.get("code", "")

    if not code.strip():
        return jsonify({
            "success": False,
            "error": "No Arduino source code provided."
        }), 400

    board = data.get(
        "board",
        "arduino:avr:uno"
    )

    # The educational simulator supports an Uno and a basic ESP32 profile.
    if board not in ("arduino:avr:uno", "esp32:esp32:esp32"):
        return jsonify({
            "success": False,
            "error": (
                f"Unsupported GSE board: {board}"
            )
        }), 400

    try:
        # IMPORTANT:
        # GSE is independent of Arduino CLI/libraries.
        executable = GSE.compile_gse(
            code,
            board
        )

        token = secrets.token_urlsafe(16)

        path = os.path.join(
            GSE_BASE,
            token + ".json"
        )

        with open(
            path,
            "w",
            encoding="utf-8"
        ) as f:
            json.dump(
                executable,
                f,
                indent=2
            )

        return jsonify({
            "success": True,
            "token": token,
            "url": (
                SIMULATOR_URL
                + "?gse="
                + token
            )
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

# ============================================================
# PORTS
# ============================================================

@app.route("/ports", methods=["GET"])
def ports():
    try:
        result = run_cmd([
            CLI,
            "board",
            "list",
            "--format",
            "json"
        ])

        if not result["success"]:
            return jsonify({
                "success": True,
                "ports": []
            })

        data = json.loads(
            result["output"]
        )

        out = []

        for b in data:
            matching = b.get(
                "matchingBoards",
                []
            )

            fqbn = ""

            if matching:
                fqbn = matching[0].get(
                    "fqbn",
                    ""
                )

            out.append({
                "port": b.get(
                    "address"
                ),
                "board": (
                    b.get("boardName")
                    or b.get("name")
                ),
                "fqbn": fqbn
            })

        return jsonify({
            "success": True,
            "ports": out
        })

    except Exception:
        return jsonify({
            "success": True,
            "ports": []
        })

# ============================================================
# UPLOAD
# ============================================================

@app.route("/upload", methods=["POST"])
def upload():
    data = request.json or {}

    port = data.get("port")

    board = data.get(
        "board",
        "arduino:avr:uno"
    )

    name = clean_name(
        data.get(
            "name",
            "project"
        )
    )

    project_path = os.path.join(
        BASE,
        name
    )

    if not port:
        return jsonify({
            "success": False,
            "output": "No port selected"
        }), 400

    if not os.path.exists(project_path):
        return jsonify({
            "success": False,
            "output": (
                "Project does not exist. "
                "Compile it first."
            )
        }), 404

    result = run_cmd([
        CLI,
        "upload",
        "-p",
        port,
        "--fqbn",
        board,
        project_path
    ])

    return jsonify(result)

# ============================================================
# DOWNLOAD HEX
# ============================================================

@app.route(
    "/download-hex/<token>",
    methods=["GET"]
)
def download_hex(token):
    # Only allow URL-safe token characters.
    if (
        not token
        or "/" in token
        or "\\" in token
        or ".." in token
    ):
        return jsonify({
            "error": "Invalid HEX token."
        }), 400

    extension = next((ext for ext in (".hex", ".bin") if os.path.isfile(os.path.join(HEX_BASE, token + ext))), None)
    path = os.path.join(HEX_BASE, token + extension) if extension else ""

    if not os.path.isfile(path):
        return jsonify({
            "error": "Compiled file not found."
        }), 404

    return send_file(
        path,
        as_attachment=True,
        download_name="Arduino" + extension,
        mimetype="application/octet-stream"
    )

# ============================================================
# DOWNLOAD EXE
# ============================================================

@app.route("/download-exe")
def download_exe():
    return jsonify({
        "url": (
            "https://github.com/"
            "Darkshadow-dev/"
            "Arduino-Guide/"
            "releases/download/"
            "Arduino/"
            "uploader.zip"
        )
    })

# ============================================================
# SESSION
# ============================================================

@app.route("/health", methods=["GET"])
def health():
    cli_ok = os.path.isfile(CLI) or shutil.which(CLI) is not None
    core_check_ok = False
    installed_cores = []
    if cli_ok:
        core_result = run_cmd([CLI, "core", "list"], timeout=20)
        core_check_ok = core_result["success"]
        if core_check_ok:
            for line in core_result["output"].splitlines():
                fields = line.split()
                if fields and fields[0] in ("arduino:avr", "esp32:esp32") and fields[0] not in installed_cores:
                    installed_cores.append(fields[0])
    return jsonify({
        "success": True,
        "status": "ok",
        "arduino_cli_available": bool(cli_ok),
        "core_check_ok": core_check_ok,
        "installed_cores": installed_cores,
        "gse_available": hasattr(GSE, "compile_gse")
    })

@app.route("/session")
def session():
    return jsonify({
        "status": "ok"
    })

# ============================================================
# GET GSE
# ============================================================

@app.route(
    "/gse/<token>",
    methods=["GET"]
)
def get_gse(token):
    if (
        not token
        or "/" in token
        or "\\" in token
        or ".." in token
    ):
        return jsonify({
            "success": False,
            "error": "Invalid GSE token."
        }), 400

    path = os.path.join(
        GSE_BASE,
        token + ".json"
    )

    if not os.path.isfile(path):
        return jsonify({
            "success": False,
            "error": "GSE not found."
        }), 404

    try:
        with open(
            path,
            "r",
            encoding="utf-8"
        ) as f:
            executable = json.load(f)

        return jsonify({
            "success": True,
            "executable": executable
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

# ============================================================
# START SERVER
# ============================================================

if __name__ == "__main__":
    port = int(
        os.environ.get(
            "PORT",
            5000
        )
    )

    app.run(
        host=os.environ.get("GSE_HOST", "0.0.0.0" if os.environ.get("PORT") else "127.0.0.1"),
        port=port,
        debug=False
    )

