<#
.SYNOPSIS
  Verifies PE FileVersion and ProductVersion metadata for a Windows portable executable.
#>
param(
  [Parameter(Mandatory = $true)][string]$Path,
  [Parameter(Mandatory = $true)][string]$Version,
  [string]$ContextText = ''
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
  throw "Portable executable was not found: $Path"
}

$versionInfo = [System.Diagnostics.FileVersionInfo]::GetVersionInfo(
  (Resolve-Path -LiteralPath $Path).Path
)
$contextSuffix = if ([string]::IsNullOrWhiteSpace($ContextText)) {
  ''
} else {
  " for $ContextText"
}

foreach ($entry in @(
    @{ Name = 'FileVersion'; Value = $versionInfo.FileVersion },
    @{ Name = 'ProductVersion'; Value = $versionInfo.ProductVersion }
  )) {
  if ([string]::IsNullOrWhiteSpace($entry.Value) -or $entry.Value -ne $Version) {
    throw "Unexpected portable $($entry.Name)$($contextSuffix): expected $Version, got $($entry.Value)."
  }
}
