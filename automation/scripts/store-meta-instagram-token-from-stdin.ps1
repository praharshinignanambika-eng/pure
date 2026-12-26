param(
  [ValidatePattern('^[A-Za-z0-9._-]+\.dpapi$')]
  [string]$OutputFileName = 'meta-instagram-access-token.dpapi',
  [ValidateRange(60, 5184000)]
  [Nullable[int]]$VerifiedExpiresInSeconds = $null
)

$ErrorActionPreference = 'Stop'
$scriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$automationRoot = Split-Path -Parent $scriptRoot
$runtimePath = [System.IO.Path]::GetFullPath((Join-Path $automationRoot 'runtime'))
$tokenPath = [System.IO.Path]::GetFullPath((Join-Path $runtimePath $OutputFileName))
if (-not $tokenPath.StartsWith($runtimePath + [System.IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
  throw 'Token output must remain under automation/runtime.'
}

New-Item -ItemType Directory -Path $runtimePath -Force | Out-Null
$plainToken = [Console]::In.ReadToEnd().Trim()
if ($plainToken.Length -lt 20 -or $plainToken -match '\s') {
  throw 'No valid token was received through the protected local pipe.'
}

$secureToken = $null
$verification = $null
$temporaryPath = $tokenPath + '.' + [guid]::NewGuid().ToString('N') + '.tmp'
try {
  $secureToken = ConvertTo-SecureString -String $plainToken -AsPlainText -Force
  $protectedToken = ConvertFrom-SecureString -SecureString $secureToken
  [System.IO.File]::WriteAllText($temporaryPath, $protectedToken, [System.Text.Encoding]::ASCII)
  $verification = ConvertTo-SecureString -String ([System.IO.File]::ReadAllText($temporaryPath, [System.Text.Encoding]::ASCII))
  if ($verification.Length -ne $secureToken.Length) { throw 'DPAPI token verification failed.' }
  Move-Item -LiteralPath $temporaryPath -Destination $tokenPath -Force
  if ($OutputFileName -eq 'meta-instagram-access-token.dpapi') {
    $now = [DateTimeOffset]::UtcNow
    [ordered]@{
      storedAt = $now.ToString('o')
      expiresAt = if ($null -ne $VerifiedExpiresInSeconds) { $now.AddSeconds($VerifiedExpiresInSeconds).ToString('o') } else { $null }
      expiryVerified = ($null -ne $VerifiedExpiresInSeconds)
      tokenType = 'bearer'
      provider = 'Meta Instagram API (Facebook Graph)'
      instagramUserId = '17841434850417524'
      verifiedScopes = @('instagram_basic', 'instagram_content_publish', 'public_profile')
      expirySource = if ($null -ne $VerifiedExpiresInSeconds) { 'Verified provider metadata supplied at storage time.' } else { 'Not established. No expiry claim is made.' }
      tokenValueStoredSeparatelyWithDpapi = $true
    } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $runtimePath 'meta-instagram-token-metadata.json') -Encoding utf8
  }
  Write-Output 'Meta token stored with Windows DPAPI for the current Windows user. Token value omitted.'
} finally {
  if (Test-Path -LiteralPath $temporaryPath) { Remove-Item -LiteralPath $temporaryPath -Force }
  if ($verification) { $verification.Dispose() }
  if ($secureToken) { $secureToken.Dispose() }
  $plainToken = $null
  $protectedToken = $null
}
