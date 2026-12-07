$php = (Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages" -Directory -ErrorAction SilentlyContinue | Where-Object Name -like 'PHP.PHP*' | Select-Object -First 1)
$exe = if ($php) { Join-Path $php.FullName 'php.exe' } else { 'php' }
$ini = if ($php -and (Test-Path "$($php.FullName)\php.ini")) { @('-c', "$($php.FullName)\php.ini") } else { @() }
& $exe @ini -d upload_max_filesize=3M -d post_max_size=4M -S localhost:8000 -t "$PSScriptRoot\public" "$PSScriptRoot\public\index.php"
