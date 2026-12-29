# Set up Dusk on Android

Use the same Ollama models on your phone and computer. Ask a question from the phone, then take a change back to the desktop for review.

[Download the Android APK](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Android.apk) · [Set up a private server](servers.md#connect-android-over-private-https) · [Check the release](https://github.com/Sez0x/Dusk/releases/latest)

## Choose your setup

Dusk Community needs Android 8.0 or later and a reachable **private HTTPS address** for Ollama. The model runs on the host. You can use a modest phone because the model weights stay there.

| Where Ollama runs | What needs to stay on |
| --- | --- |
| Your Windows PC | Keep the PC awake with Ollama and the private HTTPS connection running. You can close the Dusk desktop window. |
| A separate computer or home server | Keep that server and its private HTTPS connection running. Your Windows PC can sleep. |
| A private service already managed for you | Ask the operator for its HTTPS address, supported models and network access. Check its data policy before using it. |

The desktop and phone each contact the server. They share the installed model list. They keep their own conversations, selected model and settings. Dusk Community has no account, pairing code or automatic conversation sync. Only the desktop can open a project and apply reviewed changes.

## 1. Prepare the model host

If you already have a private Ollama endpoint, skip to the connection check below. Otherwise, follow [Server setup](servers.md#connect-android-over-private-https) to run Ollama and the small Dusk bridge on your computer or server. The guide uses Tailscale Serve to give the phone a private HTTPS address.

1. On the host, run `ollama list`. Choose a text model. If the list is empty, try `ollama pull qwen2.5-coder:1.5b`.
2. Connect the phone to the private network. For Tailscale, sign in to the same network as the host and turn on the connection.
3. In the phone browser, open your private address with `/api/tags` at the end. For example, `https://models.example.org:8443/api/tags`. Substitute your real host and port.
4. Look for `models` and the installed name in the response. A browser may offer to download this small JSON file. If you see a sign-in page, certificate warning or timeout, fix that before entering any conversation.

**Save just the address** up to and including the port, such as `https://models.example.org:8443`. On your phone, `127.0.0.1` refers to the phone itself. Port 4317 belongs to the desktop interface. Leave that interface local to the computer.

## 2. Install the app

1. On your phone, get **Dusk-Android.apk** from the [official Dusk release](https://github.com/Sez0x/Dusk/releases/latest). The source ZIP and Windows installers serve other platforms.
2. For a checksum check before installation, download the APK and its Android checksums on a computer. [Verify the file](installation.md#verify-a-download) and transfer the same APK to your phone.
3. Open the APK from Downloads. If Android asks for permission, allow installation from the browser or file manager you used. Choose **Install**, then **Open**. Keep Play Protect on. A managed phone may require your administrator to approve the app.
4. After installation, search Android Settings for **Install unknown apps**. Select that browser or file manager and turn **Allow from this source** off again. Labels vary by device. See [Android's installation guidance](https://support.google.com/android/answer/9457058).

The app uses internet access to contact the configured server. You do not need to install Node.js or model files on Android.

## 3. Connect and send a test message

1. On **Connect to Ollama**, enter the **HTTPS server address** you saved. Remove `/api/tags`. Keep any nonstandard port.
2. Tap **Connect**. Pick a model by tapping its name. If you just added a model on the host, use **Refresh models**.
3. In **Chat**, send `How many seconds are in one minute?`. Wait for a complete answer. The first request may take longer while the host loads the model.
4. Try a follow-up, `And in two minutes?`. The phone sends the current conversation with each turn. Use **Stop** to stop waiting. Check the host before retrying an expensive request.
5. To check access away from home, switch from Wi-Fi to mobile data, reconnect your private network and refresh the model list. If this fails, use the [connection checklist](troubleshooting.md#android-connection-checklist).

## 4. Move a coding question to the desktop

1. On the phone, switch to **Code**. Paste a small, non-sensitive snippet and ask one question. For example, `Why does Math.floor(s / 60) + ':' + (s % 60) give 1:5 for 65 seconds?`
2. Use **Copy reply** for the answer, or open the menu and choose **Copy conversation** for the current thread. Review what you copied before moving it through a trusted channel. Copying alone leaves it on the phone's clipboard.
3. On the desktop, open Dusk and select **Open folder** first. Choose the project, confirm the server in **Settings**, then choose a model. If you run from source, start Dusk with the project directory.
4. Choose **Code → Choose files**. Select the actual file and choose **Done**. Paste the useful part of the explanation and ask for the change. For this example, ask for two-digit seconds without changing whole minutes.
5. Read **Before** and **After**. Select **Apply change** only for the files you want. Run your checks locally. The [countdown exercise](workflow.md) includes the source and five tests.

Android Code works with text you paste. It cannot browse the computer, issue a command, approve a change or apply an edit. The desktop retrieves the current file itself.

## Daily use and privacy

- **Chat and Code** have separate in-memory threads. Use **New chat** to clear the active one. Copy anything important before closing the app, changing servers or restarting the phone. Android may reclaim a background app.
- **Server settings** lets you change the destination. The app remembers the successful address and model on this device. Use **Forget server** to remove the saved connection. Switching the server clears both conversations.
- **A long conversation** can fill the model's context or the phone's limits. Start fresh with a short summary. The app allows up to 16,384 characters per prompt, 32,768 per reply and 65,536 across one thread. Some characters count twice. Each thread holds up to 60 replies.
- **On a shared device**, remember that copying places text outside Dusk. Check your keyboard, clipboard sync and sharing apps before copying private code. See [Data and privacy](privacy.md).

## Updates and removal

Android updates are manual. Check the [latest release](https://github.com/Sez0x/Dusk/releases/latest), download the newer APK and open it over the existing Community install. Choose **Update** when prompted. Save any conversation first. If Android reports a signature conflict, check the package and source before removing anything.

To remove the app, open Android Settings, choose **Apps → Dusk Community → Uninstall**. Removing the app leaves downloaded APKs, shared text, server logs and model files elsewhere. On a lost phone, revoke its private network access as well. To retire the host connection, [stop the bridge and private route](servers.md#stop-and-reconnect).

[Connection and installation problems](troubleshooting.md) · [Build the Android app](../android/README.md)
