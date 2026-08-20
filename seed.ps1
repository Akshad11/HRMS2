Write-Host "=================================" -ForegroundColor Cyan
Write-Host "Starting Prisma Database Seeder" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan

$dockerRunning = $false
try {
    $containers = docker ps --format '{{.Names}}' 2>$null
    if ($containers -match "^hrms_backend$") {
        $dockerRunning = $true
    }
} catch {}

if ($dockerRunning) {
    Write-Host "Detected running Docker container 'hrms_backend'." -ForegroundColor Yellow
    Write-Host "Executing Prisma db seed inside container..." -ForegroundColor Yellow
    docker exec -t hrms_backend npx prisma db seed
} else {
    Write-Host "No running container 'hrms_backend' detected." -ForegroundColor Yellow
    Write-Host "Executing local Prisma db seed in backend directory..." -ForegroundColor Yellow
    Set-Location -Path "$PSScriptRoot\backend"
    npx prisma db seed
}

Write-Host "=================================" -ForegroundColor Green
Write-Host "Database seeding finished successfully!" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green
