$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$envFile = Join-Path $root '.env'
if (-not (Test-Path -LiteralPath $envFile)) {
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $n8nBytes = New-Object byte[] 48
    $apiBytes = New-Object byte[] 32
    $rng.GetBytes($n8nBytes)
    $rng.GetBytes($apiBytes)
    $n8nKey = [Convert]::ToBase64String($n8nBytes).TrimEnd('=').Replace('+','-').Replace('/','_')
    $apiKey = [Convert]::ToBase64String($apiBytes).TrimEnd('=').Replace('+','-').Replace('/','_')
    @("N8N_ENCRYPTION_KEY=$n8nKey", "PUREFLOW_IMAGE_API_KEY=$apiKey") | Set-Content -LiteralPath $envFile -Encoding utf8
  } finally { $rng.Dispose() }
}
$env:META_INSTAGRAM_ACCESS_TOKEN = $null
Get-Content -LiteralPath $envFile | ForEach-Object {
  if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$' -and -not $Matches[1].StartsWith('#') -and $Matches[1] -ne 'META_INSTAGRAM_ACCESS_TOKEN') {
    [Environment]::SetEnvironmentVariable($Matches[1], $Matches[2].Trim(), 'Process')
  }
}
$metaAccessTokenPath = Join-Path $root 'runtime\meta-instagram-access-token.dpapi'
if (Test-Path -LiteralPath $metaAccessTokenPath) {
  $metaAccessTokenSecure = ConvertTo-SecureString (Get-Content -LiteralPath $metaAccessTokenPath -Raw)
  $metaAccessTokenPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($metaAccessTokenSecure)
  try { $env:META_INSTAGRAM_ACCESS_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($metaAccessTokenPointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($metaAccessTokenPointer); $metaAccessTokenSecure.Dispose() }
}
$jwtSecretPath = Join-Path $root 'runtime\n8n-user-jwt-secret.dpapi'
if (Test-Path -LiteralPath $jwtSecretPath) {
  $jwtSecretSecure = ConvertTo-SecureString (Get-Content -LiteralPath $jwtSecretPath -Raw)
  $jwtSecretPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($jwtSecretSecure)
  try { $env:N8N_USER_MANAGEMENT_JWT_SECRET = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($jwtSecretPointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($jwtSecretPointer); $jwtSecretSecure.Dispose() }
}
$marketingSecretPath = Join-Path $root 'runtime\marketing-upload-secret.dpapi'
if (Test-Path -LiteralPath $marketingSecretPath) {
  $marketingSecretSecure = ConvertTo-SecureString (Get-Content -LiteralPath $marketingSecretPath -Raw)
  $marketingSecretPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($marketingSecretSecure)
  try { $env:PUREFLOW_MARKETING_UPLOAD_SECRET = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($marketingSecretPointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($marketingSecretPointer); $marketingSecretSecure.Dispose() }
}
$env:N8N_USER_FOLDER = Join-Path $root 'runtime'
$env:N8N_LISTEN_ADDRESS = '127.0.0.1'
$env:N8N_HOST = '127.0.0.1'
$env:N8N_PORT = '5678'
$env:N8N_PROTOCOL = 'http'
$env:N8N_SECURE_COOKIE = 'false'
$env:N8N_EDITOR_BASE_URL = 'http://127.0.0.1:5678/'
$env:N8N_WEBHOOK_URL = 'http://127.0.0.1:5678/'
$env:GENERIC_TIMEZONE = 'Asia/Kolkata'
$env:TZ = 'Asia/Kolkata'
$env:N8N_BLOCK_ENV_ACCESS_IN_NODE = 'false'
if ([string]::IsNullOrWhiteSpace($env:PUREFLOW_IMAGE_API_URL)) { $env:PUREFLOW_IMAGE_API_URL = 'http://127.0.0.1:8787' }
if ([string]::IsNullOrWhiteSpace($env:PUREFLOW_CAPTION_API_URL)) { $env:PUREFLOW_CAPTION_API_URL = 'http://127.0.0.1:8788' }
Set-Location -LiteralPath $root
$supervisorLog = Join-Path $env:N8N_USER_FOLDER 'service-supervisor.log'
$healthUrl = 'http://127.0.0.1:5678/healthz'

function Test-N8nReady {
  try {
    $response = Invoke-WebRequest -Uri $healthUrl -TimeoutSec 10 -UseBasicParsing
    return ($response.StatusCode -eq 200)
  } catch {
    return $false
  }
}

while ($true) {
  $portInUse = $false
  try {
    $portInUse = [bool](Get-NetTCPConnection -State Listen -LocalAddress 127.0.0.1 -LocalPort 5678 -ErrorAction Stop | Select-Object -First 1)
  } catch {
    $portInUse = $false
  }

  if ($portInUse) {
    if (-not (Test-N8nReady)) {
      $timestamp = [DateTime]::UtcNow.ToString('o')
      Add-Content -LiteralPath $supervisorLog -Value "$timestamp n8n port is occupied but health check is not ready. Waiting without starting a duplicate instance."
    }
    Start-Sleep -Seconds 10
    continue
  }

  $exitCode = 1
  try {
    & npm start
    $exitCode = $LASTEXITCODE
  } catch {
    $exitCode = 1
  }
  $timestamp = [DateTime]::UtcNow.ToString('o')
  Add-Content -LiteralPath $supervisorLog -Value "$timestamp n8n exited with code $exitCode. Restarting in 10 seconds."
  Start-Sleep -Seconds 10
}


