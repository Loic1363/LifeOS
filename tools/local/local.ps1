$env:LIFEOS_PREVIEW_STARTED_AT = [DateTimeOffset]::Now.ToUnixTimeMilliseconds().ToString()
. (Join-Path $PSScriptRoot "preview-steps.ps1")

$total = 8
try {
    Enter-Repository
    Write-Line "LifeOS local preview: fictional demo data in the database lifeos_preview." White

    Write-Step 1 $total "Checking Node.js, .env and the ports of the web app and the API"
    Assert-Node
    Assert-EnvironmentFile
    Assert-PortsFree

    Write-Step 2 $total "Checking Docker Desktop"
    Start-DockerEngine

    Write-Step 3 $total "Starting the local database container"
    Start-DatabaseContainer

    Write-Step 4 $total "Checking the dependencies"
    Install-Dependencies

    Write-Step 5 $total "Preparing the database lifeos_preview"
    Initialize-PreviewDatabase

    Write-Step 6 $total "Applying the migrations to lifeos_preview"
    Update-PreviewSchema

    Write-Step 7 $total "Loading the demo data if lifeos_preview is empty or ends before today"
    Import-DemoData

    Write-Step 8 $total "Starting the API and the web app"
    Start-PreviewServices
    exit 0
}
catch {
    Write-Failure $_.Exception
    Wait-ForEnter
    exit 1
}
