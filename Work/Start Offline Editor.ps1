$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
if (Test-Path -LiteralPath (Join-Path $scriptDir "Work\GSE\server.py")) {
    $root = $scriptDir
    $workRoot = Join-Path $root "Work"
} elseif (Test-Path -LiteralPath (Join-Path $scriptDir "GSE\server.py")) {
    $workRoot = $scriptDir
    $root = Split-Path -Parent $workRoot
} else {
    throw "Could not locate Work/GSE/server.py beside the offline editor launcher."
}
$runtime = Join-Path $root "Services\Runtime\offline-runtime"
$venvPython = Join-Path $runtime "Scripts\python.exe"
$wheelhouse = Join-Path $runtime "wheels"
$statePath = Join-Path $runtime "services.json"
$webPort = 3581
$apiUrl = "http://127.0.0.1:5000/health"

function Show-ErrorAndExit([string]$message) {
    Write-Host $message -ForegroundColor Red
    Read-Host "Press Enter to close"
    exit 1
}

if (-not (Test-Path -LiteralPath $venvPython)) {
    $bootstrap = Get-Command python.exe -ErrorAction SilentlyContinue
    $bootstrapArgs = @()
    if (-not $bootstrap) {
        $bootstrap = Get-Command py.exe -ErrorAction SilentlyContinue
        $bootstrapArgs = @("-3")
    }
    if (-not $bootstrap) {
        Show-ErrorAndExit "Install Python 3.10 to 3.14 for Windows x64, then start this editor again."
    }
    $versionText = & $bootstrap.Source @bootstrapArgs -c "import struct,sys; print(f'{sys.version_info.major}.{sys.version_info.minor}:{struct.calcsize(chr(80))*8}')"
    if ($LASTEXITCODE -ne 0 -or $versionText -notmatch "^3\.(10|11|12|13|14):64$") {
        Show-ErrorAndExit "This bundle needs 64-bit Python 3.10 to 3.14."
    }
    New-Item -ItemType Directory -Force -Path $runtime | Out-Null
    & $bootstrap.Source @bootstrapArgs -m venv $runtime
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $venvPython)) {
        Show-ErrorAndExit "Python could not create the private runtime folder. Check that Python's venv support is installed."
    }
    $requirements = Join-Path $root "requirements.txt"
    if (-not (Test-Path -LiteralPath $requirements)) { $requirements = Join-Path $workRoot "GSE\requirements.txt" }
    & $venvPython -m pip install --disable-pip-version-check --no-index --find-links $wheelhouse -r $requirements
    if ($LASTEXITCODE -ne 0) {
        Show-ErrorAndExit "The offline Python packages could not be installed. Confirm the offline-runtime\wheels folder is intact."
    }
}

if (Test-Path -LiteralPath $statePath) {
    try {
        $oldState = Get-Content -Raw -LiteralPath $statePath | ConvertFrom-Json
        $alive = @($oldState.processes | Where-Object {
            $process = Get-Process -Id ([int]$_.id) -ErrorAction SilentlyContinue
            if (-not $process) { return $false }
            try {
                [System.IO.Path]::GetFullPath($process.Path) -eq [System.IO.Path]::GetFullPath([string]$_.path) -and
                    $process.StartTime.ToUniversalTime().Ticks -eq [long]$_.startedTicks
            } catch { return $false }
        })
        if ($alive.Count -eq 2) {
            Start-Process "http://127.0.0.1:$webPort/Work/Arduino%20Code.html"
            exit 0
        }
    } catch { }
}

foreach ($port in @($webPort, 5000)) {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
    try { $listener.Start() }
    catch { Show-ErrorAndExit "Port $port is already in use. Close the other local guide server and retry." }
    finally { $listener.Stop() }
}

$logDir = Join-Path $runtime "logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$env:ARDUINO_DIRECTORIES_DATA = Join-Path $root "Services\Runtime\arduino-data"
$env:ARDUINO_DIRECTORIES_USER = $env:ARDUINO_DIRECTORIES_DATA
$env:GSE_HOST = "127.0.0.1"
$localCli = Join-Path $root "Services\Runtime\bin\arduino-cli.exe"
if (Test-Path -LiteralPath $localCli) { $env:ARDUINO_CLI = $localCli }

$processes = @()
$static = Start-Process -FilePath $venvPython -ArgumentList @("-m", "http.server", "$webPort", "--bind", "127.0.0.1") -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir "static.out.log") -RedirectStandardError (Join-Path $logDir "static.err.log")
$processes += [pscustomobject]@{ id = $static.Id; path = $venvPython; startedTicks = $static.StartTime.ToUniversalTime().Ticks }
$api = Start-Process -FilePath $venvPython -ArgumentList @((Join-Path $workRoot "GSE\server.py")) -WorkingDirectory $root -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir "gse.out.log") -RedirectStandardError (Join-Path $logDir "gse.err.log")
$processes += [pscustomobject]@{ id = $api.Id; path = $venvPython; startedTicks = $api.StartTime.ToUniversalTime().Ticks }
@{ processes = $processes } | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $statePath -Encoding utf8

$ready = $false
for ($attempt = 0; $attempt -lt 20; $attempt++) {
    Start-Sleep -Milliseconds 300
    try {
        $health = Invoke-RestMethod -Uri $apiUrl -TimeoutSec 2
        if ($health) { $ready = $true; break }
    } catch { }
}
if (-not $ready) {
    Write-Host "The local GSE API did not start. See $logDir for details." -ForegroundColor Red
    Start-Process "http://127.0.0.1:$webPort/Work/Arduino%20Code.html"
    Read-Host "Press Enter to close"
    exit 1
}

Start-Process "http://127.0.0.1:$webPort/Work/Arduino%20Code.html"
Write-Host "Arduino Guide is running locally at http://127.0.0.1:$webPort/Work/Arduino%20Code.html" -ForegroundColor Green
Write-Host "GSE API: http://127.0.0.1:5000. Use Stop Offline Editor.cmd to close these two local services."
