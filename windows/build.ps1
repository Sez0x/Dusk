param(
  [string]$Payload = (Join-Path $PSScriptRoot '..\..\payload'),
  [string]$Tools = (Join-Path $PSScriptRoot '..\..\tools'),
  [string]$NodeDirectory
)
$ErrorActionPreference='Stop'
$repo=Split-Path $PSScriptRoot -Parent
$wv='1.0.4402.50'
$node='24.24.0'
$fx="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
New-Item -ItemType Directory -Force -Path $Tools,"$Payload\app\ui","$Payload\runtime" | Out-Null
$Payload=(Resolve-Path $Payload).Path
$Tools=(Resolve-Path $Tools).Path
function Get-DependencyArchive($Url,$File) {
    if (-not (Test-Path $File)) { Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile $File }
}
Get-DependencyArchive "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$wv/microsoft.web.webview2.$wv.nupkg" "$Tools\webview.zip"
if ((Get-FileHash "$Tools\webview.zip").Hash -ne 'CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B') { throw 'Unexpected WebView2 archive' }
Expand-Archive -LiteralPath "$Tools\webview.zip" -DestinationPath "$Tools\webview" -Force
if (-not $NodeDirectory) {
    Get-DependencyArchive "https://nodejs.org/dist/v$node/node-v$node-win-x64.zip" "$Tools\node-$node.zip"
    Expand-Archive -LiteralPath "$Tools\node-$node.zip" -DestinationPath $Tools -Force
    $NodeDirectory="$Tools\node-v$node-win-x64"
}
if ((Get-FileHash "$NodeDirectory\node.exe").Hash -ne '48D1892809AC34D21AED7B21B3FBF6D6A4273B34A6637215E02F2D8FCEFCB38E') { throw 'Unexpected Node executable' }
Copy-Item "$NodeDirectory\node.exe","$NodeDirectory\LICENSE" "$Payload\runtime"
Copy-Item "$Tools\webview\lib\net462\Microsoft.Web.WebView2.Core.dll","$Tools\webview\lib\net462\Microsoft.Web.WebView2.WinForms.dll","$Tools\webview\runtimes\win-x64\native\WebView2Loader.dll" $Payload
Copy-Item "$Tools\webview\LICENSE.txt" "$Payload\WebView2-LICENSE.txt"
Copy-Item "$Tools\webview\NOTICE.txt" "$Payload\WebView2-NOTICE.txt"
Copy-Item "$PSScriptRoot\Dusk.ico","$repo\LICENSE" $Payload
foreach ($name in 'dusk.mjs','project.mjs','ollama.mjs','updates.mjs','package.json','ui/app.js','ui/index.html','ui/style.css') { Copy-Item "$repo\$name" "$Payload\app\$name" }
Copy-Item "$PSScriptRoot\desktop.mjs","$PSScriptRoot\desktop.js" "$Payload\app"
& "$fx\csc.exe" /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 "/out:$Payload\Dusk Community.exe" "/win32icon:$PSScriptRoot\Dusk.ico" "/win32manifest:$PSScriptRoot\app.manifest" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/reference:$Payload\Microsoft.Web.WebView2.Core.dll" "/reference:$Payload\Microsoft.Web.WebView2.WinForms.dll" "$PSScriptRoot\DuskWindow.cs"
if ($LASTEXITCODE) {throw 'Desktop launcher compilation failed'}
