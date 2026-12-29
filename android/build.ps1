[CmdletBinding()]
param(
    [string]$Jdk = $env:JAVA_HOME,
    [string]$Sdk = $env:ANDROID_HOME,
    [string]$BuildTools,
    [string]$Platform,
    [string]$OutputDirectory = "$PSScriptRoot\..\..\release",
    [string]$SigningDirectory = "$env:USERPROFILE\.dusk-community-signing",
    [switch]$InitializeSigningKey
)
$ErrorActionPreference = 'Stop'
if (!$Sdk) { $Sdk = "$env:LOCALAPPDATA\Android\Sdk" }
if (!$BuildTools) { $BuildTools = "$Sdk\build-tools\35.0.1" }
if (!$Platform) { $Platform = "$Sdk\platforms\android-35\android.jar" }
$java = "$Jdk\bin\java.exe"
$keytool = "$Jdk\bin\keytool.exe"
$aapt = "$BuildTools\aapt2.exe"
$align = "$BuildTools\zipalign.exe"
$d8 = "$BuildTools\lib\d8.jar"
$lambdas = "$BuildTools\core-lambda-stubs.jar"
$signer = "$BuildTools\lib\apksigner.jar"
foreach ($file in $java,$keytool,"$Jdk\bin\javac.exe","$Jdk\bin\jar.exe",$aapt,$align,$d8,$lambdas,$signer,$Platform) {
    if (!(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing build tool: $file" }
}
function Invoke-DuskAndroidTool([string]$Exe, [string[]]$Arguments) {
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$(Split-Path $Exe -Leaf) failed ($LASTEXITCODE)." }
}

# The signing identity must survive reinstalls of the SDK and clean checkouts.
# Only create it by explicit request. Never replace a missing half of an existing pair.
$SigningDirectory = [IO.Path]::GetFullPath($SigningDirectory)
$repo = [IO.Path]::GetFullPath("$PSScriptRoot\..\")
if ($SigningDirectory.StartsWith($repo,[StringComparison]::OrdinalIgnoreCase)) {
    throw 'Store signing material outside the source tree.'
}
$store = "$SigningDirectory\dusk-community.p12"
$password = "$SigningDirectory\signing.pass"
$alias = 'dusk-community'
if ($InitializeSigningKey) {
    if (Test-Path -LiteralPath $SigningDirectory) { throw 'Signing directory already exists. Omit -InitializeSigningKey to reuse it.' }
    $owner = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $permissions = [Security.AccessControl.DirectorySecurity]::new()
    $permissions.SetAccessRuleProtection($true, $false)
    $permissions.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new(
        $owner, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow'))
    $privateFolder = New-Item -ItemType Directory -Path $SigningDirectory
    Set-Acl -LiteralPath $privateFolder.FullName -AclObject $permissions
    $bytes = [byte[]]::new(32)
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $rng.GetBytes($bytes)
        [IO.File]::WriteAllText($password, [Convert]::ToBase64String($bytes), [Text.Encoding]::ASCII)
    } finally {
        [Array]::Clear($bytes, 0, $bytes.Length)
        $rng.Dispose()
    }
    Invoke-DuskAndroidTool $keytool @('-genkeypair','-keystore',$store,'-storetype','PKCS12',
        '-storepass:file',$password,'-alias',$alias,'-keyalg','RSA','-keysize','3072',
        '-sigalg','SHA256withRSA','-validity','10000','-dname','CN=Dusk Community,O=Draftworks')
}
if (!(Test-Path -LiteralPath $store -PathType Leaf) -or !(Test-Path -LiteralPath $password -PathType Leaf)) {
    throw 'Signing material missing. Restore your backup, or use -InitializeSigningKey for a new signing identity.'
}

$OutputDirectory = [IO.Directory]::CreateDirectory($OutputDirectory).FullName
$temp = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')
$id = 'DuskAndroid-' + [Guid]::NewGuid().ToString('N')
$work = [IO.Directory]::CreateDirectory("$temp\$id").FullName
try {
    foreach ($directory in 'res\drawable','res\mipmap-anydpi-v26','classes','dex') {
        [void][IO.Directory]::CreateDirectory("$work\$directory")
    }
    Copy-Item -LiteralPath "$PSScriptRoot\mark.xml","$PSScriptRoot\sky.xml" -Destination "$work\res\drawable"
    Copy-Item -LiteralPath "$PSScriptRoot\dusk.xml" -Destination "$work\res\mipmap-anydpi-v26"
    Invoke-DuskAndroidTool $aapt @('compile','--dir',"$work\res",'-o',"$work\res.zip")
    Invoke-DuskAndroidTool $aapt @('link','-I',$Platform,'--manifest',"$PSScriptRoot\AndroidManifest.xml",
        '-o',"$work\unsigned.apk","$work\res.zip")

    $sources = (Get-ChildItem -LiteralPath $PSScriptRoot -Filter '*.java' -File | Sort-Object Name).FullName
    Invoke-DuskAndroidTool "$Jdk\bin\javac.exe" (@('-encoding','UTF-8','-source','8','-target','8',
        '-Xlint:-options','-bootclasspath',"$Platform;$lambdas",'-d',"$work\classes") + @($sources))
    if (!(Test-Path "$work\classes\online\draftworks\dusk\community\DuskActivity.class")) {
        throw 'Launcher class missing. Check DuskActivity and its package.'
    }
    Invoke-DuskAndroidTool "$Jdk\bin\jar.exe" @('cf',"$work\classes.jar",'-C',"$work\classes",'.')
    Invoke-DuskAndroidTool $java @('-cp',$d8,'com.android.tools.r8.D8','--release','--min-api','26',
        '--lib',$Platform,'--output',"$work\dex","$work\classes.jar")
    Invoke-DuskAndroidTool "$Jdk\bin\jar.exe" @('uf',"$work\unsigned.apk",'-C',"$work\dex",'.')
    Invoke-DuskAndroidTool $align @('-P','16','4',"$work\unsigned.apk","$work\aligned.apk")

    $signed = "$work\Dusk-Android.apk"
    Invoke-DuskAndroidTool $java @('-jar',$signer,'sign','--ks',$store,'--ks-key-alias',$alias,
        '--ks-pass',"file:$password",'--v4-signing-enabled','false','--out',$signed,"$work\aligned.apk")
    Invoke-DuskAndroidTool $java @('-jar',$signer,'verify','--verbose','--print-certs',$signed)
    Invoke-DuskAndroidTool $align @('-c','-P','16','4',$signed)
    $summary = Invoke-DuskAndroidTool $aapt @('dump','badging',$signed)
    $summary | Select-String '^(package|minSdkVersion|targetSdkVersion|launchable-activity|uses-permission):'
    $manifest = Invoke-DuskAndroidTool $aapt @('dump','xmltree',$signed,'--file','AndroidManifest.xml')
    $permissions = @($summary | Where-Object { $_ -like 'uses-permission:*' })
    if ($permissions.Count -ne 1 -or $permissions[0] -notmatch "'android\.permission\.INTERNET'" -or
        !($manifest -match ':allowBackup\(.*\)=false') -or
        !($manifest -match ':usesCleartextTraffic\(.*\)=false') -or
        !($summary -match "^launchable-activity: name='online\.draftworks\.dusk\.community\.DuskActivity'")) {
        throw 'Unexpected launcher, network policy, backup setting or permissions in the packaged app.'
    }
    Copy-Item -LiteralPath $signed -Destination $OutputDirectory -Force
    Get-FileHash -LiteralPath "$OutputDirectory\Dusk-Android.apk" -Algorithm SHA256
} finally {
    if ((Resolve-Path -LiteralPath $work).Path -eq "$temp\$id") {
        Remove-Item -LiteralPath $work -Recurse -Force
    }
}
