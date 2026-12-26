$ErrorActionPreference = 'Stop'
$automationRoot = Split-Path -Parent $MyInvocation.MyCommand.Path | Split-Path -Parent
$refreshScript = Join-Path $automationRoot 'scripts\refresh-meta-instagram-token.ps1'
$taskName = 'PUREFLOW Meta Instagram token refresh'
$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().Name

$action = New-ScheduledTaskAction -Execute $powershell -Argument "-NoLogo -NoProfile -WindowStyle Hidden -File `"$refreshScript`""
$trigger = New-ScheduledTaskTrigger -Daily -At (Get-Date -Hour 3 -Minute 15 -Second 0)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 5) -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId $identity -LogonType Interactive -RunLevel Limited

Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description 'Refreshes the PUREFLOW Instagram long-lived token through the official Meta endpoint and protects it with Windows DPAPI.' -Force | Out-Null
$task = Get-ScheduledTask -TaskName $taskName
Write-Output ("Registered {0} at 03:15 local time for {1}. The current Windows user must be signed in for DPAPI access." -f $taskName, $identity)
