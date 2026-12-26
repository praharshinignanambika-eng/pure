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
$serviceUrl = 'http://127.0.0.1:8787/health'

function Test-ImageServiceReady {
  try {
    $response = Invoke-WebRequest -Uri $serviceUrl -TimeoutSec 15 -UseBasicParsing
    return ($response.StatusCode -eq 200)
  } catch {
    return $false
  }
}

while ($true) {
  $portInUse = $false
  try {
    $portInUse = [bool](Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -LocalPort 8787 -ErrorAction Stop | Select-Object -First 1)
  } catch {
    $portInUse = $false
  }

  if ($portInUse) {
    if (-not (Test-ImageServiceReady)) {
      $timestamp = [DateTime]::UtcNow.ToString('o')
      Add-Content -LiteralPath $supervisorLog -Value "$timestamp image service port is occupied but health check is not ready. Waiting without starting a duplicate instance."
    }
    Start-Sleep -Seconds 10
    continue
  }

  $exitCode = 1
  try {
    & (Join-Path $automation '.venv\Scripts\uvicorn.exe') 'automation.ai.image_service:app' --host 127.0.0.1 --port 8787 --workers 1
    $exitCode = $LASTEXITCODE
  } catch {
    $exitCode = 1
  }
  $timestamp = [DateTime]::UtcNow.ToString('o')
  Add-Content -LiteralPath $supervisorLog -Value "$timestamp image service exited with code $exitCode. Restarting in 10 seconds."
  Start-Sleep -Seconds 10
}
