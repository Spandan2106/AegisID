$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot

$EnvFile = Join-Path $Root '.env.local'
Set-Location (Join-Path $Root 'backend\backend')
& .\mvnw.cmd spring-boot:run
exit $LASTEXITCODE
