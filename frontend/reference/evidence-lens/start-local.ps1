# Serve the built Atlas and independent lens on one origin, using the local read-only collection.
[CmdletBinding()]
param([int]$Port=5284,[string]$Node)
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
if (!$Node) {
  $runtime=Join-Path (Split-Path (Split-Path $root)) 'zjjinkuangye-react/.local/node24/package/bin/node.exe'
  $Node=if(Test-Path $runtime){$runtime}else{(Get-Command node -CommandType Application).Source}
}
if (!(Test-Path (Join-Path $root 'frontend/dist/reference/evidence-lens/index.html'))) {
  throw '先在项目根目录运行 npm run build。'
}
$env:DATABASE_URL='postgresql://postgres@127.0.0.1:55461/atlas_shared?options=-c%20default_transaction_read_only%3Don'
$env:ADMIN_PASSWORD=[Guid]::NewGuid().ToString('N')
$env:HOST='127.0.0.1'
$env:PORT="$Port"
$env:PUBLIC_ORIGIN="http://127.0.0.1:$Port"
Push-Location $root
try { & $Node backend/src/index.ts } finally { Pop-Location }
