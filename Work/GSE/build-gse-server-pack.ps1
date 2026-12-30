$ErrorActionPreference = "Stop"
$source = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent (Split-Path -Parent $source)
$files = @(
    "server.py",
    "GSE.py",
    "requirements.txt",
    "Start GSE API.cmd",
    "README.md"
)
$output = Join-Path $root "Guide\Extra\Downloads\GSE-Local-API.zip"
$buildRoot = Join-Path $root ("Services\Build\.offline-build\gse-pack-" + [guid]::NewGuid().ToString("N"))
$stage = Join-Path $buildRoot "GSE Local API"

try {
    $missing = @($files | Where-Object { -not (Test-Path -LiteralPath (Join-Path $source $_) -PathType Leaf) })
    if ($missing.Count) { throw "Required GSE pack files are missing: $($missing -join ', ')" }

    New-Item -ItemType Directory -Force -Path $stage | Out-Null
    foreach ($file in $files) {
        Copy-Item -LiteralPath (Join-Path $source $file) -Destination (Join-Path $stage $file) -Force
    }

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $temporaryZip = Join-Path $buildRoot "GSE-Local-API.zip"
    [System.IO.Compression.ZipFile]::CreateFromDirectory(
        $stage,
        $temporaryZip,
        [System.IO.Compression.CompressionLevel]::Optimal,
        $false
    )

    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $output) | Out-Null
    Move-Item -LiteralPath $temporaryZip -Destination $output -Force
    $archive = Get-Item -LiteralPath $output
    Write-Host "Created $($archive.FullName) ($([math]::Round($archive.Length / 1KB, 1)) KB)."
}
finally {
    $safeBuildRoot = [System.IO.Path]::GetFullPath((Join-Path $root "Services\Build\.offline-build")) + [System.IO.Path]::DirectorySeparatorChar
    $resolvedBuildRoot = [System.IO.Path]::GetFullPath($buildRoot)
    if ($resolvedBuildRoot.StartsWith($safeBuildRoot, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $resolvedBuildRoot)) {
        Remove-Item -LiteralPath $resolvedBuildRoot -Recurse -Force
    }
}
