# Run in PowerShell on Windows x64 with the .NET Framework 4.x compiler.
# Stage only redistributable files in -Payload. Every file there is embedded.
[CmdletBinding()]
param(
    [string]$Payload = "$PSScriptRoot\..\..\payload",
    [string]$OutputDirectory = "$PSScriptRoot\..\..\release",
    [string]$WixDirectory = "$PSScriptRoot\..\..\tools\wix",
    [string]$Version = (Get-Content "$PSScriptRoot\..\package.json" -Raw | ConvertFrom-Json).version
)
$ErrorActionPreference = 'Stop'
if ($Version -notmatch '^\d{1,3}\.\d{1,3}\.\d{1,5}$' -or
    ([version]$Version).Major -gt 255 -or ([version]$Version).Minor -gt 255 -or ([version]$Version).Build -gt 65534) {
    throw "Expected a three-part Windows Installer version, got '$Version'."
}

$Payload = (Get-Item -LiteralPath $Payload).FullName.TrimEnd('\')
foreach ($entry in 'Dusk Community.exe', 'Dusk.ico') {
    if (!(Test-Path -LiteralPath "$Payload\$entry" -PathType Leaf)) { throw "Missing $entry" }
}
$OutputDirectory = [IO.Directory]::CreateDirectory($OutputDirectory).FullName
$WixDirectory = [IO.Directory]::CreateDirectory($WixDirectory).FullName
foreach ($folder in $OutputDirectory, $WixDirectory) {
    if ("$folder\".StartsWith("$Payload\", [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Choose output and tool directories outside the payload.'
    }
}
if (!(Test-Path "$WixDirectory\candle.exe")) {
    $archive = "$WixDirectory\wix314-binaries.zip"
    Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/wixtoolset/wix3/releases/download/wix3141rtm/wix314-binaries.zip' -OutFile $archive
    if ((Get-FileHash $archive -Algorithm SHA256).Hash -ne '6AC824E1642D6F7277D0ED7EA09411A508F6116BA6FAE0AA5F2C7DAA2FF43D31') {
        throw 'Unexpected WiX 3.14.1 download.'
    }
    Expand-Archive -LiteralPath $archive -DestinationPath $WixDirectory
}
$compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (!(Test-Path $compiler)) { throw 'The .NET Framework x64 compiler was not found.' }

# Paths determine component identity across releases. The ProductCode changes
# with the release version, and the EXE embeds the exact same MSI as the standalone download.
function Get-DuskId([string]$Name) {
    $bytes = [Text.Encoding]::UTF8.GetBytes('Dusk Community x64/' + $Name.ToLowerInvariant())
    $hash = [Security.Cryptography.SHA256]::Create()
    try { return [Guid]::new([byte[]]($hash.ComputeHash($bytes)[0..15])) }
    finally { $hash.Dispose() }
}
function ConvertTo-WixAttribute([string]$Value) {
    return [Security.SecurityElement]::Escape($Value).Replace('$', '$$')
}

$build = [IO.Directory]::CreateDirectory((Join-Path $OutputDirectory ('.build-' + [Guid]::NewGuid().ToString('N')))).FullName
$product = Get-DuskId "version/$Version"
$document = [Text.StringBuilder]::new()
$null = $document.AppendLine('<Wix xmlns="http://schemas.microsoft.com/wix/2006/wi"><Fragment>')
$entries = Get-ChildItem -LiteralPath $Payload -Recurse -Force | Sort-Object FullName
$dirs = @{$Payload = 'INSTALLFOLDER'}
$components = [Collections.Generic.List[string]]::new()
foreach ($entry in $entries) {
    if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        throw "Links aren't supported in the payload: $($entry.FullName)"
    }
    $relative = $entry.FullName.Substring($Payload.Length + 1)
    if ($relative -eq 'Dusk Community.exe') { continue } # Launcher and shortcut share a component.
    $guid = Get-DuskId "file/$relative"
    $id = $guid.ToString('N')
    $name = ConvertTo-WixAttribute $entry.Name
    if ($entry.PSIsContainer) {
        $parent = $dirs[$entry.Parent.FullName]
        $dirs[$entry.FullName] = "Dir$id"
        $null = $document.AppendLine(('<DirectoryRef Id="{0}"><Directory Id="Dir{1}" Name="{2}"/></DirectoryRef>' -f $parent,$id,$name))
        continue
    }
    $directory = $dirs[$entry.DirectoryName]
    $source = ConvertTo-WixAttribute $entry.FullName
    $components.Add("Cmp$id")
    $null = $document.AppendLine(@"
    <DirectoryRef Id="$directory">
      <Component Id="Cmp$id" Guid="$guid" Win64="yes">
        <File Id="File$id" Name="$name" Source="$source"/>
        <RegistryValue Root="HKCU" Key="Software\Draftworks\Dusk Community\Files" Name="$id"
                       Type="integer" Value="1" KeyPath="yes"/>
      </Component>
    </DirectoryRef>
"@)
}
$null = $document.AppendLine('<DirectoryRef Id="INSTALLFOLDER"><Component Id="CleanFolders" Guid="36BADF61-D713-4517-8502-B07C1CEE9AFB" Win64="yes">')
$null = $document.AppendLine('<RegistryValue Root="HKCU" Key="Software\Draftworks\Dusk Community" Name="Version" Type="string" Value="[ProductVersion]" KeyPath="yes"/>')
foreach ($dir in @($dirs.Values) + 'UserPrograms' | Sort-Object) {
    $null = $document.AppendLine(('<RemoveFolder Id="Remove{0}" Directory="{0}" On="uninstall"/>' -f $dir))
}
$null = $document.AppendLine('</Component></DirectoryRef><ComponentGroup Id="Payload"><ComponentRef Id="CleanFolders"/>')
foreach ($id in $components) { $null = $document.AppendLine(('<ComponentRef Id="{0}"/>' -f $id)) }
$null = $document.AppendLine('</ComponentGroup></Fragment></Wix>')
Set-Content -LiteralPath "$build\Payload.wxs" -Value $document.ToString() -Encoding UTF8

$license = (Get-Content "$PSScriptRoot\..\LICENSE" -Raw).Trim().Replace('\','\\').Replace('{','\{').Replace('}','\}')
$license = $license -replace '\r?\n\r?\n','\par\par ' -replace '\r?\n',' '
Set-Content -LiteralPath "$build\License.rtf" -Value ('{\rtf1\ansi{\fonttbl\f0 Segoe UI;}\f0\fs18 ' + $license + '}') -Encoding ASCII
& "$WixDirectory\candle.exe" -nologo -arch x64 -ext "$WixDirectory\WixUIExtension.dll" "-dVersion=$Version" "-dProductCode=$product" "-dPayload=$Payload" "-dLicense=$build\License.rtf" -out "$build\" "$PSScriptRoot\installer.wxs" "$build\Payload.wxs"
if ($LASTEXITCODE) { throw 'WiX compilation failed.' }
# ICE91 warns about intentionally using LocalAppData in a per-user-only setup.
& "$WixDirectory\light.exe" -nologo -sice:ICE91 -ext "$WixDirectory\WixUIExtension.dll" -cultures:en-us -out "$build\Dusk-Setup.msi" "$build\installer.wixobj" "$build\Payload.wixobj"
if ($LASTEXITCODE) { throw 'WiX linking failed.' }

Set-Content "$build\Version.cs" -Value ('[assembly: System.Reflection.AssemblyVersion("' + $Version + '.0")]') -Encoding ASCII
& $compiler /nologo /target:winexe /platform:x64 /optimize+ /reference:System.Windows.Forms.dll "/win32icon:$Payload\Dusk.ico" "/resource:$build\Dusk-Setup.msi,Dusk-Setup.msi" "/out:$build\Dusk-Setup.exe" "$PSScriptRoot\Setup.cs" "$build\Version.cs"
if ($LASTEXITCODE) { throw 'Setup wrapper compilation failed.' }
foreach ($name in 'Dusk-Setup.msi', 'Dusk-Setup.exe') {
    Copy-Item -LiteralPath "$build\$name" -Destination "$OutputDirectory\$name" -Force
    Get-FileHash -LiteralPath "$OutputDirectory\$name" -Algorithm SHA256
}
foreach ($name in 'Dusk-Setup.msi','Dusk-Setup.exe','Dusk-Setup.wixpdb','Payload.wxs','Payload.wixobj','installer.wixobj','Version.cs','License.rtf') {
    [IO.File]::Delete("$build\$name")
}
[IO.Directory]::Delete($build)
Write-Host "Dusk Community $Version, product $product, $($components.Count + 1) files."
