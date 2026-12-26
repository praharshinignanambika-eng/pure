$ErrorActionPreference = 'Stop'
$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$automationRoot = Split-Path -Parent $scriptRoot
$runtimePath = Join-Path $automationRoot 'runtime'
$tokenPath = Join-Path $runtimePath 'meta-instagram-access-token.dpapi'
$metadataPath = Join-Path $runtimePath 'meta-instagram-token-metadata.json'
$logPath = Join-Path $runtimePath 'meta-instagram-token-refresh.log'

function Write-RefreshLog([string]$Message) {
  $timestamp = [DateTime]::UtcNow.ToString('o')
  Add-Content -LiteralPath $logPath -Value "$timestamp $Message"
}

function Restart-PureflowN8nAfterTokenRefresh {
  $taskName = 'PUREFLOW n8n runtime repaired'
  $task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
  if (-not $task -or [string]$task.State -eq 'Disabled') {
    Write-RefreshLog 'token stored; n8n task restart skipped because the repaired task is unavailable or disabled.'
    return
  }

  if ([string]$task.State -eq 'Running') {
    Stop-ScheduledTask -TaskName $taskName -ErrorAction Stop
    $stopDeadline = (Get-Date).AddSeconds(30)
    do {
      Start-Sleep -Seconds 1
      $task = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue
    } until ((-not $task -or [string]$task.State -ne 'Running') -or (Get-Date) -gt $stopDeadline)
    if ($task -and [string]$task.State -eq 'Running') { throw 'n8n task did not stop for credential reload.' }
  }

  $listeners = @(Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -LocalPort 5678 -ErrorAction SilentlyContinue)
  foreach ($listener in $listeners) {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)" -ErrorAction SilentlyContinue
    $commandLine = [string]$process.CommandLine
    if (-not $process -or $commandLine -notmatch '(?i)OneDrive[\\/]Desktop[\\/]UI[\\/]automation' -or $commandLine -notmatch '(?i)n8n') {
      Write-RefreshLog 'token stored; n8n restart skipped because the loopback listener could not be positively matched to the PUREFLOW n8n process.'
      return
    }
    & taskkill.exe /PID ([int]$process.ProcessId) /T /F | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'The verified PUREFLOW n8n process tree could not be stopped for credential reload.' }
  }

  $portDeadline = (Get-Date).AddSeconds(30)
  do {
    Start-Sleep -Seconds 1
    $portStillListening = [bool](Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -LocalPort 5678 -ErrorAction SilentlyContinue | Select-Object -First 1)
  } until (-not $portStillListening -or (Get-Date) -gt $portDeadline)
  if ($portStillListening) { throw 'n8n did not release its loopback port for credential reload.' }

  Start-ScheduledTask -TaskName $taskName -ErrorAction Stop
  $healthDeadline = (Get-Date).AddSeconds(120)
  $healthy = $false
  do {
    Start-Sleep -Seconds 3
    try {
      $health = Invoke-WebRequest -Uri 'http://127.0.0.1:5678/healthz' -TimeoutSec 5 -UseBasicParsing
      $healthy = ($health.StatusCode -eq 200)
    } catch { $healthy = $false }
  } until ($healthy -or (Get-Date) -gt $healthDeadline)
  if (-not $healthy) { throw 'n8n did not return healthy after the token reload restart.' }
  Write-RefreshLog 'n8n restarted successfully after a DPAPI token refresh.'
}

if (-not (Test-Path -LiteralPath $tokenPath)) {
  Write-Output 'No DPAPI-protected Instagram token exists yet. Refresh skipped.'
  exit 0
}

$secureToken = $null
$newSecureToken = $null
$tokenPointer = [IntPtr]::Zero
$currentToken = $null
$newToken = $null
try {
  $protected = [System.IO.File]::ReadAllText($tokenPath, [System.Text.Encoding]::ASCII)
  $secureToken = ConvertTo-SecureString -String $protected
  $tokenPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureToken)
  $currentToken = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($tokenPointer)

  $metadata = $null
  if (Test-Path -LiteralPath $metadataPath) {
    try { $metadata = Get-Content -LiteralPath $metadataPath -Raw | ConvertFrom-Json -ErrorAction Stop } catch { $metadata = $null }
  }
  if ($metadata -and $metadata.expiresAt) {
    $expiresAt = [DateTimeOffset]::Parse([string]$metadata.expiresAt)
    if ($expiresAt -gt [DateTimeOffset]::UtcNow.AddDays(30)) {
      Write-Output 'Instagram token remains valid for more than 30 days. Refresh skipped.'
      exit 0
    }
  }

  $uri = 'https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' + [Uri]::EscapeDataString($currentToken)
  try {
    $response = Invoke-RestMethod -Method Get -Uri $uri -TimeoutSec 30 -ErrorAction Stop
  } catch {
    Write-RefreshLog 'refresh request failed; response details withheld.'
    throw 'Instagram token refresh failed. Sensitive request details were withheld.'
  }
  if (-not $response.access_token -or -not $response.expires_in) {
    Write-RefreshLog 'refresh response did not contain token and expiry fields.'
    throw 'Instagram token refresh returned an incomplete response.'
  }

  $newToken = [string]$response.access_token
  $newSecureToken = ConvertTo-SecureString -String $newToken -AsPlainText -Force
  $newProtected = ConvertFrom-SecureString -SecureString $newSecureToken
  $temporaryPath = $tokenPath + '.' + [guid]::NewGuid().ToString('N') + '.tmp'
  try {
    [System.IO.File]::WriteAllText($temporaryPath, $newProtected, [System.Text.Encoding]::ASCII)
    $verification = ConvertTo-SecureString -String ([System.IO.File]::ReadAllText($temporaryPath, [System.Text.Encoding]::ASCII))
    if ($verification.Length -ne $newSecureToken.Length) { throw 'Refreshed DPAPI token verification failed.' }
    Move-Item -LiteralPath $temporaryPath -Destination $tokenPath -Force
  } finally {
    if ($verification) { $verification.Dispose() }
    if (Test-Path -LiteralPath $temporaryPath) { Remove-Item -LiteralPath $temporaryPath -Force }
  }

  $now = [DateTimeOffset]::UtcNow
  $expires = $now.AddSeconds([double]$response.expires_in)
  $metadataOut = [ordered]@{
    refreshedAt = $now.ToString('o')
    expiresAt = $expires.ToString('o')
    tokenType = [string]$response.token_type
    provider = 'Meta Instagram Login'
    tokenValueStoredSeparatelyWithDpapi = $true
  }
  $metadataOut | ConvertTo-Json | Set-Content -LiteralPath $metadataPath -Encoding utf8
  Restart-PureflowN8nAfterTokenRefresh
  Write-RefreshLog ("refresh succeeded; expiration recorded as {0}." -f $expires.ToString('o'))
  Write-Output ("Instagram token refreshed securely. New expiry {0}. Token value omitted." -f $expires.ToString('u'))
} finally {
  if ($tokenPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($tokenPointer) }
  if ($secureToken) { $secureToken.Dispose() }
  if ($newSecureToken) { $newSecureToken.Dispose() }
  $currentToken = $null
  $newToken = $null
}
