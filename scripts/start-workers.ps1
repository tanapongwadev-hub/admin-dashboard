$ErrorActionPreference = 'Stop'

$configPath = Join-Path $env:LOCALAPPDATA 'CPS-Worker-Tunnel/login-url.txt'
if (-not (Test-Path -LiteralPath $configPath -PathType Leaf)) {
    throw "Missing workers.dev login URL: $configPath"
}
$loginUrl = (Get-Content -LiteralPath $configPath -Raw).Trim()
if ($loginUrl -notmatch '^https://[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/login$') {
    throw "Expected a workers.dev HTTPS login URL in $configPath"
}

$tasks = foreach ($name in @('CPS Dashboard', 'CPS Cloudflare Tunnel')) {
    $task = Get-ScheduledTask -TaskPath '\' -TaskName $name
    if ($task.State -eq 'Disabled') {
        throw "Scheduled task is disabled: $name"
    }
    $task
}
foreach ($task in $tasks) {
    if ($task.State -eq 'Ready') {
        Start-ScheduledTask -InputObject $task
    }
}

Write-Host 'Waiting for the public login page...'
$deadline = [DateTime]::UtcNow.AddSeconds(60)
do {
    try {
        $response = Invoke-WebRequest -Uri $loginUrl -UseBasicParsing -TimeoutSec 5 -MaximumRedirection 0
        if ($response.StatusCode -eq 200) {
            Write-Host "Dashboard ready: $loginUrl"
            exit 0
        }
    } catch {
        # The origin or tunnel may still be starting.
    }
    Start-Sleep -Seconds 2
} while ([DateTime]::UtcNow -lt $deadline)

throw 'The public login page did not respond within 60 seconds. Check the CPS Dashboard and CPS Cloudflare Tunnel tasks.'
