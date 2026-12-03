param([string]$Node = 'node')
$secure = Read-Host '设置本次本机验收口令（至少 12 位）' -AsSecureString
$env:REGISTRY_A2_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $secure).Password
try { & $Node (Join-Path $PSScriptRoot 'preview.mjs') }
finally { Remove-Item Env:REGISTRY_A2_ADMIN_PASSWORD -ErrorAction SilentlyContinue }
