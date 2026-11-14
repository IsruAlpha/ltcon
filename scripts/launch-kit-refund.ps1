# Verifies that a failed generation refunds the reserved document slot.
$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$convex = "https://standing-ermine-602.convex.cloud"

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$email = "refund-$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())@example.com"
Invoke-WebRequest -Uri "$base/api/auth/sign-up/email" -Method POST `
  -Body (@{ name = "Refund Test"; email = $email; password = "test-password-1234" } | ConvertTo-Json) `
  -ContentType "application/json" -Headers @{ Origin = $base } -WebSession $session -UseBasicParsing | Out-Null
$jwt = ($session.Cookies.GetCookies($base) | Where-Object { $_.Name -eq "better-auth.convex_jwt" }).Value

function Get-Usage {
  $payload = @{ path = "launchKit:myUsage"; args = @{}; format = "json" } | ConvertTo-Json -Depth 6
  $r = Invoke-WebRequest -Uri "$convex/api/query" -Method POST -Body $payload -ContentType "application/json" `
    -Headers @{ Authorization = "Bearer $jwt" } -UseBasicParsing -TimeoutSec 60
  ($r.Content | ConvertFrom-Json).value
}

Write-Output "usage before: $((Get-Usage).used)"

try {
  Invoke-WebRequest -Uri "$base/api/launch-kit" -Method POST `
    -Body (@{ product = "fitness tracker"; audience = "fitness coaches" } | ConvertTo-Json) `
    -ContentType "application/json" -Headers @{ Origin = $base } -WebSession $session -UseBasicParsing -TimeoutSec 120 | Out-Null
  Write-Output "UNEXPECTED: the failed generation returned 200"
} catch {
  Write-Output "generation failed as expected: $([int]$_.Exception.Response.StatusCode)"
}

$u = Get-Usage
Write-Output "usage after failure: used=$($u.used) limit=$($u.limit)"
if ($u.used -eq 0) {
  Write-Output "PASS - the reserved slot was refunded."
} else {
  Write-Output "FAIL - the slot was not refunded."
}
