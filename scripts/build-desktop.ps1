$ErrorActionPreference = 'Stop'
$desktopRoot = Join-Path $PSScriptRoot '../desktop'
Push-Location $desktopRoot
try {
    & npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw 'Desktop dependency installation failed.' }
    & npm.cmd test
    if ($LASTEXITCODE -ne 0) { throw 'Desktop verification failed.' }
    & npm.cmd run smoke
    if ($LASTEXITCODE -ne 0) { throw 'Desktop runtime verification failed.' }
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Desktop packaging failed.' }
    & npm.cmd run verify:release
    if ($LASTEXITCODE -ne 0) { throw 'Desktop update release verification failed.' }
    & npm.cmd run smoke:packaged
    if ($LASTEXITCODE -ne 0) { throw 'Packaged desktop updater import failed.' }
} finally { Pop-Location }
