# Verifies the plan gates for the Launch Kit:
#   hobby = 2 documents, pro = 6, scale = unlimited.
$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$convex = $env:NEXT_PUBLIC_CONVEX_URL
if (-not $convex) {
  $convex = ((Get-Content "$PSScriptRoot\..\.env.local" -Raw) -split "`n" | Where-Object { $_ -match "^NEXT_PUBLIC_CONVEX_URL=" }) -replace "^NEXT_PUBLIC_CONVEX_URL=", ""
}
$convex = $convex.Trim()
Write-Output "convex: $convex"

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$email = "launchkit-plans-$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())@example.com"
$body = @{ name = "Plan Test"; email = $email; password = "test-password-1234" } | ConvertTo-Json
Invoke-WebRequest -Uri "$base/api/auth/sign-up/email" -Method POST -Body $body -ContentType "application/json" `
  -Headers @{ Origin = $base } -WebSession $session -UseBasicParsing | Out-Null
$jwt = ($session.Cookies.GetCookies($base) | Where-Object { $_.Name -eq "better-auth.convex_jwt" }).Value
Write-Output "jwt acquired: $($jwt.Length) chars"

function Invoke-ConvexMutation($path, $mutationArgs) {
  $payload = @{ path = $path; args = $mutationArgs; format = "json" } | ConvertTo-Json -Depth 6
  $r = Invoke-WebRequest -Uri "$convex/api/mutation" -Method POST -Body $payload -ContentType "application/json" `
    -Headers @{ Authorization = "Bearer $jwt" } -UseBasicParsing -TimeoutSec 60
  Write-Output "  [mutation $path] $($r.Content)"
}

function Get-Usage {
  $payload = @{ path = "launchKit:myUsage"; args = @{}; format = "json" } | ConvertTo-Json -Depth 6
  $r = Invoke-WebRequest -Uri "$convex/api/query" -Method POST -Body $payload -ContentType "application/json" `
    -Headers @{ Authorization = "Bearer $jwt" } -UseBasicParsing -TimeoutSec 60
  ($r.Content | ConvertFrom-Json).value
}

function Try-Generate {
  param([string]$Label)
  try {
    $r = Invoke-WebRequest -Uri "$base/api/launch-kit" -Method POST `
      -Body (@{ product = "budget planner"; audience = "students" } | ConvertTo-Json) `
      -ContentType "application/json" -Headers @{ Origin = $base } -WebSession $session -UseBasicParsing -TimeoutSec 180
    $d = $r.Content | ConvertFrom-Json
    Write-Output "  $Label -> 200 (style=$($d.style), tokens=$($d.tokens))"
  } catch {
    Write-Output "  $Label -> $([int]$_.Exception.Response.StatusCode) $($_.ErrorDetails.Message)"
  }
}

Write-Output "`n=== HOBBY (limit 2) ==="
$u = Get-Usage
Write-Output "usage: used=$($u.used) limit=$($u.limit) unlimited=$($u.unlimited)"
Try-Generate "gen 1"
Try-Generate "gen 2"
Try-Generate "gen 3 (expect blocked)"
$u = Get-Usage
Write-Output "usage after: used=$($u.used) limit=$($u.limit)"

Write-Output "`n=== PRO (limit 6) ==="
Invoke-ConvexMutation "plans:upgradePlan" @{ plan = "pro"; receiptRef = "test-receipt-pro-$email" }
$u = Get-Usage
Write-Output "usage: used=$($u.used) limit=$($u.limit) plan=$($u.plan)"
Try-Generate "gen 4 (expect ok)"
Try-Generate "gen 5 (expect ok)"
Try-Generate "gen 6 (expect ok)"
Try-Generate "gen 7 (expect blocked)"
Try-Generate "gen 7b (expect blocked)"
$u = Get-Usage
Write-Output "usage after: used=$($u.used) limit=$($u.limit)"

Write-Output "`n=== SCALE (unlimited) ==="
Invoke-ConvexMutation "plans:upgradePlan" @{ plan = "scale"; receiptRef = "test-receipt-scale-$email" }
$u = Get-Usage
Write-Output "usage: used=$($u.used) limit=$($u.limit) unlimited=$($u.unlimited) plan=$($u.plan)"
Try-Generate "gen 8 (expect ok)"
Try-Generate "gen 9 (expect ok)"
$u = Get-Usage
Write-Output "usage after: used=$($u.used) limit=$($u.limit) unlimited=$($u.unlimited)"


