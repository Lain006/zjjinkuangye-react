param(
    [string]$Node = 'node',
    [string]$PgCtl = 'pg_ctl'
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$nodeExe = (Get-Command $Node -CommandType Application).Source
$pgExe = (Get-Command $PgCtl -CommandType Application).Source
$pgData = Join-Path $root '.local/global-atlas-pg'
$pgLog = Join-Path $root '.local/journal-pg.log'
if (!(Test-Path -LiteralPath (Join-Path $pgData 'PG_VERSION'))) {
    throw 'The existing atlas_shared PostgreSQL cluster is required in .local/global-atlas-pg.'
}

Push-Location $root
try {
    & $pgExe status -D $pgData *> $null
    if ($LASTEXITCODE -ne 0) {
        & $pgExe start -D $pgData -l $pgLog -o '-p 55461 -h 127.0.0.1' -w
        if ($LASTEXITCODE -ne 0) { throw 'Local PostgreSQL startup failed. See .local/journal-pg.log.' }
    }

    & $nodeExe -e 'const {Client}=require("pg"); const p=new Client({host:"127.0.0.1",port:55461,database:"atlas_shared",user:"postgres",connectionTimeoutMillis:3000}); (async()=>{await p.connect();try{await p.query("SELECT id FROM documents LIMIT 1")}finally{await p.end()}})().catch(e=>{console.error(e.code ?? e.message);process.exitCode=1})'
    if ($LASTEXITCODE -ne 0) { throw 'Cannot read the existing atlas_shared catalogue on port 55461.' }

    $env:PATH = (Split-Path $nodeExe) + [IO.Path]::PathSeparator + $env:PATH
    $env:DATABASE_URL = 'postgresql://postgres@127.0.0.1:55461/atlas_shared'
    $env:ADMIN_PASSWORD = [guid]::NewGuid().ToString('N')
    $env:HOST = '127.0.0.1'
    $env:PORT = '3051'
    $env:PUBLIC_ORIGIN = 'http://127.0.0.1:5233'
    $env:VITE_API_PROXY_TARGET = 'http://127.0.0.1:3051'
    $config = 'frontend/reference/expedition-journal/vite.config.ts'
    & $nodeExe node_modules/vite/bin/vite.js build --config $config
    if ($LASTEXITCODE -ne 0) { throw 'Journal preview build failed.' }

    & $nodeExe node_modules/concurrently/dist/bin/concurrently.js --kill-others --names API,PREVIEW 'node backend/src/index.ts' "node node_modules/vite/bin/vite.js preview --config $config"
    if ($LASTEXITCODE -ne 0) { throw 'The preview or API exited. Check the process output and local ports 5233 and 3051.' }
}
finally {
    Pop-Location
}
