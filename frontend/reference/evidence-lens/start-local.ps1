# Keeps the existing public Express reader in this terminal. The lens preview can run separately.
[CmdletBinding()]
param(
    [string]$AtlasRoot,
    [string]$Node
)
$ErrorActionPreference = 'Stop'
$lens = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
if (!$AtlasRoot) { $AtlasRoot = Join-Path (Split-Path $lens) 'zjjinkuangye-geological-expedition-atlas' }
$atlas = (Resolve-Path -LiteralPath $AtlasRoot).Path
if (!(Test-Path -LiteralPath (Join-Path $atlas 'frontend/dist/index.html'))) {
    throw 'Existing Atlas reader build missing. Supply its worktree with -AtlasRoot.'
}
if (!$Node) {
    $runtime = Join-Path (Split-Path (Split-Path $lens)) 'zjjinkuangye-react/.local/node24/package/bin/node.exe'
    $Node = if (Test-Path -LiteralPath $runtime) { $runtime } else { (Get-Command node -CommandType Application).Source }
}
$existing = $null
try { $existing = Invoke-RestMethod -Uri 'http://127.0.0.1:3051/api/v1/documents?pageSize=1' -TimeoutSec 2 } catch {}
if ($null -ne $existing.total -and $null -ne $existing.items) {
    Write-Host '本地公共馆藏服务已运行。'
    return
}
$env:DATABASE_URL = 'postgresql://postgres@127.0.0.1:55461/atlas_shared?options=-c%20default_transaction_read_only%3Don'
$env:HOST = '127.0.0.1'
$env:PORT = '3051'
$env:PUBLIC_ORIGIN = 'http://127.0.0.1:3051'
# The existing Express entry requires this setting. Only this process receives the disposable value.
$env:ADMIN_PASSWORD = [Guid]::NewGuid().ToString('N')
Push-Location $atlas
try {
    & $Node -e 'const {Client}=require("pg");const c=new Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:3000});(async()=>{await c.connect();try{const r=await c.query("SHOW transaction_read_only");if(r.rows[0].transaction_read_only!=="on")throw Error("Read-only connection required");await c.query("SELECT id FROM documents LIMIT 1")}finally{await c.end()}})().catch(e=>{console.error(e.code??"Local catalogue unavailable");process.exitCode=1})'
    if ($LASTEXITCODE -ne 0) { throw 'The existing local atlas_shared catalogue must be available on port 55461.' }
    Write-Host '本机 Express 使用只读连接读取 atlas_shared。保留此终端即可持续服务。'
    & $Node backend/src/index.ts
    if ($LASTEXITCODE -ne 0) { throw 'Local Express reader stopped with an error.' }
} finally { Pop-Location }
