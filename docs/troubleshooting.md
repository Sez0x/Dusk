# Troubleshooting

Start with a short Chat prompt and no files. Once that works, try Code with a single small file. This separates connection and model issues from file access and editing problems.

## Android connection checklist

Check one step at a time. You can stop at the first failure.

1. **Host** · Run `ollama list` and try `ollama run qwen2.5-coder:1.5b "Reply with OK"` using an installed model name. If the host cannot produce an answer, check the model and available memory there first.
2. **Bridge** · If you followed [Server setup](servers.md#connect-android-over-private-https), visit `http://127.0.0.1:11436/api/tags` on the model host. If 11434 works and 11436 fails, check the terminal running `node Dusk-Bridge.mjs`. Restart the bridge if needed.
3. **Private route** · On the host check `tailscale serve status`. On the phone connect Tailscale, then open the displayed HTTPS address with `/api/tags` appended. Check both the full hostname and port. A sleeping host, blocked port, different tailnet or disconnected VPN can interrupt access even on home Wi-Fi.
4. **App** · In **Server settings**, use only the HTTPS address and port. Tap **Connect**. If you get an empty list, install a local text model on the host, tap the model picker and choose **Refresh models**.
5. **Generation** · Send a short question in a new Chat. A working list tests discovery. A reply also tests the chat route, model load and time limit.

### What the phone message means

| Symptom | What to check |
| --- | --- |
| HTTPS address rejected | Remove paths such as `/api` and `/v1`, sign-in details, query strings and fragments. A local HTTP address from desktop Settings will fail on Android. |
| Cannot verify HTTPS | Use the exact hostname in the certificate. Check the phone clock and server certificate chain. Correct the certificate on the host. |
| Redirect blocked or invalid response | A gateway may serve HTML or send requests to a login page. Ask for the direct native Ollama API on the private network. |
| HTTP 400 or 404 | Refresh a stale model list. Check that the service accepts both `/api/tags` and `/api/chat` at its root. |
| HTTP 401 or 403 | Check access rules with the operator. Community cannot send custom login headers. Keep the service private. |
| HTTP 502 | Check the bridge and Ollama terminals. Run the selected model directly on the host, then try a small text request. |
| Reply takes too long | Android waits up to three minutes for chat. Warm the model on the host, shorten the prompt or use a smaller model. Check for work already running before resending. |
| Copy did not appear on Windows | Copy places text on the Android clipboard. Move a reviewed excerpt using a private transfer method. [See a full example](android.md#4-move-a-coding-question-to-the-desktop). |

### APK will not install or update

Check **Android version** in the phone's About screen. Use Android 8.0+ and a complete, [verified APK](installation.md#verify-a-download). Check free storage and the permission for the app opening the file. Organisation-managed phones may block installing apps from downloads.

A self-built app can have a different signing identity. Android may reject that update or an older build. Confirm you have the official Community download and save important text before removing an installation. Never uninstall another app simply because the APK names look similar.

## Windows setup and startup

- **Setup already ran** · Search the Start menu for **Dusk Community**. The EXE and MSI install the same app. You only need one.
- **Blank or missing window** · Check the [WebView2 runtime and framework requirements](installation.md#windows-desktop-app). Close any Dusk session you started in a terminal before reopening the Windows app.
- **Portable version fails** · Extract the entire ZIP to a writable directory. Keep the runtime, app files and `portable.txt` together. Launch **Dusk Community.exe** outside the ZIP. Download a fresh package into a new folder if files are missing.
- **Wrong model after a restart** · Check the server in Settings again. The desktop process begins with local Ollama. An SSH tunnel and a custom server selection need to be restored independently.
- **An update is ready** · Copy the replies you need and finish reviewing changes. Use **Restart to update** in the Windows app, or stop and relaunch the source command. Check the version again in Settings.

## Dusk will not start

### Node or dusk is missing

Run `node --version` in a new terminal. Install Node.js 22 or newer if needed. If only the global command is missing, open the folder containing `dusk.mjs` and use `node dusk.mjs`. See [Installation](installation.md) for the optional global command.

### Cannot find module or file

Check your current directory with `Get-Location` on PowerShell or `pwd` on macOS and Linux. Confirm the ZIP is extracted completely. The launch file, the other modules and the `ui` directory should be together. Quote project paths containing spaces. The project argument must point to an existing directory.

### Local page unavailable

Check the terminal for the address and startup errors. Use the address printed by the current process. If a port is busy, look for another copy of Dusk you started and stop that copy with **Ctrl+C**. After restarting, reload the browser page before using the new session.

## Connection errors

### Cannot reach Ollama

Check `http://127.0.0.1:11434/api/tags` on the model host. If that fails, launch Ollama there. For a separate host, follow the [tunnel checks](servers.md) on both computers. Confirm Dusk uses the local end of the tunnel. For direct HTTPS, check the hostname and certificate with the server administrator.

### Expected JSON or an Ollama model list

The address may point to Dusk itself, a web login or a different inference API. Check that the host's `/api/tags` endpoint returns a JSON object with a `models` array. Enter only the origin in **Settings**. Dusk rejects redirects. Use the final service address.

### Server responds but no model appears

Run `ollama list` on the intended server. If the list is empty, [pull a model](models.md). If the list differs, compare the server and port with your tunnel settings. Dusk omits entries marked as remote and names ending in `:cloud` or `-cloud`.

## Downloads and generation

### Pull fails

Retry with the exact name `qwen2.5-coder:1.5b` to separate a link-format problem from a download problem. Check the model host's disk space, registry access and network. For a Hugging Face import, use the repository root and check that it contains a compatible GGUF variant. A valid URL can still refer to an inaccessible or unsupported model.

### Slow reply, timeout or memory error

Check the host's activity before submitting the same request again. Dusk waits for a complete response. The model-list request has a 15-second timeout, chat allows 10 minutes and a pull allows one hour. A client timeout can leave work in progress on the server. Try a smaller model and a fresh conversation with a shorter prompt. Confirm the host can run the model directly.

## Project editing

### File missing or excluded

Check that you launched Dusk with a project directory. Use an existing, regular UTF-8 text file with a supported extension, such as `.js`, `.py`, `.md` or `.cjs`. Files containing null bytes are rejected. Hidden paths, links and some generated directories are skipped. The picker scans up to 16 directory levels below the root and lists up to 3,000 files. For a large repository, launch Dusk against a smaller subdirectory.

### Selection exceeds 64 KiB

Select up to eight files totaling at most 65,536 bytes. This is a byte limit. A character can use multiple bytes. Reduce the selection, or create a separate small reproduction before asking for a change.

### Invalid edit response or no proposal

Code mode requires a model that can produce structured JSON. Try a coding model with one short file. Ask for a specific change to an existing selected file. An explanation can be valid without edits. Dusk ignores changes to unselected paths, identical replacements and oversized replacements. If the response was truncated, use a smaller file because each edit must contain the entire new file.

### File changed or proposal expired

Save your editor buffers, inspect the current file and ask Dusk for a new proposal. The process retains up to 64 pending proposals. Applying a proposal consumes it. Restarting Dusk or changing servers can invalidate pending changes. Recheck **Before** and **After** before applying a new suggestion.

## Report a reproducible problem

Check the [GitHub repository](https://github.com/Sez0x/Dusk) for existing reports. Include your Dusk version, operating system, Node and Ollama versions, local or remote setup, model name, steps, expected result and a sanitized error. Use a tiny example such as the [countdown exercise](workflow.md). Keep private code, addresses, credentials and conversation history out of public reports.
