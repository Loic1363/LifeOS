. (Join-Path $PSScriptRoot "preview-steps.ps1")

$total = 5
$succeeded = $false
try {
    Enter-Repository
    Write-Line "LifeOS local preview: reset of the database lifeos_preview." White

    Write-Step 1 $total "Checking Node.js and .env"
    Assert-Node
    Assert-EnvironmentFile

    Write-Step 2 $total "Checking Docker Desktop"
    Start-DockerEngine

    Write-Step 3 $total "Starting the local database container"
    Start-DatabaseContainer

    Write-Step 4 $total "Checking the dependencies"
    Install-Dependencies

    Write-Step 5 $total "Resetting lifeos_preview (asks for confirmation)"
    Reset-PreviewDatabase
    $succeeded = $true
    Write-Line ""
    Write-Line "Fresh demo data is in lifeos_preview. Start the preview with local.cmd." Green
}
catch {
    Write-Failure $_.Exception
}
Wait-ForEnter
if ($succeeded) { exit 0 } else { exit 1 }
