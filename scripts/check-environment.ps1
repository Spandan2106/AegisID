param([switch]$Quiet)
foreach ($command in @('java', 'node', 'npm')) {
  if (-not (Get-Command $command -ErrorAction SilentlyContinue)) { throw "Required command '$command' is missing from PATH." }
}
