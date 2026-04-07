$files = Get-ChildItem -Path "c:\ResumeProjects\gym-management-system\gym-backend\src" -Recurse -Include *.js
foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    if ($content -match 'error: error\.message') {
        $newContent = $content -replace 'error: error\.message', '...(process.env.NODE_ENV === ''development'' && { error: error.message })'
        Set-Content -Path $file.FullName -Value $newContent -NoNewline
        Write-Host "Fixed: $($file.Name)"
    }
}
Write-Host "Done!"
