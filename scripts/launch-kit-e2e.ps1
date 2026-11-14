# End-to-end check for the Launch Kit: sign up, generate, verify the
# plan limits are enforced and the document is stored.
$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$email = "launchkit-test-$([DateTimeOffset]::UtcNow.ToUnixTimeSeconds())@example.com"

function Post-Json($uri, $payload) {
  Invoke-WebRequest -Uri $uri -Method POST -Body ($payload | ConvertTo-Json) `
    -ContentType "application/json" -Headers @{ Origin = $base } `
    -WebSession $session -UseBasicParsing -TimeoutSec 240
}

Write-Output "=== sign up ($email) ==="
$signup = Post-Json "$base/api/auth/sign-up/email" @{ name = "Launch Kit Test"; email = $email; password = "test-password-1234" }
Write-Output "signup: $($signup.StatusCode)"

Write-Output "`n=== generate #1 ==="
$sw = [Diagnostics.Stopwatch]::StartNew()
$r1 = Post-Json "$base/api/launch-kit" @{ product = "mobile app"; audience = "tattoo artists" }
$sw.Stop()
$d1 = $r1.Content | ConvertFrom-Json
Write-Output "status: $($r1.StatusCode)  elapsed: $([int]$sw.Elapsed.TotalSeconds)s"
Write-Output "style: $($d1.style) ($($d1.styleName))"
Write-Output "title: $($d1.title)"
Write-Output "tokens: $($d1.tokens)"
Write-Output "chars: $($d1.content.Length)  lines: $(($d1.content -split "`n").Count)"
Write-Output "reason: $($d1.styleReason)"
Write-Output "has CSS block: $($d1.content -match '### CSS Custom Properties')"
Write-Output "has Tailwind block: $($d1.content -match '### Tailwind v4')"
Write-Output "has Agent Prompt Guide: $($d1.content -match '## Agent Prompt Guide')"

Write-Output "`n=== generate #2 (last one on hobby) ==="
$sw = [Diagnostics.Stopwatch]::StartNew()
$r2 = Post-Json "$base/api/launch-kit" @{ product = "mobile app"; audience = "tattoo artists" }
$sw.Stop()
$d2 = $r2.Content | ConvertFrom-Json
Write-Output "status: $($r2.StatusCode)  elapsed: $([int]$sw.Elapsed.TotalSeconds)s  style: $($d2.style)  tokens: $($d2.tokens)"

Write-Output "`n=== generate #3 (must be blocked: hobby allows 2) ==="
try {
  $r3 = Post-Json "$base/api/launch-kit" @{ product = "mobile app"; audience = "tattoo artists" }
  Write-Output "UNEXPECTED status: $($r3.StatusCode) -> $($r3.Content)"
} catch {
  Write-Output "blocked with $([int]$_.Exception.Response.StatusCode) : $($_.ErrorDetails.Message)"
}

Write-Output "`n=== unauthenticated request (must be blocked) ==="
try {
  Invoke-WebRequest -Uri "$base/api/launch-kit" -Method POST -Body (@{ product = "x"; audience = "y" } | ConvertTo-Json) `
    -ContentType "application/json" -Headers @{ Origin = $base } -UseBasicParsing -TimeoutSec 30 | Out-Null
  Write-Output "UNEXPECTED: allowed without a session"
} catch {
  Write-Output "blocked with $([int]$_.Exception.Response.StatusCode)"
}

Write-Output "`n=== empty payload (must be 400) ==="
try {
  Post-Json "$base/api/launch-kit" @{ product = "" } | Out-Null
  Write-Output "UNEXPECTED: accepted an empty product"
} catch {
  Write-Output "blocked with $([int]$_.Exception.Response.StatusCode): $($_.ErrorDetails.Message)"
}

Write-Output "`n=== forced style (linear) ==="
$r4 = Post-Json "$base/api/launch-kit" @{ product = "dashboard"; audience = "freelancers"; style = "linear" }
$d4 = $r4.Content | ConvertFrom-Json
Write-Output "status: $($r4.StatusCode)  style: $($d4.style) ($($d4.styleName))  tokens: $($d4.tokens)"
Write-Output "(expected: blocked too - the limit is per-period, not per-idea)"
