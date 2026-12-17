param([switch]$Blockchain)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$StateDir = Join-Path $Root '.aegisid'
$LogDir = Join-Path $StateDir 'logs'
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

. (Join-Path $PSScriptRoot 'check-environment.ps1') -Quiet
$service = Get-Service -Name 'postgresql-x64-19'
if ($service.Status -ne 'Running') {
  try { Start-Service -Name 'postgresql-x64-19' -ErrorAction Stop }
  catch { throw 'PostgreSQL is stopped and Windows did not permit starting its service. Run PowerShell as an administrator, start postgresql-x64-19, then retry.' }
}

$deadline = (Get-Date).AddSeconds(30)
while (-not (Test-NetConnection -ComputerName '127.0.0.1' -Port 5432 -InformationLevel Quiet) -and (Get-Date) -lt $deadline) { Start-Sleep -Seconds 1 }
if (-not (Test-NetConnection -ComputerName '127.0.0.1' -Port 5432 -InformationLevel Quiet)) { throw 'PostgreSQL did not begin accepting connections on port 5432.' }

$psql = Get-Command psql -ErrorAction SilentlyContinue
if (-not $psql -and (Test-Path 'D:\postgresql\bin\psql.exe')) { $psql = @{ Source = 'D:\postgresql\bin\psql.exe' } }
if (-not $psql) { throw 'psql was not found. Add D:\postgresql\bin to PATH to verify the aegisid database before startup.' }
$env:PGPASSWORD = $env:DB_PASSWORD
try { & $psql.Source -h localhost -p 5432 -U $env:DB_USERNAME -d aegisid -tAc 'select 1' | Out-Null }
finally { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
if ($LASTEXITCODE -ne 0) { throw 'Database aegisid is unavailable or the configured database credentials were rejected. No database changes were made.' }

foreach ($item in @(@{Port=8080; Name='backend'}, @{Port=5173; Name='frontend'})) {
  if (Test-NetConnection -ComputerName '127.0.0.1' -Port $item.Port -InformationLevel Quiet) {
    Write-Host "$($item.Name) already responds on port $($item.Port); leaving the existing process running."
    continue
  }
  $script = Join-Path $PSScriptRoot "run-$($item.Name).ps1"
  $stdout = Join-Path $LogDir "$($item.Name).out.log"
  $stderr = Join-Path $LogDir "$($item.Name).err.log"
  $process = Start-Process -FilePath 'powershell.exe' -WindowStyle Hidden -PassThru -WorkingDirectory $Root -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',"`"$script`"") -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  Set-Content -LiteralPath (Join-Path $StateDir "$($item.Name).pid") -Value $process.Id
  if ($item.Name -eq 'backend') {
    $readyBy = (Get-Date).AddMinutes(3)
    $ready = $false
    while ((Get-Date) -lt $readyBy -and -not $ready) {
      if ($process.HasExited) { throw "Spring Boot exited during startup. See $stderr and $stdout." }
      try { $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8080/api/health' -TimeoutSec 2; $ready = $health.status -eq 'UP' } catch { Start-Sleep -Seconds 2 }
    }
    if (-not $ready) { throw "Spring Boot did not become ready within three minutes. See $stderr and $stdout." }
    Write-Host 'Spring Boot is ready at http://localhost:8080.'
  } else {
    $readyBy = (Get-Date).AddSeconds(45)
    $ready = $false
    while ((Get-Date) -lt $readyBy -and -not $ready) {
      if ($process.HasExited) { throw "Vite exited during startup. See $stderr and $stdout." }
      $ready = Test-NetConnection -ComputerName '127.0.0.1' -Port 5173 -InformationLevel Quiet
      if (-not $ready) { Start-Sleep -Seconds 1 }
    }
    if (-not $ready) { throw "Vite did not become ready within 45 seconds. See $stderr and $stdout." }
    Write-Host 'Vite is ready at http://localhost:5173.'
  }
}

if ($Blockchain) { & (Join-Path $PSScriptRoot 'start-blockchain.ps1') }
Write-Host 'AegisID is available at http://localhost:5173.'
Write-Host "Backend health: http://localhost:8080/api/health. Logs: $LogDir"
if (-not $Blockchain) { Write-Host 'Start Hardhat separately only for workflows that submit blockchain transactions.' }
