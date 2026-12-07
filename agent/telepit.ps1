# Helyi agent - egyszeri telepites Dani gepen (Windows). Leiras: agent/README.md
# Rendszergazdai PowerShellben:
#   powershell -ExecutionPolicy Bypass -File $HOME\Downloads\telepit.ps1 -Token <a runner tokenje>
# Ujra, a modelltol: ... -CsakModell -Token <token>   (ha a GGUF-ot nem talalja: -Gguf 'D:\ut\a.gguf')
# Amit csinal (ami mar megvan, azt kihagyja):
#   1. Ollama, Git, Python 3.12 es Aider telepitese (winget, pip)
#   2. a gemma-4-12b-heretic-Q6_K GGUF megkeresese, es Ollama-modell belole 32768-as kontextussal
#   3. a GitHub runner letoltese, bekotese a repohoz (helyi-agent cimke) es inditasa szolgaltataskent
# Ekezet nelkul irva, hogy a Windows PowerShell 5.1 is jol olvassa.
param(
  [string]$Token = "",                       # a runners/new oldalon a config.cmd sorban a --token utani resz
  [string]$Gguf = "",                        # a GGUF utvonala; ha ures, megkeresi
  [string]$Modell = "gemma-4-12b-heretic",   # ezen a neven lesz az Ollamaban (egyezzen az agent/beallitas.json-nal)
  [int]$Kontextus = 32768,
  [string]$RunnerMappa = "C:\actions-runner",
  [string]$Repo = "https://github.com/nmballi1-hue/Gabor-webapp",
  [switch]$CsakModell                        # az 1. lepest (telepitesek) kihagyja, a modelltol folytatja
)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
function Lepes($s) { Write-Host ""; Write-Host "== $s" -ForegroundColor Cyan }
function Frissit-Path {
  $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
}
function Van($parancs) { return [bool](Get-Command $parancs -ErrorAction SilentlyContinue) }

$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $admin) { Write-Host "Rendszergazdakent inditsd a PowerShellt (jobb klikk -> Futtatas rendszergazdakent)." -ForegroundColor Red; exit 1 }

Frissit-Path
$ollamaUt = Join-Path $env:LOCALAPPDATA "Programs\Ollama"
if (Test-Path "$ollamaUt\ollama.exe") { $env:Path += ";$ollamaUt" }

# ---- 1. Ollama, Git, Python, Aider ----
if ($CsakModell) { Write-Host "Telepitesek kihagyva (-CsakModell)." } else {
Lepes "Ollama, Git, Python, Aider"
foreach ($p in @(@{ Nev = "ollama"; Id = "Ollama.Ollama" }, @{ Nev = "git"; Id = "Git.Git" })) {
  if (Van $p.Nev) { Write-Host "$($p.Nev): megvan" }
  else {
    Write-Host "$($p.Nev): telepites..."
    winget install -e --id $p.Id --accept-source-agreements --accept-package-agreements --silent
    Frissit-Path
    if (-not (Van $p.Nev)) {
      $ollamaUt = Join-Path $env:LOCALAPPDATA "Programs\Ollama"
      if ($p.Nev -eq "ollama" -and (Test-Path "$ollamaUt\ollama.exe")) { $env:Path += ";$ollamaUt" }
      else { throw "$($p.Nev) nem telepult. Telepitsd kezzel, aztan futtasd ujra ezt a szkriptet." }
    }
  }
}

# Python 3.12 mindenkinek (a runner szolgaltatas is latja), benne az Aider
$py312 = $false
if (Van "py") { try { $v = (& py -0 | Out-String); $py312 = ($v -match "3\.12") } catch { $py312 = $false } }
if (-not $py312) {
  Write-Host "Python 3.12: telepites..."
  winget install -e --id Python.Python.3.12 --scope machine --accept-source-agreements --accept-package-agreements --silent --override "/quiet InstallAllUsers=1 PrependPath=1 Include_launcher=1 InstallLauncherAllUsers=1"
  Frissit-Path
  if (-not (Van "py")) { throw "A Python 3.12 nem telepult. Telepitsd kezzel (python.org, 'for all users'), aztan futtasd ujra." }
} else { Write-Host "Python 3.12: megvan" }
Write-Host "Aider telepitese / frissitese (par perc)..."
& py -3.12 -m pip install --disable-pip-version-check -q --upgrade aider-chat
if ($LASTEXITCODE -ne 0) { throw "Az Aider telepitese nem sikerult (lasd fent)." }
}

# Az Ollama szerver (a telepito magatol inditja, es a bejelentkezessel egyutt indul)
function Ollama-Fut { try { Invoke-RestMethod "http://localhost:11434/api/version" -TimeoutSec 3 | Out-Null; return $true } catch { return $false } }
if (-not (Ollama-Fut)) {
  Start-Process ollama -ArgumentList "serve" -WindowStyle Hidden
  for ($i = 0; $i -lt 30 -and -not (Ollama-Fut); $i++) { Start-Sleep 1 }
  if (-not (Ollama-Fut)) { throw "Az Ollama nem indult el. Inditsd el a Start menubol, aztan futtasd ujra." }
}
Write-Host "Ollama fut: http://localhost:11434"

# ---- 2. A modell ----
Lepes "Modell: $Modell"
$megvan = (ollama list | Out-String) -match [regex]::Escape($Modell)
if ($megvan -and -not $Gguf) { Write-Host "Mar megvan az Ollamaban." }
else {
  if (-not $Gguf) {
    # Elobb a szokasos helyek (gyors), aztan minden helyi meghajto (lassu, par perc is lehet).
    $gyors = @("$HOME\Downloads", "$HOME\.lmstudio", "$HOME\.cache", "$HOME\Documents", "$HOME\Desktop", "$HOME\AppData\Local", "$HOME")
    $meghajtok = @(Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Used -ne $null -and $_.Root -notlike "\\*" } | ForEach-Object { $_.Root })
    function Legjobb($fajlok) {
      $f = @($fajlok | Where-Object { $_.Name -notmatch "mmproj" })
      foreach ($szuro in @({ $_.Name -match "heretic" -and $_.Name -match "Q6_K" }, { $_.Name -match "heretic" }, { $_.Name -match "gemma" -and $_.Name -match "12b" })) {
        $t = $f | Where-Object $szuro | Sort-Object Length -Descending | Select-Object -First 1
        if ($t) { return $t }
      }
      return $null
    }
    $mind = @()
    foreach ($h in ($gyors + $meghajtok)) {
      if (-not (Test-Path $h)) { continue }
      Write-Host "GGUF keresese: $h ..."
      $mind += @(Get-ChildItem -Path $h -Recurse -Filter "*.gguf" -Force -ErrorAction SilentlyContinue)
      $t = Legjobb $mind
      if ($t) { $Gguf = $t.FullName; break }
    }
    if (-not $Gguf -and $mind.Count -gt 0) {
      Write-Host "Ezeket a .gguf fajlokat talaltam, de egyik sem a heretic gemma:" -ForegroundColor Yellow
      $mind | Sort-Object FullName -Unique | Select-Object -First 20 | ForEach-Object { Write-Host ("  " + $_.FullName) }
    }
  }
  if (-not $Gguf -or -not (Test-Path $Gguf)) {
    throw "Nem talalom a gemma-4-12b-heretic .gguf fajlt egyik meghajton sem. Ha megvan, add meg: -CsakModell -Gguf 'D:\ut\a\fajlhoz.gguf'"
  }
  Write-Host "GGUF: $Gguf"
  $mf = Join-Path $env:TEMP "helyi-agent.Modelfile"
  "FROM `"$Gguf`"`nPARAMETER num_ctx $Kontextus`n" | Set-Content -Path $mf -Encoding ASCII
  ollama create $Modell -f $mf
  if ($LASTEXITCODE -ne 0) { throw "Az ollama create nem sikerult (lasd fent). Lehet, hogy frissiteni kell az Ollamat: winget upgrade Ollama.Ollama" }
}
Write-Host "Proba-kerdes a modellnek..."
$valasz = Invoke-RestMethod "http://localhost:11434/v1/chat/completions" -Method Post -ContentType "application/json" -TimeoutSec 300 `
  -Body (@{ model = $Modell; messages = @(@{ role = "user"; content = "Valaszolj egy szoval: mukodsz?" }) } | ConvertTo-Json -Depth 5)
Write-Host ("A modell valasza: " + $valasz.choices[0].message.content)

# ---- 3. A GitHub runner ----
Lepes "GitHub runner"
if (Test-Path "$RunnerMappa\.runner") { Write-Host "Mar be van kotve ($RunnerMappa)." }
elseif (-not $Token) {
  Write-Host "Kimaradt: nincs -Token. Nyisd meg: $Repo/settings/actions/runners/new" -ForegroundColor Yellow
  Write-Host "es a config.cmd sorbol a --token utani reszt add meg: -Token XXXX" -ForegroundColor Yellow
  exit 0
}
else {
  New-Item -ItemType Directory -Force -Path $RunnerMappa | Out-Null
  Set-Location $RunnerMappa
  $rel = Invoke-RestMethod "https://api.github.com/repos/actions/runner/releases/latest" -Headers @{ "User-Agent" = "helyi-agent" }
  $asset = $rel.assets | Where-Object { $_.name -match "^actions-runner-win-x64-.*\.zip$" } | Select-Object -First 1
  Write-Host "Letoltes: $($asset.name)"
  Invoke-WebRequest $asset.browser_download_url -OutFile "$RunnerMappa\runner.zip"
  Expand-Archive "$RunnerMappa\runner.zip" -DestinationPath $RunnerMappa -Force
  Remove-Item "$RunnerMappa\runner.zip"
  & .\config.cmd --unattended --url $Repo --token $Token --labels helyi-agent --name "$env:COMPUTERNAME-helyi-agent" --runasservice --replace
  if ($LASTEXITCODE -ne 0) { throw "A runner bekotese nem sikerult. A token 1 oraig el: kerj ujat a runners/new oldalon." }
}

Lepes "KESZ"
Write-Host "A gep kesz. Proba: nyiss egy issue-t, es tedd ra az 'agent' cimket." -ForegroundColor Green
