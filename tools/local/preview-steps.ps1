Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$script:RepositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$script:PreviewCli = Join-Path $script:RepositoryRoot "apps\api\scripts\preview\preview.ts"
$script:DockerWaitSeconds = 120
$script:RequiredNodeMajor = 26
$script:InstallNeededExitCode = 3

class PreviewStepFailure : System.Exception {
    [string] $Advice
    PreviewStepFailure([string] $message, [string] $advice) : base($message) {
        $this.Advice = $advice
    }
}

function Stop-Preview([string] $Message, [string] $Advice) {
    throw [PreviewStepFailure]::new($Message, $Advice)
}

function Write-Line([string] $Text, [System.ConsoleColor] $Color = $Host.UI.RawUI.ForegroundColor) {
    $Host.UI.WriteLine($Color, $Host.UI.RawUI.BackgroundColor, $Text)
}

function Write-Step([int] $Number, [int] $Total, [string] $Text) {
    Write-Line ""
    Write-Line ("[{0}/{1}] {2}" -f $Number, $Total, $Text) Cyan
}

function Write-Done([string] $Text) {
    Write-Line ("      {0}" -f $Text) Green
}

function Invoke-Quietly([string] $CommandLine) {
    & cmd.exe /d /c "$CommandLine >nul 2>nul"
    return ($LASTEXITCODE -eq 0)
}

function Invoke-PreviewCli([string] $Command) {
    & node $script:PreviewCli $Command
    $script:PreviewExitCode = $LASTEXITCODE
}

function Enter-Repository {
    Set-Location -LiteralPath $script:RepositoryRoot
    $Host.UI.RawUI.WindowTitle = "LifeOS preview"
}

function Assert-Node {
    if ($null -eq (Get-Command node -ErrorAction SilentlyContinue)) {
        Stop-Preview "Node.js is not installed." "Install Node.js $script:RequiredNodeMajor from https://nodejs.org, then start again."
    }
    $version = (& node -p "process.versions.node").Trim()
    $major = [int]($version.Split(".")[0])
    if ($major -ne $script:RequiredNodeMajor) {
        Stop-Preview "LifeOS needs Node.js $script:RequiredNodeMajor; this computer has Node.js $version." "Install Node.js $script:RequiredNodeMajor from https://nodejs.org, then start again."
    }
}

function Assert-EnvironmentFile {
    if (-not (Test-Path -LiteralPath (Join-Path $script:RepositoryRoot ".env"))) {
        Stop-Preview "The file .env is missing." "Copy .env.example to .env, fill in the database settings, then start again."
    }
}

function Assert-PortsFree {
    Invoke-PreviewCli "ports"
    $code = $script:PreviewExitCode
    if ($code -ne 0) {
        Stop-Preview "A port the preview needs is in use." "Close the program named above, then start again."
    }
}

function Find-DockerDesktop {
    $candidates = @(
        (Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe"),
        (Join-Path $env:LOCALAPPDATA "Programs\DockerDesktop\Docker Desktop.exe")
    )
    foreach ($candidate in $candidates) {
        if (Test-Path -LiteralPath $candidate) {
            return $candidate
        }
    }
    return $null
}

function Add-DockerToPath([string] $DesktopPath) {
    if ($null -ne (Get-Command docker -ErrorAction SilentlyContinue)) {
        return
    }
    $bin = Join-Path (Split-Path -Parent $DesktopPath) "resources\bin"
    if (Test-Path -LiteralPath $bin) {
        $env:Path = "$bin;$env:Path"
    }
}

function Test-DockerEngine {
    if ($null -eq (Get-Command docker -ErrorAction SilentlyContinue)) {
        return $false
    }
    return (Invoke-Quietly "docker info")
}

function Start-DockerEngine {
    $desktop = Find-DockerDesktop
    if ($null -ne $desktop) {
        Add-DockerToPath $desktop
    }
    if (Test-DockerEngine) {
        Write-Done "Docker is running."
        return
    }
    if ($null -eq $desktop) {
        Stop-Preview "Docker Desktop is not installed in its usual place." "Install Docker Desktop from https://www.docker.com/products/docker-desktop, start it once, then start again."
    }
    Write-Done "Starting Docker Desktop (this can take a minute)..."
    Start-Process -FilePath $desktop | Out-Null
    $deadline = (Get-Date).AddSeconds($script:DockerWaitSeconds)
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Seconds 2
        if (Test-DockerEngine) {
            Write-Done "Docker is running."
            return
        }
    }
    Stop-Preview "Docker Desktop did not answer within $($script:DockerWaitSeconds / 60) minutes." "Open Docker Desktop, wait until it shows that the engine is running, then start again."
}

function Start-DatabaseContainer {
    & npm.cmd run db:up
    if ($LASTEXITCODE -ne 0) {
        Stop-Preview "The local database container did not start." "Open Docker Desktop, look at the logs of the lifeos postgres container, then start again."
    }
    Write-Done "The database container is running."
}

function Install-Dependencies {
    Invoke-PreviewCli "dependencies"
    $code = $script:PreviewExitCode
    if ($code -eq 0) {
        return
    }
    if ($code -ne $script:InstallNeededExitCode) {
        Stop-Preview "Checking the installed dependencies failed." "Read the message above, then start again."
    }
    Write-Done "Installing dependencies with npm ci (a few minutes the first time)..."
    & npm.cmd ci --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) {
        Stop-Preview "Installing the dependencies failed." "Close every program that runs from this folder (terminals with npm run dev, test runners), then start again."
    }
    Invoke-PreviewCli "dependencies-installed"
    $code = $script:PreviewExitCode
    if ($code -ne 0) {
        Stop-Preview "Recording the installed dependencies failed." "Read the message above, then start again."
    }
    Write-Done "Dependencies are installed."
}

function Initialize-PreviewDatabase {
    Invoke-PreviewCli "database"
    $code = $script:PreviewExitCode
    if ($code -ne 0) {
        Stop-Preview "The database lifeos_preview could not be prepared." "Check that Docker Desktop is running and that DATABASE_URL in .env points to the local database, then start again."
    }
}

function Update-PreviewSchema {
    Invoke-PreviewCli "migrate"
    $code = $script:PreviewExitCode
    if ($code -ne 0) {
        Stop-Preview "Applying the migrations to lifeos_preview failed." "Read the message above. If the branch changed its migrations, run local-reset.cmd for a fresh preview database."
    }
    Write-Done "lifeos_preview is up to date."
}

function Import-DemoData {
    Invoke-PreviewCli "demo-data"
    $code = $script:PreviewExitCode
    if ($code -ne 0) {
        Stop-Preview "Loading the demo data failed." "Read the message above, then run local-reset.cmd for a fresh preview database."
    }
}

function Reset-PreviewDatabase {
    Invoke-PreviewCli "reset"
    $code = $script:PreviewExitCode
    if ($code -ne 0) {
        Stop-Preview "The preview database was not reset." "Read the message above. Nothing is reset unless lifeos_preview is typed exactly."
    }
}

function Start-PreviewServices {
    Invoke-PreviewCli "run"
    $code = $script:PreviewExitCode
    if ($code -ne 0) {
        Stop-Preview "The preview stopped with an error." "Read the [api] and [web] lines above for the reason, then start again."
    }
}

function Wait-ForEnter {
    Write-Line ""
    Read-Host "Press Enter to close this window" | Out-Null
}

function Write-Failure([System.Exception] $Failure) {
    Write-Line ""
    Write-Line ("Stopped: {0}" -f $Failure.Message) Red
    if ($Failure -is [PreviewStepFailure]) {
        Write-Line ("What to do: {0}" -f $Failure.Advice) Yellow
    }
}
