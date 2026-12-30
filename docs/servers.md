# Connect your server

Dusk's desktop interface and the Ollama model server have different addresses. The Windows app opens its own window. If you run Dusk from source, open the **Dusk address** in your browser. Enter the **Ollama address** in desktop **Settings** to choose where replies are generated.

- `http://127.0.0.1:4317` is the usual Dusk address. For a source installation, check the startup message in your terminal.
- `http://127.0.0.1:11434` is the default Ollama address. The address `127.0.0.1` always points back to the device using it. Android needs a private HTTPS address that reaches the model host.

For your first session, use one machine if it has enough memory for your model. For a laptop and a more powerful server, run Dusk on the laptop and Ollama on the server. Your project stays on the laptop and the model receives the file contents you submit.

## Which address goes where?

| On this device | Address to use |
| --- | --- |
| Windows running Dusk and Ollama together | Keep `http://127.0.0.1:11434` in **Settings**. |
| Desktop using the SSH tunnel below | Enter `http://127.0.0.1:11435` while the tunnel is open. |
| Model host running the Android bridge | Check `http://127.0.0.1:11436/api/tags` locally on the host. |
| Android using the bridge below | Enter your private HTTPS address including the chosen port. |
| Browser running the source interface | Open `http://127.0.0.1:4317` on the same computer as Dusk. |

**For a phone and a desktop**, start Ollama once. Check it locally, then [set up private HTTPS](#connect-android-over-private-https). Use the local or SSH connection for full desktop functionality. The Android bridge supports model discovery and text chat. Desktop model downloads and structured file edits use the full Ollama API.

## Start Ollama on the model host

Choose the instructions for the computer that will hold the models. Existing Ollama users can skip to the connection check.

### Windows

Use the [Windows installer and platform requirements](https://docs.ollama.com/windows). Open Ollama and then a new PowerShell window. Run `ollama list`. The desktop app normally runs the service in the background. If you're setting up a server edition of Windows, check the vendor's supported configurations and standalone package first.

### macOS

Download the [macOS application](https://docs.ollama.com/macos), move Ollama to Applications and launch it. Complete any prompt for the command-line tool. In a new terminal, run `ollama list`. If the app is running but your shell cannot find the command, try the HTTP check below.

### Linux

Follow the [Linux installation guide](https://docs.ollama.com/linux) for your architecture and GPU. For a systemd installation, check `systemctl status ollama`. If a service is already running, leave it in place. For a manual installation without a running service, open a terminal, run `ollama serve` and leave that terminal open. Run `ollama list` in a second terminal.

## Check the model host

On the model host, open `http://127.0.0.1:11434/api/tags` in a browser, or use the command for your shell.

Windows PowerShell

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:11434/api/tags
```

macOS or Linux

```sh
curl -fsS http://127.0.0.1:11434/api/tags
```

A JSON object with a `models` collection means [Ollama's list endpoint](https://docs.ollama.com/api/tags) is responding. PowerShell displays the collection as a table. An empty collection means you need a model before you can chat. Use [Models in desktop Dusk](models.md) after connecting or install one on the host in [step B](#b-start-the-bridge-on-the-model-host). If the check fails here, fix the service on the model host before checking the network.

## Connect on the same computer

Start Dusk. The desktop app tries the default address automatically. To set it manually, go to **Settings**, enter `http://127.0.0.1:11434` in **Ollama server** and choose **Connect**. Open **Models** and compare the installed names with the host's list.

## Connect another machine over SSH

This example assumes your server already permits SSH login and local port forwarding, and that the server's Ollama instance answers on its own loopback address. Verify the host's identity with its administrator before accepting a new SSH host key. Use your existing SSH account and hostname in place of `alex@model-host`.

On the **Dusk computer**, open a separate terminal and run the following command.

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:11435:127.0.0.1:11434 alex@model-host
```

1. Authenticate to the server. A quiet terminal is expected because `-N` requests forwarding only. Keep it open.
2. On the Dusk computer, check `http://127.0.0.1:11435/api/tags` in a browser. You should see the remote model list.
3. In Dusk, open **Settings** and enter `http://127.0.0.1:11435` in **Ollama server**. Choose **Connect**. Leave off `/api/tags`.
4. Select an installed model or [pull one](models.md). Send a short test question without project files.
5. Close the tunnel with **Ctrl+C** in the SSH terminal when you're finished. Reconnect the tunnel before the next session.

The first port, 11435, is on the Dusk computer. The second, 11434, is on the model host. This lets local and remote models coexist. If the first port is taken, choose a different unused local port and update the setting in Dusk to match.

## Connect Android over private HTTPS

Use this setup if Ollama works locally and your phone needs a private route to it. If you already have an HTTPS endpoint that provides the required API, [check its compatibility](#use-an-existing-private-endpoint).

**Request path**

1. The Android app sends a request over your private network to an HTTPS address.
2. Tailscale Serve checks network access and terminates HTTPS on the model host. It forwards the request to the Dusk bridge on that same machine.
3. The bridge reads the local model list from Ollama. For a text request it checks the selected name, sends the conversation to that model and returns its answer.

The desktop reaches Ollama separately. It can be closed while the phone is in use. If the desktop machine also hosts Ollama, that machine must remain awake.

### A. Prepare access

- On the Ollama host, install [Node.js 22 or later](https://nodejs.org/en/download). The Windows Dusk package bundles a runtime for its own use. This command-line guide uses a `node` command on your path.
- Install Tailscale on the [host](https://tailscale.com/download) and [Android](https://tailscale.com/docs/install/android). Sign in on both devices to the same private network, called a tailnet. On Android, approve the VPN connection. Check that the host shows as connected. The host needs the [Tailscale command-line tool](https://tailscale.com/docs/reference/tailscale-cli).
- Check [Serve access rules](https://tailscale.com/docs/features/tailscale-serve) before starting the route. Limit access to the chosen host and TCP port to the devices or people you trust. Anyone allowed through can see model names and submit work. The bridge has no separate login.
- Ask the tailnet administrator to check **MagicDNS** and **HTTPS Certificates** in the [Tailscale DNS settings](https://tailscale.com/docs/how-to/set-up-https-certificates). Serve needs HTTPS enabled. The full host name on the certificate appears in a public log, so avoid sensitive machine names.
- Keep Ollama on [its default loopback address](https://docs.ollama.com/faq). Leave router port forwarding, public tunnels and Tailscale Funnel off for this service. Do not publish ports 4317, 11434 or 11436.

### B. Start the bridge on the model host

Confirm `ollama list` shows at least one local text model. If needed, run `ollama pull qwen2.5-coder:1.5b`. Try a short prompt on the host before connecting the phone. Replace the example model name with the one you installed.

```sh
ollama run qwen2.5-coder:1.5b "Reply with OK"
```

Once you get a reply, [download the bridge](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Bridge.mjs) and [verify it](installation.md#verify-a-download) with `Android-SHA256SUMS.txt` from the same release. You can also use `android/Dusk-Bridge.mjs` from the extracted [source ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip). This script runs without npm packages.

Open PowerShell or Terminal in the folder containing `Dusk-Bridge.mjs`. If you saved it in your home folder's Downloads directory, run `cd ~/Downloads`. Check that the Node.js version is at least 22, then run the script.

```sh
node --version
node Dusk-Bridge.mjs
```

Keep this terminal open. On the host, type `http://127.0.0.1:11436/api/tags` into a browser's address bar. On a server without a browser, repeat the [terminal check](#check-the-model-host) with port 11436. Look for your local model name. The bridge omits entries marked as remote and names ending in `:cloud` or `-cloud`. It returns only names.

If the check fails, confirm the earlier port 11434 check works. The bridge always contacts Ollama at `127.0.0.1:11434` on the same machine. If the terminal reports **Port 11436 is busy**, check for a bridge you already started. Identify the service using that port before forwarding any traffic to it.

### C. Start the private route

Open a **second terminal on the host**. Check your current routes first.

```sh
tailscale status
tailscale serve status
```

Use an unused HTTPS port. This example assumes 8443 is free and allowed in your network policy. Keep existing routes intact. Start [Tailscale Serve](https://tailscale.com/docs/reference/tailscale-cli/serve) in the foreground.

```sh
tailscale serve --https=8443 http://127.0.0.1:11436
```

Follow any HTTPS enablement instructions from Tailscale. Leave the command running. Copy the **HTTPS address it prints**, including the port. Use the full device name in the certificate. A numeric address or a different name can fail verification. The local `http://127.0.0.1:11436` shown as the proxy target stays on the host.

### D. Test from the phone

1. With Tailscale connected on the phone, open that HTTPS address followed by `/api/tags` in its browser. Compare the names with step B. A response with `"models":[]` means the route worked but no eligible model was found.
2. [Install Dusk for Android](android.md#2-install-the-app), then enter the HTTPS address without `/api/tags`. Tap **Connect**, choose the same model and tag that answered in step B and send `Reply with OK` in **Chat**. A working list only checks discovery. A reply confirms the chat route too.
3. If a step fails, use the [Android connection checklist](troubleshooting.md#android-connection-checklist). The bridge returns HTTP 400 for a model that is no longer available. Refresh the model list. For HTTP 502, repeat the local checks in step B.

To use the same host on Windows, connect locally or via SSH as shown above. Select the same model and start a separate chat. After installing a new text model on the host, tap the model name on the phone and choose **Refresh models**.

## Stop and reconnect

To stop the foreground route, press **Ctrl+C** in the Serve terminal. Check `tailscale serve status`. Stop the bridge with **Ctrl+C** in its terminal. This leaves Ollama and its models in place. For background routes managed by someone else, consult the administrator before changing the configuration.

After a reboot, start Ollama, the bridge and Serve again. Confirm both devices are on the private network and refresh the phone's model list. If the hostname or port changed, update **Server settings** on Android after saving any chat text. For the desktop SSH option, reopen the tunnel too.

## Use an existing private endpoint

**Android requires HTTPS**. Ask the operator for the direct address, such as `https://models.example.org:8443`. Keep the scheme, host and optional port. Leave out paths, credentials, query strings and fragments. The app has no field for an API token and blocks redirects. Use private network access controls.

The certificate must cover the exact hostname and chain to a certificate authority in [Android's system trust store](https://developer.android.com/privacy-and-security/security-config#CustomTrust). A browser can accept a certificate that Dusk rejects. If the server uses a private certificate authority added manually to the phone, ask the operator for a system-trusted endpoint such as Tailscale Serve.

The phone needs two native Ollama routes at the root of that address. An OpenAI-compatible `/v1` address alone will not work. Both routes must return HTTP 200 with one JSON response of at most 2 MiB.

- [GET /api/tags](https://docs.ollama.com/api/tags) returns a `models` list with a `name` for each installed model.
- [POST /api/chat](https://docs.ollama.com/api/chat) accepts the model name, text messages and `stream: false`. Dusk reads the reply from `message.content`.

For [reasoning effort](models.md#choose-reasoning-effort), 0.2.1 also checks the optional `POST /api/show` route with the model name. The [0.2.1 bridge](../android/Dusk-Bridge.mjs) exposes only the thinking information needed by the phone and accepts a `think` setting on chat requests. Older bridges use guidance alone.

**Only the desktop app accepts HTTP.** Keep HTTP on the same computer or use the [SSH tunnel](#connect-another-machine-over-ssh) above. A desktop connection needs the full Ollama API for model downloads and structured edits.

Keep model APIs off the public internet. Prefer a private tunnel for a separate machine. Check the selected address again after restarting Dusk, especially before sharing project files. See [Data and privacy](privacy.md) for the information a server receives.
