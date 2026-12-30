# Data and privacy

Your desktop or Android device sends messages to the model host you choose. Draftworks hosts the guides. Check **Settings → Ollama server** on desktop or **••• → Server settings** on Android before sharing private information.

In 0.2.1, both clients check reasoning support with the selected model name before a reply. This lookup includes no conversation or project files. The chat request includes reasoning guidance and, when supported, a thinking setting. Dusk keeps the guidance and Ollama’s separate thinking field out of the displayed conversation.

## On desktop

- **Windows app or browser** displays replies, file names and proposed changes. Each window or tab keeps its own conversation history in memory. Copy anything you need before closing, reloading, switching servers or opening another project.
- **Local Dusk process** serves the interface, lists eligible files under the selected project, reads files for Code requests and keeps pending proposals in memory. Starting without a project disables project editing.
- **Ollama server** receives the selected model name and messages from the current conversation. Each Code message also sends the selected relative paths and full current file contents. Deselecting a file stops sending a fresh copy. Earlier messages can still contain its text. Choose **New chat** before changing topics or models if you want to exclude that history.
- **GitHub** receives automatic update requests for the public Sez0x/Dusk repository, including your network address. These requests contain no prompts, model choices, project paths or project files. Automatic updates run code published on the official main branch. Use `node dusk.mjs --no-update` to disable checks and cached releases.
- **Model registries** receive download requests from the model host during pulls. Check the origin and terms of the model you intend to use.
- **Project directory** receives an approved file replacement when you choose **Apply change**. Ending a chat does not undo a saved change.

Dusk filters cloud-tagged and remote entries from the Ollama list. The server operator still controls how requests are handled, logged or forwarded. If data must stay on one machine, use a local model on a local instance you administer and verify its configuration. An address on loopback can also lead to a remote server through a tunnel.

## What happens when you clear a chat

On **desktop**, **New chat** starts an empty thread. Earlier threads with messages remain in the sidebar. Reloading the page clears that tab's history. The local process can still hold pending edits until you stop it. If you opened several tabs, close each one and stop Dusk before handing the computer to someone else.

On **Android**, **New chat** clears the current mode after confirmation. The other mode keeps its own conversation. To clear both and remove the saved destination, open **••• → Server settings → Forget server** and confirm **Forget**.

Neither action reverses approved edits, removes a clipboard copy or clears a model host's logs.

## On an Android phone

The Community APK starts without a server address. A successful connection saves the HTTPS address and selected model in private app preferences. The phone requests the installed list when reconnecting. It keeps Chat and Code text and drafts in memory. It sends the active thread and your new message for each reply. Android Code includes only the text you provide and the app's coding instructions.

- **Copy conversation** places completed turns from that mode on the system clipboard. Other software, a connected keyboard or clipboard sync may handle copied text. Transfer only what you intend to share.
- **Setup guide** opens the Draftworks site in your browser. The public app has no built-in account, desktop pairing, automatic chat sync, project folder access or background APK updater.
- A private HTTPS relay terminates TLS at the proxy. The host operator controls that proxy, the bridge and Ollama. Review their logging policy. The supplied bridge does not write prompts or replies to disk. Network access rules are the authentication boundary.
- If a phone is lost, revoke its access with the private network administrator. Clear the saved address before handing a device to someone else.

## Before selecting files

Choose the smallest project directory that contains what you need. Dusk skips dot-prefixed entries, symbolic links, files with multiple hard links and common dependency or output directories such as `node_modules`, `vendor`, `dist`, `build` and `target`. The file picker uses a supported-name and extension list. It does not apply `.gitignore` or detect secrets inside ordinary source files.

Inspect files for tokens, private keys, customer records, proprietary data and credentials in comments or fixtures. Copy a minimal example into a separate folder and replace sensitive values with placeholders. Check **Settings** and the selected model before sending. Treat a shared model host like any other system with access to your submitted data.

**Filter files** changes which names you see. Previously checked files stay selected even when the filter hides them. Clear the search, check the count and uncheck anything you want to leave out. Choose **Done** to save the selection. The files are read from disk when you send each Code message.

## Before applying edits

1. Save open editor buffers and make a recoverable copy of the project.
2. Read the proposed **After** text to the end. Check for missing functions, altered tests, unfamiliar dependencies and changes to startup or build scripts.
3. Apply only changes you understand. Dusk checks that the saved contents still match the reviewed version, but an unsaved editor buffer can later overwrite a newly applied change.
4. Inspect the resulting files in your editor and version control. Run appropriate tests after reviewing what they execute.

A proposed edit replaces a complete file. Several approvals are separate writes. If you apply the first proposal and skip the second, the first remains in place. Dusk does not run shell commands or create commits.

## Shared computers and remote hosts

Run Dusk as a regular user on a trusted computer. The desktop service listens on `127.0.0.1:4317` with no account login. Other software running on that computer can reach it. Keep it local, avoid shared machines for sensitive projects and stop the process when finished. Use an [SSH tunnel](servers.md#connect-another-machine-over-ssh) for a separate server. Plain HTTP to another machine can expose prompts and source text in transit. Avoid putting credentials into server URLs or model references.

On a shared server, ask the operator about retention and access before sending confidential material. On a portable Windows installation, keep the adjacent `Data` directory private. It contains the WebView2 profile and cached app updates.
