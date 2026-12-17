param([switch]$Quiet)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot

$EnvFile = Join-Path $Root '.env.local'
if (Test-Path -LiteralPath $EnvFile) {
  foreach ($line in Get-Content -LiteralPath $EnvFile) {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$' -and $Matches[1] -notmatch '^#') {
      $name = $Matches[1]
      $value = $Matches[2].Trim()
      if ($value.Length -ge 2 -and (($value[0] -eq '"' -and $value[$value.Length-1] -eq '"') -or ($value[0] -eq "'" -and $value[$value.Length-1] -eq "'"))) { $value = $value.Substring(1, $value.Length - 2) }
      [Environment]::SetEnvironmentVariable($name, $value, 'Process')
    }
  }
}

foreach ($command in @('java', 'node', 'npm')) {
  if (-not (Get-Command $command -ErrorAction SilentlyContinue)) { throw "Required command '$command' is missing from PATH." }
}
if (-not (Test-Path -LiteralPath (Join-Path $Root 'backend\backend\mvnw.cmd'))) { throw 'Maven wrapper is missing at backend\backend\mvnw.cmd.' }
if (-not (Test-Path -LiteralPath (Join-Path $Root 'node_modules\vite\bin\vite.js'))) { throw 'Frontend dependencies are missing. Run npm install from the repository root.' }

$javaVersion = (& java -version 2>&1 | Select-Object -First 1)
if ($javaVersion -notmatch '"(1[7-9]|[2-9][0-9])') { throw "Java 17 or newer is required. Detected: $javaVersion" }
if (-not $env:DB_PASSWORD) { throw 'DB_PASSWORD is not set. Configure it in .env.local.' }
if (-not $env:JWT_SECRET -or $env:JWT_SECRET -match '^replace-with-' ) { throw 'JWT_SECRET is not configured in .env.local.' }

$service = Get-Service -Name 'postgresql-x64-19' -ErrorAction SilentlyContinue
if (-not $service) { throw 'PostgreSQL service postgresql-x64-19 was not found.' }
if (-not $Quiet) {
  Write-Host "Java: $javaVersion"
  Write-Host "Node: $(& node --version); npm: $(& npm --version)"
  Write-Host "PostgreSQL service: $($service.Status)"
  Write-Host 'Required local variables are present (values hidden).'
}
