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
if (!$env:LENS_PROVIDER) { $env:LENS_PROVIDER='groq' }
if ($env:LENS_PROVIDER -eq 'groq') {
  # This optional file holds only verified account metadata and approved public record IDs.
  $profilePath=Join-Path $root '.local/lens/verified-groq.json'
  if (Test-Path -LiteralPath $profilePath) {
    $profileData=Get-Content -LiteralPath $profilePath -Raw | ConvertFrom-Json
    if (!$env:GROQ_MODEL) { $env:GROQ_MODEL=$profileData.model }
    if (!$env:GROQ_FREE_VERIFIED_ON) { $env:GROQ_FREE_VERIFIED_ON=$profileData.verifiedUTC }
    if (!$env:LENS_PUBLIC_IDS) { $env:LENS_PUBLIC_IDS=$profileData.publicIds -join ',' }
    if (!$env:LENS_RESEARCH_ACCEPTED -and $profileData.accepted -eq $true) { $env:LENS_RESEARCH_ACCEPTED='1' }
  }
  if (!$env:GROQ_API_KEY) { $env:GROQ_API_KEY=[Environment]::GetEnvironmentVariable('GROQ_API_KEY','User') }
  if ($env:GROQ_API_KEY -and $env:GROQ_FREE_VERIFIED_ON -eq [DateTime]::UtcNow.ToString('yyyy-MM-dd')) {
    $selected = & $Node (Join-Path $root 'backend/src/selectGroqModel.ts')
    if ($LASTEXITCODE -ne 0) { throw 'Groq 模型目录核验失败，请检查账户权限与网络。' }
    $env:GROQ_MODEL=$selected
  }
}
$env:DATABASE_URL='postgresql://postgres@127.0.0.1:55461/atlas_shared?options=-c%20default_transaction_read_only%3Don'
$env:ADMIN_PASSWORD=[Guid]::NewGuid().ToString('N')
$env:HOST='127.0.0.1'
$env:PORT="$Port"
$env:PUBLIC_ORIGIN="http://127.0.0.1:$Port"
Push-Location $root
try { & $Node backend/src/index.ts } finally { Pop-Location }
