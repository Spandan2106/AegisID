param([switch]$Blockchain)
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
