param([switch]$Blockchain)
if (-not $Blockchain) { Write-Host 'Start Hardhat separately only for workflows that submit blockchain transactions.' }
