param([switch]$Blockchain)
Write-Host "Backend health: http://localhost:8080/api/health. Logs: $LogDir"
if (-not $Blockchain) { Write-Host 'Start Hardhat separately only for workflows that submit blockchain transactions.' }
