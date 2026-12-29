# Connect your server

Dusk has two addresses. Open the **Dusk address** in your browser to use the app. Enter the **Ollama address** in Dusk's settings to choose where inference runs.

- `http://127.0.0.1:4317` is the usual Dusk address. Check the startup message in your terminal.
- `http://127.0.0.1:11434` is the default Ollama address. This points to the computer running Dusk.

For your first session, use one machine if it has enough memory for your model. For a laptop and a more powerful server, run Dusk on the laptop and Ollama on the server. Your project stays on the laptop and the model receives the file contents you submit.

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

## Use an existing private endpoint

If an administrator already runs a compatible service, ask for its trusted HTTP or HTTPS origin. An origin contains the scheme, host and optional port, such as `https://models.example.org`. Leave out paths, query strings and credentials. A gateway that requires a custom path, sign-in page or extra authentication headers may need a different configuration.

Keep model APIs off the public internet. Prefer a private tunnel for a separate machine. Check the selected address again after restarting Dusk, especially before sharing project files. See [Data and privacy](privacy.md) for the information a server receives.
