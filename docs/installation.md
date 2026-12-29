# Install and update Dusk

Dusk runs on the computer that holds your project. Run [Ollama](https://ollama.com/download) on the same computer or [a separate server](servers.md). Only the model host needs the model weights.

## Windows desktop app

Choose one Windows x64 download. All three include Node.js. They use the Microsoft Edge WebView2 Runtime and .NET Framework 4.8 on Windows. If the runtime is missing, install [WebView2 Evergreen](https://developer.microsoft.com/microsoft-edge/webview2/).

- [EXE setup](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Setup.exe) installs Dusk Community for your Windows account. Open it from the Start menu.
- [MSI setup](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Setup.msi) installs the same app through Windows Installer. You only need one installer.
- [Portable ZIP](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Portable.zip) needs no installation. Extract the entire archive to a writable folder and open **Dusk Community.exe**. Keep the files together. The portable app stores its browser profile and cached updates in the adjacent **Data** folder.

Open **Models** and select an installed model or download one. For Code mode, choose **Open folder** before starting your conversation. Changing folders starts a fresh session. Choose **Code → Choose files** to control which files the model receives.

Use **Settings → Automatic updates** to check the app version. Restart Dusk when a new version is ready. Core and interface updates download automatically. Changes to the Windows launcher or bundled Node.js runtime require a new installer or portable ZIP. Remove installed copies through **Windows Settings → Apps → Installed apps**.

## Run from source

The following instructions are for the source ZIP or a Git checkout on Windows, macOS or Linux. This version opens in a browser.

## Check your tools

Install [Node.js](https://nodejs.org/en/download) version 22 or newer. Open a fresh PowerShell window on Windows or Terminal on macOS or Linux. Check the version.

```sh
node --version
```

A result such as `v22.14.0` meets the requirement. If the command is missing after installation, close and reopen the terminal. Install [Ollama](https://ollama.com/download) on the machine you want to run the model on.

## Option 1 · Run the extracted files

Download the [GitHub source ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip). Extract it completely. On Windows, use **Extract All**. On macOS, double-click the ZIP in Finder. On Linux, use your archive manager. Keep the contents of the extracted directory together.

Open a terminal in the folder containing `dusk.mjs`. This is usually the inner `Dusk-main` folder. Run the following command for a chat session.

```sh
node dusk.mjs
```

Open the address printed by Dusk, normally `http://127.0.0.1:4317`. Keep the terminal open. Dusk tries the default Ollama address on startup. Go to [Models](models.md) to pick a model, or [connect another server](servers.md).

## Option 2 · Install the dusk command

If you use Dusk with several projects, install the command from the extracted source directory. This uses npm's global command location for your Node installation.

```sh
npm install -g .
```

Keep the source folder in place because npm can link the command to this directory. Open a terminal in your project folder and run the following.

```sh
dusk .
```

The dot means the current folder. Running `dusk` without a folder starts chat only. If the command is missing, check `npm prefix -g` and your shell's search path. You can always launch the source directly.

## Open a project by path

Stop any previous Dusk process with **Ctrl+C**. From the directory containing `dusk.mjs`, pass a path to an existing folder. Replace the example path with your own and keep the quotes around paths that contain spaces.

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

Save any answers you want to keep before reloading the browser. Stop the local process with **Ctrl+C**, restart it with the new path and reopen the printed address. Confirm the intended project and server before sending files. Stopping Dusk leaves Ollama and your downloaded models in place.

## Automatic updates

If you have Dusk Community 0.1.0, [download a fresh ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip) once. Extract it into a separate folder. Run it from there, or reinstall the global command from the new folder.

From 0.2.0 onwards, Dusk checks the official Sez0x/Dusk main branch at launch and every four hours. It downloads a higher stable package version into a separate folder under your home directory, `~/.dusk-community/updates/`. On Windows this is `%USERPROFILE%\.dusk-community\updates`. The source folder, project files and Ollama models stay in place.

Fast downloads take effect on launch. If the check takes longer than three seconds or an update arrives during a session, Dusk keeps running. Look in **Settings → Automatic updates** for the active version or choose **Check now**. When an update is ready, save any chat text you need, stop the terminal process with **Ctrl+C**, and start Dusk again with the same command.

If GitHub is unreachable, Dusk uses the last usable cached version or your original copy. Use **Check now** when your connection returns. If GitHub limits requests, wait before retrying.

## Run a specific copy

To skip GitHub and all cached versions, run `node dusk.mjs --no-update` or set the environment variable `DUSK_NO_UPDATE=1`. You can add a project path after the flag. Use this mode when developing Dusk or if you prefer to review changes yourself before running them.

## Uninstall

Stop Dusk first. You can remove the cached copies in `~/.dusk-community/updates/` separately. To remove the global command, run `npm uninstall -g dusk-community`. For a source-only installation, close Dusk and remove just its extracted directory after checking it contains no project work. Changes applied to your project remain there.
