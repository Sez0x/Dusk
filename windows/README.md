# Dusk Community for Windows x64

The WinForms launcher hosts the Dusk interface in WebView2. It starts the bundled Node.js process on loopback, opens the app after the server is listening and stops it when the window closes. Use **Open folder** to start a fresh project session. Save chat text before switching.

## Build

Use a clean checkout on Windows x64 with PowerShell, .NET Framework 4.8 and the Evergreen WebView2 runtime. Start in the root of the checkout. The scripts place the app, downloaded tools and packages in sibling directories. Use a clean parent folder because the packaging scripts include all payload files.

```powershell
.\windows\build.ps1
.\windows\portable.ps1
.\windows\package.ps1
```

The build checks the Node.js executable and WebView2 package against pinned hashes. To reuse the matching Windows x64 Node.js distribution, pass `-NodeDirectory` with the folder containing `node.exe` and `LICENSE`. Packaging uses WiX 3.14.1. The EXE embeds the same per-user MSI that is offered separately. Install only one of them.

Run the following from the checkout to check that the app can launch its local server and render the interface. Exit code 0 indicates success.

```powershell
& '..\payload\Dusk Community.exe' --smoke-test | Out-Null
$LASTEXITCODE
```

## Updates and portability

The launcher starts the same updater as the source version. The portable build includes a marker file named `portable.txt`. Keep this file with the executable so that WebView2 and update data stay in the adjacent Data folder. Use a writable location. Ollama and its model storage are managed separately.

For a new Windows package, bump the application version in `package.json` and the two assembly version attributes in `DuskWindow.cs`. Rebuild from clean folders and publish all three files together. The auto-updater handles core and browser interface changes. Native launcher and Node.js upgrades require new Windows packages.
