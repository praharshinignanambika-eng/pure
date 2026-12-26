$ErrorActionPreference = 'Stop'
$automation = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$root = Split-Path -Parent $automation
$envFile = Join-Path $automation '.env'
if (Test-Path -LiteralPath $envFile) {
  Get-Content -LiteralPath $envFile | ForEach-Object {
    if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$' -and -not $Matches[1].StartsWith('#')) {
      [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2].Trim(), 'Process')
    }
  }
}
$env:HF_HOME = Join-Path $automation '.cache\huggingface'
$env:HF_HUB_DISABLE_TELEMETRY = '1'
$env:PYTHONDONTWRITEBYTECODE = '1'
$env:PYTHONPATH = $root
Set-Location -LiteralPath $root
$supervisorLog = Join-Path $automation 'runtime\service-supervisor.log'
while ($true) {
  $exitCode = 1
  try {
    & (Join-Path $automation '.venv\Scripts\python.exe') -m uvicorn automation.ai.caption_service:app --host 127.0.0.1 --port 8788 --workers 1
    $exitCode = $LASTEXITCODE
  } catch {
    $exitCode = 1
  }
  $timestamp = [DateTime]::UtcNow.ToString('o')
  Add-Content -LiteralPath $supervisorLog -Value "$timestamp caption service exited with code $exitCode. Restarting in 10 seconds."
  Start-Sleep -Seconds 10
}
