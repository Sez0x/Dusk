# Troubleshooting

Start with a short Chat prompt and no files. Once that works, try Code with a single small file. This separates connection and model issues from file access and editing problems.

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
