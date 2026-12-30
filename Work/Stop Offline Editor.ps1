$ErrorActionPreference = "Stop"
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = if (Test-Path -LiteralPath (Join-Path $scriptDir "Work\GSE\server.py")) { $scriptDir } else { Split-Path -Parent $scriptDir }
$statePath = Join-Path $root "Services\Runtime\offline-runtime\services.json"
if (-not (Test-Path -LiteralPath $statePath)) {
    Write-Host "No offline editor services are recorded as running."
    exit 0
}

$state = Get-Content -Raw -LiteralPath $statePath | ConvertFrom-Json
foreach ($entry in $state.processes) {
    $process = Get-Process -Id ([int]$entry.id) -ErrorAction SilentlyContinue
    if (-not $process) { continue }
    try {
        $samePath = [System.IO.Path]::GetFullPath($process.Path) -eq [System.IO.Path]::GetFullPath([string]$entry.path)
        $sameStart = $process.StartTime.ToUniversalTime().Ticks -eq [long]$entry.startedTicks
        if ($samePath -and $sameStart) { Stop-Process -Id $process.Id }
    } catch { }
}
Remove-Item -LiteralPath $statePath -Force
Write-Host "Stopped the local editor and GSE services."
