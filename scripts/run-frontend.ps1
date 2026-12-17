$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root
& npm.cmd run dev
exit $LASTEXITCODE
