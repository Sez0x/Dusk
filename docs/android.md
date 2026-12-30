# Set up Dusk on Android

Use the same Ollama models on your phone and computer. Ask a question from the phone, then take a change back to the desktop for review.

[Download the Android APK](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Android.apk) · [Set up a private server](servers.md#connect-android-over-private-https) · [Check the release](https://github.com/Sez0x/Dusk/releases/latest)

## Reasoning effort

The [0.2.1 source build](../android/README.md) adds an **Effort** slider above the message field in both Chat and Code. Pick a model, then choose [Low, Medium, High or Ultra](models.md#choose-reasoning-effort) before sending. The choice lasts for the current session. The v0.2.0 APK has no slider.

For native thinking controls, connect to Ollama directly over private HTTPS or use [the bridge from the same checkout](../android/Dusk-Bridge.mjs). An older bridge still works with reasoning guidance.

## Choose your setup

Dusk Community needs Android 8.0 or later and a reachable **private HTTPS address** for Ollama. The computer running Ollama is the **host**. It stores the models and generates replies. Your phone sends the conversation and displays the answer.

| Where Ollama runs | What needs to stay on |
| --- | --- |
| Your Windows PC | Keep the PC awake with Ollama and the private HTTPS connection running. You can close the Dusk desktop window. |
| A separate computer or home server | Keep that server and its private HTTPS connection running. Your Windows PC can sleep. |
| A private service already managed for you | Ask the operator for its HTTPS address, supported models and network access. Check its data policy before using it. |

The phone and desktop can use the same installed models. Each keeps its own conversations, selected model and settings. Dusk Community has no account, pairing code or automatic conversation sync. Only the desktop can open a project and apply reviewed changes.

## 1. Prepare the model host

If you run your own host, start with [installing and checking Ollama](servers.md#start-ollama-on-the-model-host), then [set up the bridge and private HTTPS](servers.md#connect-android-over-private-https). Keep the bridge and Tailscale Serve terminals open. If someone gave you a [compatible private address](servers.md#use-an-existing-private-endpoint), you can go straight to the phone check.

1. Connect the phone to the private network. For Tailscale, sign in to the same network as the host and turn on the connection.
2. Type your private address into the phone browser's address bar with `/api/tags` at the end. For example, `https://models.example.org:8443/api/tags`. Substitute your real host and port.
3. Look for `models` and an installed model name in the response. A browser may offer to download this small JSON file. If you see a sign-in page, certificate warning or timeout, use the [connection checklist](troubleshooting.md#android-connection-checklist) before sending messages.

**Save just the address** up to and including the port, such as `https://models.example.org:8443`. On your phone, `127.0.0.1` refers to the phone itself. Port 4317 belongs to the desktop interface. Leave that interface local to the computer.

## 2. Install the app

1. Get **Dusk-Android.apk** from the [official Dusk release](https://github.com/Sez0x/Dusk/releases/latest). You can download it directly on your phone or use a computer to check the file before installation.
2. If using a computer, get `Android-SHA256SUMS.txt` from the same release. [Verify the APK](installation.md#verify-a-download) and transfer it to your phone.
3. Open the APK from Downloads. If Android asks for permission, allow installation from the browser or file manager you used. Choose **Install**, then **Open**. Keep Play Protect on. A managed phone may require your administrator to approve the app.
4. After installation, search Android Settings for **Install unknown apps**. Select that browser or file manager and turn **Allow from this source** off again. Labels vary by device. See [Android's installation guidance](https://support.google.com/android/answer/9457058).

The app uses internet access to contact the configured server. You do not need to install Node.js or model files on Android.

## 3. Connect and send a test message

1. On **Connect to Ollama**, enter the **HTTPS server address** you saved. Remove `/api/tags`. Keep any nonstandard port.
2. Tap **Connect**, then tap the model name beside **Code**. Select the exact name and tag that answered the [host test](servers.md#b-start-the-bridge-on-the-model-host), or the chat model your operator recommends. Dusk selects the first name on a new server. That entry can be an embedding model that cannot answer questions.
3. If you see **No local models**, install a text model on the host with `ollama pull qwen2.5-coder:1.5b` or ask its operator to install one. Tap **Refresh models** on the phone. Android cannot download models. Cloud entries are hidden.
4. In **Chat**, type `How many seconds are in one minute?` and tap **Send**. Dusk waits up to three minutes for a complete reply. The first request may take longer while the host loads the model.
5. Try a follow-up, `And in two minutes?`. The phone sends the active thread with each turn. Tap **Stop** to cancel the wait and keep your draft. The host may still be working, so check before retrying.
6. To check access away from home, switch from Wi-Fi to mobile data, reconnect your private network and refresh the model list. If this fails, use the [connection checklist](troubleshooting.md#android-connection-checklist).

## 4. Move a coding question to the desktop

1. On the phone, switch to **Code**. Paste a small, non-sensitive snippet and ask one question. For example, `Why does Math.floor(s / 60) + ':' + (s % 60) give 1:5 for 65 seconds?`
2. Use **Copy reply** for one answer or **••• → Copy conversation** for all completed questions and answers in the current thread. Review the text and move it through a trusted channel. For example, paste an excerpt into a text file and transfer it over USB.
3. In the Windows app, select **Open folder** and choose the project. If you [run from source](installation.md#run-from-source), start Dusk with the project directory. Confirm the desktop server in **Settings**, then choose a model under **Models**.
4. Choose **Code → Choose files**. Select the actual file and choose **Done**. Paste the useful part of the explanation and ask for the change. For this example, ask for two-digit seconds without changing whole minutes.
5. Expand the filename in the desktop reply to read **Before** and **After**. Select **Apply change** only for the files you want. Run your checks locally. The [countdown exercise](workflow.md) includes the source and five tests.

Android Code works with text you paste. It cannot browse the computer, issue a command, approve a change or apply an edit. The desktop retrieves the current file itself.

## Daily use and privacy

- **Chat and Code** have separate in-memory threads. Changing models keeps the thread, so the next model will receive its history when you send a message. Use **New chat** to clear the active thread and its draft. Save important text before leaving the app. Android may reclaim a background app.
- **••• → Server settings** lets you change the destination. Dusk saves the successful address and selected model on this device and checks the model list when it starts. Switching servers clears both threads and drafts after a successful connection. **Forget server → Forget** clears both threads, drafts and the saved connection.
- **A long conversation** can fill the model's context or the phone's limits. Start fresh with a short summary. The app allows up to 16,384 characters per prompt, 32,768 per reply and 65,536 across one thread. Some characters count twice. Each thread holds up to 60 replies.
- **On a shared device**, remember that copying places text outside Dusk. Check your keyboard, clipboard sync and sharing apps before copying private code. See [Data and privacy](privacy.md).

## Updates and removal

Android updates are manual. Check the [latest release](https://github.com/Sez0x/Dusk/releases/latest), download the newer APK and open it over the existing Community install. Choose **Update** when prompted. Save any conversation first. If Android reports a signature conflict, check the package and source before removing anything.

To remove the app, open Android Settings, choose **Apps → Dusk Community → Uninstall**. Removing the app leaves downloaded APKs, shared text, server logs and model files elsewhere. On a lost phone, revoke its private network access as well. To retire the host connection, [stop the bridge and private route](servers.md#stop-and-reconnect).

[Connection and installation problems](troubleshooting.md) · [Build the Android app](../android/README.md)
