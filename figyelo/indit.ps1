# Claude a Muhelyben: a figyelo inditasa Gabor gepen (PowerShell).
#   powershell -ExecutionPolicy Bypass -File figyelo\indit.ps1          (eles webapp)
#   powershell -ExecutionPolicy Bypass -File figyelo\indit.ps1 -Helyi   (helyi proba: http://localhost:8788)
# A tokenek felhasznaloi kornyezeti valtozokban vannak (lasd figyelo/README.md), ez a fajl nem tartalmaz titkot.
param([switch]$Helyi, [switch]$Szaraz)

# a felhasznaloi valtozok akkor is, ha ez az ablak a beallitasuk elott nyilt
foreach ($n in "DD_AGENT_TOKEN", "CLAUDE_CODE_OAUTH_TOKEN") {
  if (-not [Environment]::GetEnvironmentVariable($n, "Process")) {
    $u = [Environment]::GetEnvironmentVariable($n, "User"); if ($u) { [Environment]::SetEnvironmentVariable($n, $u, "Process") }
  }
}
$hiany = @()
if (-not $env:DD_AGENT_TOKEN) { $hiany += "DD_AGENT_TOKEN (a Muhelyben az A gomb adja)" }
if (-not $env:CLAUDE_CODE_OAUTH_TOKEN) { Write-Host "Figyelem: nincs CLAUDE_CODE_OAUTH_TOKEN - ha a claude nincs bejelentkezve, a valaszok helyett hibat ir a chatbe (claude setup-token)." }
if ($hiany.Count) { Write-Host "Hianyzik: $($hiany -join ', ')"; Write-Host "Lasd: figyelo\README.md"; exit 1 }

if ($Helyi) { $env:DD_BASE = "http://localhost:8788" }
$args_ = @("$PSScriptRoot\claude_figyelo.mjs")
if ($Szaraz) { $args_ += "--szaraz" }
Write-Host "Claude-figyelo indul ($(if ($env:DD_BASE) { $env:DD_BASE } else { 'https://gabor-webapp.pages.dev' })). Leallitas: Ctrl+C."
node @args_
