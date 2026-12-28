# Run only for users who enabled install-on-quit. Never install an unverified asset.
$ErrorActionPreference = 'Stop'
$repo = 'AryanSingh2k4/vulcan'
$gh = Join-Path $env:ProgramFiles 'GitHub CLI\gh.exe'
$work = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
try {
    $release = & $gh api "repos/$repo/releases/latest" | ConvertFrom-Json
    if ($LASTEXITCODE -ne 0 -or $release.tag_name -notmatch '^v(\d+\.\d+\.\d+)(?:-vulcan\.\d+\.\d+)?$') { return }
    $version = $Matches[1]
    if ($release.body -notmatch '^Vulcan build (\d+\.\d+) ') { return }
    $build = $Matches[1]
    if ([version]$build -le [version]$env:VULCAN_BUILD) { return }
    $asset = "Vulcan-$version-windows-x64-setup.exe"
    $metadata = @($release.assets | Where-Object name -eq $asset)
    if ($metadata.Count -ne 1) { throw 'Missing installer' }
    New-Item -ItemType Directory -Path $work | Out-Null
    $exe = Join-Path $work $asset
    & $gh release download $release.tag_name -R $repo -p $asset -D $work
    if ($LASTEXITCODE -ne 0 -or "sha256:$((Get-FileHash $exe).Hash)" -ne $metadata[0].digest) { throw 'Invalid digest' }
    & $gh attestation verify $exe --repo $repo --signer-workflow "$repo/.github/workflows/token-windows.yml" --source-ref refs/heads/main --deny-self-hosted-runners
    if ($LASTEXITCODE -ne 0) { throw 'Could not verify the GitHub build' }
    if (Get-Process -Name opencode-desktop -ErrorAction SilentlyContinue) { return }
    $result = Start-Process -FilePath $exe -ArgumentList '--silent' -Wait -PassThru
    if ($result.ExitCode -ne 0) { throw "Installer exit $($result.ExitCode)" }
} catch {
    Set-Content -LiteralPath (Join-Path $env:LOCALAPPDATA 'Vulcan-update-error.log') -Value $_.Exception.Message
} finally {
    if (Test-Path -LiteralPath $work) { Remove-Item -LiteralPath $work -Recurse -Force }
}
