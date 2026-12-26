$ErrorActionPreference = 'Stop'
$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$automationRoot = Split-Path -Parent $scriptRoot
$runtimePath = Join-Path $automationRoot 'runtime'
New-Item -ItemType Directory -Path $runtimePath -Force | Out-Null
$tokenPath = Join-Path $runtimePath 'meta-instagram-access-token.dpapi'
$secureToken = Read-Host 'Enter the official long-lived Instagram Login token. Input is hidden.' -AsSecureString
if ($secureToken.Length -lt 1) {
  $secureToken.Dispose()
  throw 'No token was provided.'
}
try {
  $protected = ConvertFrom-SecureString -SecureString $secureToken
  [System.IO.File]::WriteAllText($tokenPath, $protected, [System.Text.Encoding]::ASCII)
  $verification = ConvertTo-SecureString -String ([System.IO.File]::ReadAllText($tokenPath, [System.Text.Encoding]::ASCII))
  if ($verification.Length -ne $secureToken.Length) { throw 'Protected token verification failed.' }
  $now = [DateTimeOffset]::UtcNow
  [ordered]@{
    storedAt = $now.ToString('o')
    expiresAt = $now.AddDays(60).ToString('o')
    tokenType = 'bearer'
    provider = 'Meta Instagram Login'
    tokenValueStoredSeparatelyWithDpapi = $true
  } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $runtimePath 'meta-instagram-token-metadata.json') -Encoding utf8
  Write-Output 'Meta token protected with Windows DPAPI for the current Windows user.'
  Write-Output 'The token value was not displayed. The n8n runtime must be restarted to load it.'
} finally {
  if ($verification) { $verification.Dispose() }
  $secureToken.Dispose()
}
