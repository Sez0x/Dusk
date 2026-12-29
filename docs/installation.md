# Install and update Dusk

For project editing, run Dusk on the computer that holds your files. Run [Ollama](https://ollama.com/download) on the same computer or [a separate server](servers.md). Only the model host needs the model weights.

## Choose a device

- **Windows x64** users can start with the EXE below. If you only want a portable copy, use the ZIP.
- **Android 8.0 or newer** users can [download the APK](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Android.apk) and follow the [phone setup guide](android.md). Set up a private HTTPS route to the model host first.
- **macOS, Linux and development** users can [run from source](#run-from-source). One model host can serve several clients.

## Verify a download

Get the package and matching checksum file from the **same** [GitHub release](https://github.com/Sez0x/Dusk/releases/latest). For the latest version, use [SHA256SUMS.txt](https://github.com/Sez0x/Dusk/releases/latest/download/SHA256SUMS.txt) for Windows packages or [Android-SHA256SUMS.txt](https://github.com/Sez0x/Dusk/releases/latest/download/Android-SHA256SUMS.txt) for the APK and bridge. In the download directory, run the command for your platform. Replace the filename with the exact file you downloaded.

Windows PowerShell

```powershell
Get-FileHash -Algorithm SHA256 .\Dusk-Setup.exe
```

macOS

```sh
shasum -a 256 Dusk-Android.apk
```

Linux

```sh
sha256sum Dusk-Android.apk
```

Compare all 64 hexadecimal characters with the line for your filename, ignoring case. A match checks the copy against the published file. Obtain both from the official repository. If they differ, stop and check the release and filename before trying a fresh download.

## Windows desktop app

The Windows installers in 0.2.0 are unsigned. If Windows or a managed device blocks setup, review the source and your device policy. Keep security checks enabled.

Choose one Windows x64 download. All three include Node.js. They use the Microsoft Edge WebView2 Runtime and .NET Framework 4.8 on Windows. If the runtime is missing, install [WebView2 Evergreen](https://developer.microsoft.com/microsoft-edge/webview2/).

- [EXE setup](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Setup.exe) installs Dusk Community for your Windows account. Open it from the Start menu.
- [MSI setup](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Setup.msi) installs the same app through Windows Installer. You only need one installer.
- [Portable ZIP](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Portable.zip) needs no installation. Extract the entire archive to a writable folder and open **Dusk Community.exe**. Keep the files together. The portable app stores its browser profile and cached updates in the adjacent **Data** folder.

1. For project editing, choose **Open folder** first. This restarts Dusk with the default Ollama address `http://127.0.0.1:11434` and clears the previous model and file selections.
2. If you use [another model host](servers.md), open **Settings**, enter the **Ollama server** address and choose **Connect**.
3. Open **Models** and choose **Use** next to an installed model. To [download a model](models.md), enter its name and choose **Pull model**, then **Use**.
4. Choose **Code → Choose files**, select the files to share and choose **Done**.

The app [updates its core and interface automatically](#automatic-updates). Changes to the Windows launcher or bundled Node.js runtime require a new installer or portable ZIP.

## Run from source

Use the source ZIP or a Git checkout on Windows, macOS or Linux. Close the Windows app before starting this version in a browser. Both use port 4317.

### Check your tools

Install [Node.js](https://nodejs.org/en/download) version 22 or newer. Open a fresh PowerShell window on Windows or Terminal on macOS or Linux. Check the version.

```sh
node --version
```

A result such as `v22.14.0` meets the requirement. If the command is missing after installation, close and reopen the terminal. Install [Ollama](https://ollama.com/download) on the machine you want to run the model on.

### Option 1 · Run the extracted files

Download the [current source ZIP from main](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip). It includes the desktop source, the Android app and the bridge. The **Source code (zip)** archive automatically attached to v0.2.0 contains the earlier desktop snapshot.

Extract the ZIP completely. On Windows, use **Extract All**. On macOS, double-click the ZIP in Finder. On Linux, use your archive manager. Keep the contents of the extracted directory together.

Open a terminal in the folder containing `dusk.mjs`. This is usually the inner `Dusk-main` folder. Run the following command for a chat session.

```sh
node dusk.mjs
```

Open the address printed by Dusk, normally `http://127.0.0.1:4317`. Keep the terminal open. Dusk tries the default Ollama address on startup. Go to [Models](models.md) to pick a model, or [connect another server](servers.md).

### Option 2 · Install the dusk command

If you use Dusk with several projects, open a terminal in the extracted directory containing `package.json` and `dusk.mjs`. Check `npm --version` first. If npm is missing, you can still use `node dusk.mjs`. To install a global shortcut, run the following command.

```sh
npm install -g .
```

Keep the source folder in place because npm can link the command to this directory. Open a terminal in your project folder and run the following.

```sh
dusk .
```

The dot means the current folder. Running `dusk` without a folder starts chat only. If the command is missing, check `npm prefix -g` and your shell's search path. You can always launch the source directly.

## Open a project by path

In the Windows app, choose **Open folder**. For a source session, stop the previous terminal process with **Ctrl+C**. From the directory containing `dusk.mjs`, pass a path to an existing folder. Replace the example path with your own and keep the quotes around paths that contain spaces.

Windows PowerShell

```powershell
node .\dusk.mjs "C:\Projects\Sample App"
```

macOS or Linux

```sh
node ./dusk.mjs "$HOME/Projects/Sample App"
```

Use a focused project folder. Selecting your entire home directory as the project gives the app unnecessary access. Make a backup before editing. In the browser, open **Code**, select **Choose files**, pick the files you want to share and choose **Done**. Try the [coding tutorial](workflow.md) with a disposable folder first.

## Stop or switch projects

Save any answers you want to keep. Stopping Dusk leaves Ollama and downloaded models in place.

- **Windows app** — Close the window to stop Dusk. To switch projects instead, choose **Open folder**, select the new directory and confirm the restart if prompted.
- **Source** — Stop the local process with **Ctrl+C**, restart it with the new project path and reopen the printed address. Closing a browser tab alone leaves the process running.

## Desktop restart checklist

1. Open **Settings → Project**. Check the folder name. **No project selected** means Chat is available without file access.
2. On relaunch, check **Settings → Ollama server**. The desktop starts with its local default. If you use an SSH tunnel, check that it is running and enter its local forwarding address again.
3. Open **Models** and check the name in the composer. Confirm the project before selecting files. The phone reconnects independently to its saved HTTPS address.

## Automatic updates

These automatic updates apply to the desktop core and web interface. [Update Android manually](android.md#updates-and-removal). To update the optional bridge, stop Serve and the bridge, verify the newer script and restart both.

If you have Dusk Community 0.1.0, [download a fresh ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip) once. Extract it into a separate folder. Run it from there, or reinstall the global command from the new folder.

From 0.2.0 onwards, Dusk checks the official Sez0x/Dusk `main` branch at launch and every four hours. It downloads a newer stable package into a separate folder. The source folder, project files and Ollama models stay in place.

- **Installed Windows app and Windows source** share `%USERPROFILE%\.dusk-community\updates`.
- **Portable Windows app** uses `Data\updates` next to the executable. Keep `portable.txt` beside the executable to retain portable mode.
- **macOS and Linux source** use `~/.dusk-community/updates/`.

Fast downloads take effect on launch. If the check takes longer than three seconds or an update arrives during a session, Dusk keeps running. Open **Settings → Automatic updates** to see the active version or choose **Check now**. When an update is ready, save useful replies and review pending edits before restarting.

- **Windows app** — Close Settings and choose **Restart to update** in the sidebar. Dusk reopens the current project with a fresh session.
- **Source** — Stop the terminal process with **Ctrl+C**, run the same command again and reload the browser tab.

If GitHub is unreachable, Dusk uses the last usable cached version or your original copy. Use **Check now** when your connection returns. If GitHub limits requests, wait before retrying.

## Run a specific copy

To skip GitHub and all cached versions, run `node dusk.mjs --no-update` or set the environment variable `DUSK_NO_UPDATE=1`. You can add a project path after the flag. Use this mode when developing Dusk or if you prefer to review changes yourself before running them.

## Uninstall

Close Dusk first. Changes applied to your projects remain on disk.

- **Windows installer** — Remove Dusk Community through **Windows Settings → Apps → Installed apps**.
- **Portable ZIP** — Remove the extracted folder after checking it contains no project work. This also removes its browser profile and update cache.
- **Source** — If you installed the global command, run `npm uninstall -g dusk-community`. Remove the extracted directory after checking it contains no project work.

You can remove the [update cache](#automatic-updates) separately. On Windows, check whether another copy uses the same cache first.
