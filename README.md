[![Dusk Community by Draftworks. Code with your own AI.](docs/dusk.png)](https://draftworks.online/dusk/)

<p align="center">
  <strong><a href="https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Setup.exe">Download for Windows</a></strong> &nbsp; · &nbsp;
  <strong><a href="https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Android.apk">Android APK</a></strong> &nbsp; · &nbsp;
  <a href="https://draftworks.online/dusk/docs/">Documentation</a> &nbsp; · &nbsp;
  <a href="docs/workflow.md">Try a coding task</a> &nbsp; · &nbsp;
  <a href="docs/development.md">Contribute</a>
</p>

**Dusk Community** is an open-source coding assistant for [Ollama](https://ollama.com/). Run a model on your computer or a server you control. On desktop, choose project files and review proposed changes. On Android, ask questions or paste code snippets. Both devices can use the same models, with separate conversations.

## Reasoning effort in 0.2.1

Use the **Effort** slider in **Chat** or **Code** with any installed text model. Start with **Medium**, try **Low** for a quick question, or use **High** or **Ultra** to check a difficult change. Dusk uses the [thinking controls your model supports](docs/models.md#choose-reasoning-effort) and gives other models guidance. Effort changes how the model approaches the next reply. It sets no planning-step limit and keeps file approval in your hands.

Desktop users can get 0.2.1 from **Settings → Automatic updates → Check now** and restart. For Android, the 0.2.1 slider is available in the [source build](android/README.md). The v0.2.0 APK predates this feature.

## Windows downloads

| Windows x64 | Choose this if you want to… |
| --- | --- |
| **[EXE installer](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Setup.exe)** | Install Dusk Community and launch it from the Start menu. |
| [MSI installer](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Setup.msi) | Install the same app through Windows Installer. |
| [Portable ZIP](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Portable.zip) | Extract the folder and run **Dusk Community.exe** without installing. |

All three include Node.js. Start [Ollama](https://ollama.com/download) on the computer that will run your model. For code edits, select **Open folder** first. That starts a fresh session with the local server address. If Ollama runs elsewhere, [connect to your server](docs/servers.md) in **Settings** after opening the folder. Then choose a model in **Models**.

[Release notes and checksums](https://github.com/Sez0x/Dusk/releases/latest) · [Source ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip) · [Installation guide](docs/installation.md)

## Android

**[Download Dusk for Android](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Android.apk)** · [Phone setup](docs/android.md) · [Private server setup](docs/servers.md#connect-android-over-private-https) · [Build the APK](android/README.md)

Use **Chat** to ask questions or **Code** to review a pasted snippet on Android 8.0 or later. Your phone and computer can use the same models without downloading the weights twice.

<p align="center">
  <img width="235" src="docs/android-connect.png" alt="Dusk for Android asking for a private HTTPS address">
  &nbsp;
  <img width="235" src="docs/android-code.png" alt="Android Code answering a sample countdown question with Copy reply">
</p>

1. Run Ollama on your PC or a separate host. Install a text model. For private HTTPS access, use your own endpoint or the [optional Dusk bridge](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Bridge.mjs) with [Tailscale Serve](docs/servers.md#connect-android-over-private-https).
2. [Verify the download](docs/installation.md#verify-a-download), install the APK, enter your private HTTPS address and tap **Connect**. Select a model and send your first message.
3. To continue on desktop, copy an answer or conversation and transfer the text yourself. Each device keeps its own chat. Project selection and file approvals stay on the computer.

If Ollama runs on your PC, keep the PC awake. With a separate model server, the phone works while the PC sleeps. [Troubleshoot the connection](docs/troubleshooting.md#android-connection-checklist).

## Run from source on Windows, macOS or Linux

Install [Node.js 22 or newer](https://nodejs.org/en/download) and start [Ollama](https://ollama.com/download). Dusk runs directly from source, with no npm dependencies or build step.

```sh
git clone https://github.com/Sez0x/Dusk.git
cd Dusk
node dusk.mjs
```

Using the [main ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip)? Extract it, open a terminal in the folder containing `dusk.mjs` and run `node dusk.mjs`. Choose this archive for the full source including Android. The automatic source archive on the v0.2.0 release predates the Android app.

1. Open the address printed in your terminal, usually **http://127.0.0.1:4317**. If Ollama runs on another machine, [connect to your server](docs/servers.md) in **Settings** first.
2. In **Models**, choose **Use** beside an installed model. To download one, enter `qwen2.5-coder:1.5b`, click **Pull model**, then **Use**.
3. In **Chat**, ask a question. Try `Why does 65 % 60 return 5?`

![Dusk model catalog and settings showing a local Ollama server and update status](docs/models.png)

## Review your first edit

In the Windows app, select **Open folder** if you have not already opened the project. If you started Dusk in a terminal, stop it with **Ctrl+C** and restart it with your project path.

```sh
node dusk.mjs "../my-project"
```

Check the project and server in **Settings**, then confirm the model. Choose **Code → Choose files**, select the relevant files, choose **Done** and describe one change. In the [countdown tutorial](docs/workflow.md), the timer shows `1:5` instead of `1:05`. Dusk proposes a fix you can check against five test cases.

![Example session showing the original clock function, a proposed fix using padStart and the Apply change button](docs/review.png)

Read the full **After** text before choosing **Apply change**. You approve each file separately. Dusk rejects a proposal if the file changed after review. You run your own tests and Git commands.

> **What your model sees**
>
> Each Code message sends the selected files to your configured Ollama server. Choose up to eight text files totaling 64 KiB and check for secrets first. [See how Dusk handles your data](docs/privacy.md).

## Updates

**Android** updates are manual. [Install the new APK](docs/android.md#updates-and-removal) over the existing Community app.

### Desktop automatic updates

Starting with **0.2.0**, Dusk checks this repository at launch and every four hours while running. A higher stable version on `main` downloads automatically. If an update arrives while you work, finish reviewing edits and save any replies you need before restarting. Restarting clears the session.

**Settings → Automatic updates** shows the running version and a **Check now** button. The app updates its core and interface. Download a fresh Windows package for changes to the native launcher or Node.js runtime. Run `node dusk.mjs --no-update` to use only your local source. [Installation, updates and recovery](docs/installation.md)

## Documentation

| I want to… | Guide |
| --- | --- |
| Install Dusk or use the global command | [Installation](docs/installation.md) |
| Set up Android and move work to desktop | [Android](docs/android.md) |
| Review a change and test it locally | [First coding task](docs/workflow.md) |
| See what stays on each device | [Data and privacy](docs/privacy.md) |
| Use Ollama on a different machine | [Server setup](docs/servers.md) |
| Pull a model by name or import a compatible GGUF link | [Model browser](docs/models.md) |
| Fix a connection, startup or editing issue | [Troubleshooting](docs/troubleshooting.md) |
| Understand the API, run tests or propose a change | [Development](docs/development.md) |

## Contributing

Run `node --test` from the repository root. The tests use temporary projects and simulated responses, so you can run them without downloading a model. For a pull request, include a small reproduction and the checks you ran.

Dusk Community is [MIT licensed](LICENSE). Ollama and individual models have their own licenses.
