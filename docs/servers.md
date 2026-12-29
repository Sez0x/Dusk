# Connect your server

Dusk has two addresses. Open the **Dusk address** in your browser to use the app. Enter the **Ollama address** in Dusk's settings to choose where inference runs.

- `http://127.0.0.1:4317` is the usual Dusk address. Check the startup message in your terminal.
- `http://127.0.0.1:11434` is the default Ollama address. This points to the computer running Dusk.

For your first session, use one machine if it has enough memory for your model. For a laptop and a more powerful server, run Dusk on the laptop and Ollama on the server. Your project stays on the laptop and the model receives the file contents you submit.

## Which address goes where?

| On this device | Address to use |
| --- | --- |
| Windows running Dusk and Ollama together | Keep `http://127.0.0.1:11434` in **Settings**. |
| Desktop using the SSH tunnel below | Enter `http://127.0.0.1:11435` while the tunnel is open. |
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

A JSON object with a `models` collection means [Ollama's list endpoint](https://docs.ollama.com/api/tags) is responding. An empty collection is fine. Add the first model from Dusk after connecting. If the probe fails here, fix the service on the model host before checking the network.

## Connect on the same computer

Start Dusk and open its browser interface. Dusk tries the default address automatically. To set it manually, go to **Settings**, enter `http://127.0.0.1:11434` in **Ollama server** and choose **Connect**. Open **Models** and compare the installed names with the host's list.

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
- Install [Tailscale](https://tailscale.com/download) on the host and Android. Sign in on both devices to the same private network, called a tailnet. On Android, approve the VPN connection. Check that the host shows as connected.
- Check the [Serve requirements](https://tailscale.com/docs/features/tailscale-serve) with your network administrator, including HTTPS certificates and access rules. Limit the chosen host and TCP port to the devices or people you trust **before** starting the route. Anyone allowed through can see model names and submit work. The bridge has no separate login.
- Keep Ollama on [its default loopback address](https://docs.ollama.com/faq). Leave router port forwarding, public tunnels and Tailscale Funnel off for this service. Do not publish ports 4317, 11434 or 11436.

### B. Start the bridge on the model host

Confirm `ollama list` shows at least one installed text model. If needed, run `ollama pull qwen2.5-coder:1.5b`. [Download the bridge](https://github.com/Sez0x/Dusk/releases/latest/download/Dusk-Bridge.mjs) and [verify it](installation.md#verify-a-download), or use `android/Dusk-Bridge.mjs` in the [source ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip). This script runs without npm packages.

In the folder containing `Dusk-Bridge.mjs`, run the following commands.

```sh
node --version
node Dusk-Bridge.mjs
```

Keep this terminal open. On that computer, visit `http://127.0.0.1:11436/api/tags`. Look for the same local model names. If it fails, confirm the earlier port 11434 check works and check that the bridge terminal reports port 11436.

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

Follow any HTTPS enablement instructions from Tailscale. Leave the command running. Copy the **HTTPS address it prints**, including the port. Use the full device name in the certificate. A numeric address or a different name can fail verification.

### D. Test from the phone

1. With Tailscale connected on the phone, open that HTTPS address followed by `/api/tags` in its browser. Compare the names with step B. A response with `"models":[]` means the route worked but no eligible model was found.
2. In [Dusk for Android](android.md), enter the HTTPS address without `/api/tags`. Tap **Connect**, select a model and send a short Chat message.
3. In Windows Dusk, connect locally or via SSH as shown above. Select the same model and start a separate chat. Pull a new model once on the host, then refresh the phone's model list to see it there too.

## Stop and reconnect

To stop the foreground route, press **Ctrl+C** in the Serve terminal. Check `tailscale serve status`. Stop the bridge with **Ctrl+C** in its terminal. This leaves Ollama and its models in place. For background routes managed by someone else, consult the administrator before changing the configuration.

After a reboot, start Ollama, the bridge and Serve again. Confirm both devices are on the private network and refresh the phone's model list. If the hostname or port changed, update **Server settings** on Android after saving any chat text. For the desktop SSH option, reopen the tunnel too.

## Use an existing private endpoint

Android needs an HTTPS certificate trusted by the phone and two native Ollama endpoints, [GET /api/tags](https://docs.ollama.com/api/tags) and [POST /api/chat](https://docs.ollama.com/api/chat) with `stream: false`. Dusk expects JSON without redirects. An OpenAI-compatible `/v1` address alone will not work. The phone has no field for an API token. Use private network access controls.

If an administrator already runs a compatible service, ask for its trusted HTTP or HTTPS origin. An origin contains the scheme, host and optional port, such as `https://models.example.org`. Leave out paths, query strings and credentials. A gateway that requires a custom path, sign-in page or extra authentication headers may need a different configuration.

Keep model APIs off the public internet. Prefer a private tunnel for a separate machine. Check the selected address again after restarting Dusk, especially before sharing project files. See [Data and privacy](privacy.md) for the information a server receives.
