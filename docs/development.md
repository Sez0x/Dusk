# Development

The Dusk desktop interface uses Node.js 22 or later and browser JavaScript. Run it directly from source without installing npm packages. The [Windows launcher](#windows-desktop-app) and [Android APK](#android-client-and-bridge) have separate build tools.

## Get a working copy

Use the current `main` branch or the [main ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip) for all platforms. GitHub's v0.2.0 source archive predates the Android folder. For the published Android 0.2.0 build, see the [exact Android sources](https://github.com/Sez0x/Dusk/tree/8b79cbeb39b4c828d1bfb81cf4babe8995534fdf/android).

Close any other Dusk instance using port 4317 before starting the server. For a ZIP, open a terminal in the folder containing `dusk.mjs` and start at `node --version`.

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

Follow the [Windows build instructions](../windows/README.md) for the x64 launcher, installers and portable ZIP. Use a checkout inside a clean parent directory. The scripts default to `..\payload`, `..\tools` and `..\release`. Every file in the payload goes into the packages. Keep build tools, user data and signing material outside it.

For 0.2.0, `windows/build.ps1` fetches Node.js 24.24.0 x64 and the WebView2 SDK 1.0.4402.50. Install the .NET Framework 4.8 build prerequisites and the WebView2 Evergreen runtime on the build machine first. The portable script cannot replace an existing ZIP. When packaging again, pass the same fresh absolute `-OutputDirectory` to `windows/portable.ps1` and `windows/package.ps1`.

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
- `chat` checks the selected model, reads the chosen files for a Code request and returns the reply and any proposals. The optional `effort` field accepts `Low`, `Medium`, `High` or `Ultra`. Omitting it preserves the previous API behavior.
- `apply` takes a pending proposal ID. The server looks up the reviewed replacement and checks the file again before writing.

Ollama requests go to `/api/tags`, `/api/show`, `/api/pull` and `/api/chat`. For effort, Dusk looks up the current model by name and maps the slider to its available thinking levels. Per-turn guidance stays out of the conversation history. If Ollama explicitly rejects the thinking option with HTTP 400, Dusk retries once without it.

Both pull and chat request a single complete response. Code requests include a schema asking for an explanation and an array of edits. Each edit identifies an exact selected path and supplies the complete replacement in `after`. A model reply alone cannot write a file.

## Android client and bridge

See the [Android build instructions](../android/README.md) for the JDK, Android SDK and signing workflow. The phone is a native client. `DuskActivity.java` owns the two in-memory conversations, model picker and saved connection. `ServerAddress.java` checks the origin and eligible names. `Ollama.java` performs HTTPS requests. `NightSky.java` draws the header.

The optional `android/Dusk-Bridge.mjs` runs as a separate process on the model host. It listens on `127.0.0.1:11436`. Put [private HTTPS access controls](servers.md#connect-android-over-private-https) in front of it. It has no password or user database.

- `GET /api/tags` returns local model names. Entries marked remote and cloud tags are filtered out.
- `POST /api/show` returns thinking controls for an installed local model. It filters out templates, paths and system prompts.
- `POST /api/chat` takes an installed model name, text messages with roles and content, `stream: false` and an optional boolean or named `think` setting. The bridge reconstructs that limited request and sends it to loopback Ollama on port 11434. Its response carries the assistant text.
- Requests carrying an Origin header are rejected. The bridge has no desktop project, update, model management or tool endpoints. Keep the desktop on a direct or tunneled Ollama connection for those desktop features.
- `node --test android/bridge.test.mjs` exercises discovery, request filtering and reply handling with a simulated upstream.
- To check the Android mappings with a JDK, run `javac -d out android/Effort.java android/tests/EffortTest.java` followed by `java -cp out online.draftworks.dusk.community.EffortTest`. Choose a temporary output folder outside the checkout in place of `out` for both commands.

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

### Prepare release downloads

The download links on GitHub and Draftworks use `releases/latest/download/`. Before marking a release as latest, make sure all five downloads and both checksum files are attached with the names below. The desktop updater does not package the native launchers or the Android app.

The Android build produces the APK. Copy `android/Dusk-Bridge.mjs` from the same reviewed checkout into the release directory separately. After signing and packaging, generate the two checksum files from the final bytes. From the repository root, run this in PowerShell against a fresh staging directory containing the five downloads. Adjust `$out` if you changed the output directory.

```powershell
$out = (Resolve-Path -LiteralPath '..\release').Path
$groups = @{
    'SHA256SUMS.txt' = @('Dusk-Portable.zip', 'Dusk-Setup.exe', 'Dusk-Setup.msi')
    'Android-SHA256SUMS.txt' = @('Dusk-Android.apk', 'Dusk-Bridge.mjs')
}
foreach ($group in $groups.GetEnumerator()) {
    $lines = foreach ($name in $group.Value) {
        $file = Join-Path $out $name
        $hash = Get-FileHash -Algorithm SHA256 -LiteralPath $file -ErrorAction Stop
        $hash.Hash.ToLowerInvariant() + '  ' + $name
    }
    $lines | Out-File -LiteralPath (Join-Path $out $group.Key) -Encoding ascii -NoClobber
}
```

The commands leave existing checksum files in place. Use a new staging directory if you need to regenerate them. After publication, download the assets again and [verify them](installation.md#verify-a-download). Check that the published Android signing fingerprint matches the [official certificate](../android/README.md#verify-a-build).
