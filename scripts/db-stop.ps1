$root = Split-Path -Parent $PSScriptRoot
$pgBin = "C:\Program Files\PostgreSQL\18\bin"
$dataDir = Join-Path $root ".local-postgres\data"
& "$pgBin\pg_ctl.exe" -D $dataDir stop
