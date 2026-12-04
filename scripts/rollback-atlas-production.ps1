param(
  [Parameter(Mandatory)][string]$OperationsDirectory,
  [string]$ReconciliationProof,
  [switch]$Execute
)
$ErrorActionPreference = 'Stop'
$ops = (Resolve-Path -LiteralPath $OperationsDirectory).Path
$service = 'srv-dc1veqp42hec738ii7j0'
$legacyCommit = 'a1b716e502363e1dc1e19a51da961b0847e53b61'
$root = 'https://zjjinkuangye-react.onrender.com'
$cli = Join-Path $ops '../atlas-p2/render-cli/render.exe'
$environment = Join-Path $ops 'render-production-env.ps1'
$api = Join-Path $ops 'render-cutover.exe'
foreach ($file in @($cli, $environment, $api, (Join-Path $ops 'legacy-render-secure-rollback.dpapi'))) {
  if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Required operational artifact is unavailable: $([IO.Path]::GetFileName($file))" }
}
$settings = (& $api state $service | Out-String | ConvertFrom-Json)
if ($LASTEXITCODE -ne 0 -or $settings.Name -ne 'zjjinkuangye-react' -or
    $settings.Branch -ne 'main' -or $settings.AutoDeploy -ne 'no' -or
    $settings.ServiceDetails.Plan -ne 'free' -or
    $settings.ServiceDetails.EnvSpecificDetails.DockerCommand -ne 'node backend/dist/index.js') {
  throw 'The service is outside the approved rollback configuration.'
}
if (!$Execute) {
  Write-Output "Rollback target verified. Service $service, version $legacyCommit, legacy Neon main/zj_course."
  return
}
if (!$ReconciliationProof) { throw 'Provide the verified post-cutover write reconciliation receipt.' }
$receipt = Get-Content -LiteralPath $ReconciliationProof -Raw | ConvertFrom-Json
if ($receipt.writesFrozen -ne $true -or $receipt.v2BackupRestored -ne $true -or
    $receipt.legacyTargetChecked -ne $true -or $receipt.deltaRetainedOrReplayed -ne $true) {
  throw 'Rollback is blocked until the write freeze, recoverable backup and post-cutover delta are verified.'
}
$expectedCount = [int]$receipt.legacyExpectedPublished
if ($expectedCount -lt 1) { throw 'Missing expected legacy catalogue count in reconciliation receipt.' }
& $environment restore
if ($LASTEXITCODE -ne 0) { throw 'Restoring the original environment failed. Preserve the active service.' }
& $cli deploys create $service --commit $legacyCommit --output json --confirm --wait *> $null
if ($LASTEXITCODE -ne 0) { throw 'V1 deployment was not confirmed. Inspect the active deployment before opening writes.' }
$active = (& $cli deploys list $service --output json | Out-String | ConvertFrom-Json |
  Where-Object status -eq 'live' | Select-Object -First 1)
if ($active.commit.id -ne $legacyCommit) { throw 'The active application is outside the approved rollback target.' }
$healthy = Invoke-RestMethod -Uri "$root/api/v1/health" -TimeoutSec 60
$catalogue = Invoke-RestMethod -Uri "$root/api/v1/documents?pageSize=1" -TimeoutSec 60
if ($healthy.status -ne 'ok' -or $catalogue.total -ne $expectedCount) {
  throw 'Legacy health or reconciled catalogue failed. Keep writes frozen.'
}
Write-Output "Legacy application and reconciled catalogue available at $root."
