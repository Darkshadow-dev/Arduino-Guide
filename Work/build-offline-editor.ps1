$ErrorActionPreference = "Stop"
$workRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent $workRoot
$wheelSource = Join-Path $root "Services\Build\.offline-build\wheelhouse-compat"
$manifestPath = Join-Path $root "offline-manifest.json"
$output = Join-Path $root "Guide\Extra\Downloads\Arduino-Guide-Offline-Editor.zip"
$buildRoot = Join-Path $root ("Services\Build\.offline-build\stage-" + [guid]::NewGuid().ToString("N"))
$stage = Join-Path $buildRoot "Arduino Guide Offline Editor"

function Get-PythonCommand {
    $found = Get-Command python.exe -ErrorAction SilentlyContinue
    if ($found) { return $found.Source }
    $found = Get-Command py.exe -ErrorAction SilentlyContinue
    if ($found) { return $found.Source }
    throw "Python 3.10 or newer is needed to prepare the offline wheelhouse."
}

try {
    $python = Get-PythonCommand
    if (-not (Get-ChildItem -LiteralPath $wheelSource -Filter *.whl -File -ErrorAction SilentlyContinue)) {
        New-Item -ItemType Directory -Force -Path $wheelSource | Out-Null
        foreach ($minor in 10..14) {
            $pythonVersion = "3.$minor"
            $abi = "cp3$minor"
            & $python -m pip download --disable-pip-version-check --only-binary=:all: --dest $wheelSource --platform win_amd64 --python-version $pythonVersion --implementation cp --abi $abi --abi abi3 --abi none -r (Join-Path $workRoot "GSE\requirements.txt")
            if ($LASTEXITCODE -ne 0) { throw "Could not download the offline runtime wheels for Python $pythonVersion." }
        }
    }

    $wheelFiles = @(Get-ChildItem -LiteralPath $wheelSource -Filter *.whl -File)
    if (-not $wheelFiles.Count) { throw "The offline GSE API wheelhouse is empty." }
    New-Item -ItemType Directory -Force -Path $stage | Out-Null
    $manifest = Get-Content -Raw -LiteralPath $manifestPath | ConvertFrom-Json
    $selfArchive = "Guide/Extra/Downloads/Arduino-Guide-Offline-Editor.zip"
    $manifestForBundle = @(
        foreach ($entry in $manifest) {
            $normalizedEntry = [uri]::UnescapeDataString(([string]$entry).Replace('\', '/'))
            if ($normalizedEntry.StartsWith("./")) { $normalizedEntry = $normalizedEntry.Substring(2) }
            if ($normalizedEntry -ne $selfArchive) { [string]$entry }
        }
    )
    foreach ($entry in $manifestForBundle) {
        $relative = [uri]::UnescapeDataString([string]$entry)
        if ($relative.StartsWith("./")) { $relative = $relative.Substring(2) }
        $relative = $relative.Replace('/', [System.IO.Path]::DirectorySeparatorChar)
        if ($relative -match '(^|[\\/])(Private|Protected|Restricted)([\\/]|$)' -or $relative -match '(^|[\\/])arduino_cli_test([\\/]|$)' -or $relative -match '(^|[\\/])\.arduino([\\/]|$)') {
            throw "The offline manifest contains a private or machine-local path: $relative"
        }
        $source = [System.IO.Path]::GetFullPath((Join-Path $root $relative))
        $rootPrefix = [System.IO.Path]::GetFullPath($root).TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
        if (-not $source.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) { throw "Manifest path escapes the guide folder: $relative" }
        if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw "Offline file is missing: $relative" }
        $destination = Join-Path $stage $relative
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $destination) | Out-Null
        Copy-Item -LiteralPath $source -Destination $destination -Force
    }

    $supportFiles = @(
        @{ Source = "GSE\requirements.txt"; Destination = "requirements.txt" },
        @{ Source = "Start Offline Editor.cmd"; Destination = "Start Offline Editor.cmd" },
        @{ Source = "Start Offline Editor.ps1"; Destination = "Start Offline Editor.ps1" },
        @{ Source = "Stop Offline Editor.cmd"; Destination = "Stop Offline Editor.cmd" },
        @{ Source = "Stop Offline Editor.ps1"; Destination = "Stop Offline Editor.ps1" },
        @{ Source = "Prepare Arduino CLI Offline.cmd"; Destination = "Prepare Arduino CLI Offline.cmd" },
        @{ Source = "Prepare Arduino CLI Offline.ps1"; Destination = "Prepare Arduino CLI Offline.ps1" },
        @{ Source = "Offline Editor README.md"; Destination = "Offline Editor README.md" }
    )
    foreach ($file in $supportFiles) {
        Copy-Item -LiteralPath (Join-Path $workRoot $file.Source) -Destination (Join-Path $stage $file.Destination) -Force
    }
    $stagedManifestPath = Join-Path $stage "offline-manifest.json"
    $stagedManifestJson = ConvertTo-Json -InputObject @($manifestForBundle) -Depth 4
    [System.IO.File]::WriteAllText($stagedManifestPath, $stagedManifestJson, [System.Text.UTF8Encoding]::new($false))

    $stagedHeaderPath = Join-Path $stage "Guide\Assets\components\header.html"
    $stagedHeader = Get-Content -Raw -LiteralPath $stagedHeaderPath
    $selfDownloadLink = '<a href="Guide/Extra/Downloads/Arduino-Guide-Offline-Editor.zip" download>Download full offline editor ZIP</a>'
    $stagedHeader = $stagedHeader.Replace($selfDownloadLink, '<span>This extracted folder is the full offline editor.</span>')
    Set-Content -LiteralPath $stagedHeaderPath -Value $stagedHeader -Encoding UTF8
    $stagedWheels = Join-Path $stage "Services\Runtime\offline-runtime\wheels"
    New-Item -ItemType Directory -Force -Path $stagedWheels | Out-Null
    foreach ($wheel in $wheelFiles) { Copy-Item -LiteralPath $wheel.FullName -Destination (Join-Path $stagedWheels $wheel.Name) -Force }

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $temporaryZip = Join-Path $buildRoot "Arduino-Guide-Offline-Editor.zip"
    [System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $temporaryZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $output) | Out-Null
    Move-Item -LiteralPath $temporaryZip -Destination $output -Force
    $archive = Get-Item -LiteralPath $output
    Write-Host "Created $($archive.FullName) ($([math]::Round($archive.Length / 1MB, 1)) MB)."
} finally {
    $safeBuildRoot = [System.IO.Path]::GetFullPath((Join-Path $root "Services\Build\.offline-build")) + [System.IO.Path]::DirectorySeparatorChar
    $resolvedBuildRoot = [System.IO.Path]::GetFullPath($buildRoot)
    if ($resolvedBuildRoot.StartsWith($safeBuildRoot, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $resolvedBuildRoot)) {
        Remove-Item -LiteralPath $resolvedBuildRoot -Recurse -Force
    }
}
