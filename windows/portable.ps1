param(
    [string]$Payload="$PSScriptRoot\..\..\payload",
    [string]$OutputDirectory="$PSScriptRoot\..\..\release"
)
$ErrorActionPreference='Stop'
$Payload=(Get-Item -LiteralPath $Payload).FullName
$OutputDirectory=[System.IO.Directory]::CreateDirectory($OutputDirectory).FullName
if (Test-Path "$Payload\Data") {throw 'Never ship user data. Use a clean payload folder.'}
if (!(Test-Path "$Payload\Dusk Community.exe")) {throw 'Build the desktop app first.'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=Join-Path $OutputDirectory 'Dusk-Portable.zip'
[IO.Compression.ZipFile]::CreateFromDirectory($Payload,$zip,[IO.Compression.CompressionLevel]::Optimal,$false)
$archive=[IO.Compression.ZipFile]::Open($zip,[IO.Compression.ZipArchiveMode]::Update)
try {
    $writer=[IO.StreamWriter]::new($archive.CreateEntry('portable.txt').Open())
    try { $writer.WriteLine('Dusk Community portable. Extract all files to a writable folder and open Dusk Community.exe. Keep this marker for portable mode. The Data folder holds browser and update files. Start Ollama separately or set your server in Settings.') }
    finally { $writer.Dispose() }
} finally { $archive.Dispose() }
