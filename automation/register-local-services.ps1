$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$tasks = @(
  @{ Name = 'PUREFLOW n8n runtime'; Script = Join-Path $root 'run-n8n.ps1' },
  @{ Name = 'PUREFLOW local image service'; Script = Join-Path $root 'ai\run-image-service.ps1' },
  @{ Name = 'PUREFLOW local caption service'; Script = Join-Path $root 'ai\run-caption-service.ps1' }
)
$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $identity
$principal = New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit ([TimeSpan]::Zero)

foreach ($entry in $tasks) {
  if (-not (Test-Path -LiteralPath $entry.Script)) {
    throw "Startup script is missing: $($entry.Script)"
  }
  $name = $entry.Name
  $existing = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
  if ($existing) {
    $existingActions = @($existing.Actions | ForEach-Object { $_.Arguments }) -join "`n"
    if ($existingActions -notmatch [regex]::Escape($entry.Script)) {
      throw "A task named '$name' already exists with a different action. It was left unchanged."
    }
    continue
  }
  $action = New-ScheduledTaskAction -Execute $powershell -Argument "-NoLogo -NoProfile -WindowStyle Hidden -File `"$($entry.Script)`""
  Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Description 'PUREFLOW local automation service. Runs at this Windows user logon and restarts after failures.' | Out-Null
}

Get-ScheduledTask -TaskName 'PUREFLOW*' | Select-Object TaskName, State, @{ Name = 'Action'; Expression = { $_.Actions.Arguments } }
