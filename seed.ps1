Write-Host "=================================" -ForegroundColor Cyan
Write-Host "Starting Prisma Database Seeder" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan

$dockerContainer = $null
try {
    $containers = docker ps --format '{{.Names}}' 2>$null
    if ($containers -match "^hrms2_backend$") {
        $dockerContainer = "hrms2_backend"
    } elseif ($containers -match "^hrms_backend$") {
        $dockerContainer = "hrms_backend"
    }
} catch {}

if ($dockerContainer) {
    Write-Host "Detected running Docker container '$dockerContainer'." -ForegroundColor Yellow
    Write-Host "Executing Prisma db seed inside container..." -ForegroundColor Yellow
    docker exec $dockerContainer npx prisma db seed
} else {
    Write-Host "No running container 'hrms_backend' detected." -ForegroundColor Yellow
    Write-Host "Executing local Prisma db seed in backend directory..." -ForegroundColor Yellow
    Set-Location -Path "$PSScriptRoot\backend"
    npx prisma db seed
}

Write-Host "=================================" -ForegroundColor Green
Write-Host "Database seeding finished successfully!" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green
