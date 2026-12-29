# Development

Dusk Community uses Node.js 22 or later and browser JavaScript. The source runs directly. There is no frontend bundle to build or runtime dependency tree to install.

## Get a working copy

Close any other Dusk instance using port 4317 before starting the server.

```sh
git clone https://github.com/Sez0x/Dusk.git
cd Dusk
node --version
node --test
node dusk.mjs --help
node dusk.mjs --no-update
```

The `--no-update` flag keeps the process on your working copy even if a newer release is cached. Open `http://127.0.0.1:4317` to inspect the interface. For a live model test, first [start Ollama](servers.md). For editing tests, stop the process and append the path to a throwaway project to the same command. The [coding tutorial](workflow.md) supplies a small fixture with a failing test.

## Source map

- `dusk.mjs` implements the command-line entry point, local HTTP server and dispatch for the browser API. The exported `createDusk(directory)` builds a server without binding it, so tests can use their own local port.
- `ollama.mjs` owns the curated catalog, model reference parsing, server address checks, request timeouts, installed model filtering and structured coding responses.
- `updates.mjs` checks the official GitHub tree, stages verified runtime files and selects a cached release at launch.
- `project.mjs` implements the workspace traversal, text selection, proposal tracking and reviewed file writes.
- `ui/index.html`, `ui/style.css` and `ui/app.js` implement the browser client. Reload after a browser change. Restart the Node process after a server change.
- `docs/` holds the Markdown guides. Use relative links between guides so they work both in the repository and on the documentation site.

## Windows desktop app

Follow the [Windows build instructions](../windows/README.md) for the x64 launcher, installers and portable ZIP. Build in a clean parent folder. The scripts create sibling directories for the payload, tools and release files.

`windows/DuskWindow.cs` hosts WebView2 and starts the bundled Node.js process through `windows/desktop.mjs`. The launcher injects `windows/desktop.js` to add **Open folder** and **Restart to update**. Both controls restart the local server. Test the launcher from the repository root after closing any running copy.

```powershell
& '..\payload\Dusk Community.exe' --smoke-test | Out-Null
$LASTEXITCODE
```

Exit code `0` confirms the window loaded the interface and found the project, update and message controls. This check skips updates. Test a project switch and a staged update separately.

## Request lifecycle

The browser talks to the local Node process. The Node process calls Ollama. An initial connection reads the installed model list and records the selected server for the life of the process. The model list is shared across tabs of that process. A successful switch to another server discards the previous workspace's pending proposals.

The local API uses JSON POST requests under `/api/` with the `X-Dusk: 1` header. It is an internal browser interface and can change between releases. Keep it bound to loopback. Host and browser-origin checks expect the exact printed address.

- `updates` returns the running version, status and any staged version. Pass `{"check":true}` to request a fresh check.
- `state` returns the current project name, server, installed models and catalog.
- `connect` validates the supplied server origin and checks Ollama's model list before committing a change.
- `pull` normalizes the model reference, requests the download and refreshes the list.
- `files` lists eligible project-relative names.
- `chat` checks the selected model, reads the chosen files for a Code request and returns the reply and any proposals.
- `apply` takes a pending proposal ID. The server looks up the reviewed replacement and checks the file again before writing.

Ollama requests go to `/api/tags`, `/api/pull` and `/api/chat`. Both pull and chat request a single complete response. Code requests include a schema asking for an explanation and an array of edits. Each edit identifies an exact selected path and supplies the complete replacement in `after`. A model reply alone cannot write a file.

## Android client and bridge

See the [Android build instructions](../android/README.md) for the JDK, Android SDK and signing workflow. The phone is a native client. `DuskActivity.java` owns the two in-memory conversations, model picker and saved connection. `ServerAddress.java` checks the origin and eligible names. `Ollama.java` performs HTTPS requests. `NightSky.java` draws the header.

The optional `android/Dusk-Bridge.mjs` runs as a separate process on the model host. It listens on `127.0.0.1:11436`. Put [private HTTPS access controls](servers.md#connect-android-over-private-https) in front of it. It has no password or user database.

- `GET /api/tags` returns local model names. Entries marked remote and cloud tags are filtered out.
- `POST /api/chat` takes an installed model name, text messages with roles and content, and `stream: false`. The bridge reconstructs that limited request and sends it to loopback Ollama on port 11434. Its response carries the assistant text.
- Requests carrying an Origin header are rejected. The bridge has no desktop project, update, model management or tool endpoints. Keep the desktop on a direct or tunneled Ollama connection for those desktop features.
- `node --test android/bridge.test.mjs` exercises discovery, request filtering and reply handling with a simulated upstream.

Before shipping a new APK, test a new installation, a returning connection, a failed certificate, an empty model list and a successful Chat and Code turn. Check that **Stop** ignores a late reply, that switching servers clears context and that **Forget server** removes saved preferences. Increment the Android version code, sign with the same release identity and publish new checksums with the APK and bridge.

## Testing changes

Run `node --test` from the repository root. For new tests, use temporary directories and synthetic model responses so contributors can run them without downloading weights. Keep live integration checks separate and document the model and version used.

For a manual check after changes to the file workflow, try the following.

1. Start without a directory and confirm chat is available without project access.
2. Restart with a disposable directory. Select a supported file and request an edit.
3. Compare the on-disk copy with the original before approval. No changes should be present.
4. Save an independent change in an editor. Try to apply the old suggestion. Dusk should reject the stale proposal and preserve the new contents.
5. Request a fresh proposal and apply it. Inspect the complete file and run the fixture's tests.
6. Check that the same proposal cannot be applied twice.

## Contribute a change

Fork the [repository](https://github.com/Sez0x/Dusk), create a focused branch and add a test for the behavior you are changing. Update the relevant guide if a label, limit or setup step changes. In the pull request, explain the problem, how to reproduce it, the expected behavior and the tests you ran. For interface changes, use screenshots of a disposable project with synthetic prompts. Leave machine-specific configuration, model files and private conversations out of commits.

## Publish an update

1. Run `node --test` and start the working tree with `node dusk.mjs --no-update`. Check Settings, chat and a disposable project.
2. Review every runtime change. Bump the stable `major.minor.patch` version in `package.json` and push the tested code and version together to `main`. Documentation-only commits can leave the version alone. Never reuse a published version.
3. From the previous installation, open **Settings → Automatic updates → Check now**. Restart the process and confirm the new version loads.

The updater trusts the official GitHub repository over HTTPS. It takes the runtime paths from a fixed list in `updates.mjs` and compares file sizes and Git blob IDs to one tree snapshot. It does not execute install scripts. Preserve the launcher exports and the file list for older clients. If new runtime files become necessary, plan a compatible migration before publishing. To roll back, publish the last working code with a higher version.
