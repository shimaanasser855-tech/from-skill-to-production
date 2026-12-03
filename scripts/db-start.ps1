$root = Split-Path -Parent $PSScriptRoot
$pgBin = "C:\Program Files\PostgreSQL\18\bin"
$dataDir = Join-Path $root ".local-postgres\data"
$logFile = Join-Path $root ".local-postgres\pg.log"
& "$pgBin\pg_ctl.exe" -D $dataDir -l $logFile -o "-p 5433" start
