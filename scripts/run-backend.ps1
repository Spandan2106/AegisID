$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot

Set-Location (Join-Path $Root 'backend\backend')
& .\mvnw.cmd spring-boot:run
exit $LASTEXITCODE
