# Data and privacy

The Dusk website hosts documentation. The app itself runs on the computer where you start `dusk.mjs`. The address you configure in **Settings** determines which Ollama service receives model requests. Choose a server you trust with the data in your prompts and project files.

## Where information goes

- **Browser** displays replies, file names and proposed changes. Conversation history lives in the tab and is lost on reload. Copy anything you need to keep before closing it.
- **Local Dusk process** serves the interface, lists eligible files under the selected project, reads files for Code requests and keeps pending proposals in memory. Starting without a project disables project editing.
- **Ollama server** receives the selected model name, messages and, for Code requests, selected relative paths and full file contents. Earlier conversation turns may include snippets or summaries of files you have since deselected. Start a new chat before changing topics or handling different data.
- **GitHub** receives automatic update requests for the public Sez0x/Dusk repository, including your network address. These requests contain no prompts, model choices, project paths or project files. Automatic updates run code published on the official main branch. Use `node dusk.mjs --no-update` to disable checks and cached releases.
- **Model registries** receive download requests from the model host during pulls. Check the origin and terms of the model you intend to use.
- **Project directory** receives an approved file replacement when you choose **Apply change**. Ending a chat does not undo a saved change.

Dusk filters cloud-tagged and remote entries from the Ollama list. The server operator still controls how requests are handled, logged or forwarded. If data must stay on one machine, use a local model on a local instance you administer and verify its configuration. An address on loopback can also lead to a remote server through a tunnel.

## On an Android phone

The Community APK starts without a server address. A successful connection saves the HTTPS address and selected model in private app preferences. The phone requests the installed list when reconnecting. It keeps Chat and Code text and drafts in memory. It sends the active thread and your new message for each reply. Android Code includes only the text you provide and the app's coding instructions.

- **New chat** clears the current mode. **Forget server** removes the stored connection and clears both threads and drafts. Neither removes a copy made elsewhere.
- **Copy conversation** places completed turns from that mode on the system clipboard. Other software, a connected keyboard or clipboard sync may handle copied text. Transfer only what you intend to share.
- **Setup guide** opens the Draftworks site in your browser. The public app has no built-in account, desktop pairing, automatic chat sync, project folder access or background APK updater.
- A private HTTPS relay terminates TLS at the proxy. The host operator controls that proxy, the bridge and Ollama. Review their logging policy. The supplied bridge does not write prompts or replies to disk. Network access rules are the authentication boundary.
- If a phone is lost, revoke its access with the private network administrator. Clear the saved address before handing a device to someone else.

## Before selecting files

Choose the smallest project directory that contains what you need. Dusk skips dot-prefixed entries, symbolic links, files with multiple hard links and common dependency or output directories such as `node_modules`, `vendor`, `dist`, `build` and `target`. The file picker uses a supported-name and extension list. These rules do not detect secrets inside ordinary source files or implement your repository's ignore rules.

Inspect files for tokens, private keys, customer records, proprietary data and credentials in comments or fixtures. Copy a minimal example into a separate folder and replace sensitive values with placeholders. Check **Settings** and the selected model before sending. Treat a shared model host like any other system with access to your submitted data.

## Before applying edits

1. Save open editor buffers and make a recoverable copy of the project.
2. Read the proposed **After** text to the end. Check for missing functions, altered tests, unfamiliar dependencies and changes to startup or build scripts.
3. Apply only changes you understand. Dusk checks that the saved contents still match the reviewed version, but an unsaved editor buffer can later overwrite a newly applied change.
4. Inspect the resulting files in your editor and version control. Run appropriate tests after reviewing what they execute.

A proposed edit replaces a complete file. Several approvals are separate writes. If you apply the first proposal and skip the second, the first remains in place. Dusk does not run shell commands or create commits.

## Shared computers and remote hosts

Run Dusk as a regular user on a trusted computer. Keep its browser interface local and close it when finished. Use an [SSH tunnel](servers.md) for a separate server. Plain HTTP to another machine can expose prompts and source text in transit. Avoid putting credentials into server URLs or model references.

Start a new chat to clear conversational context. Stop the Dusk process to discard pending proposals. This has no effect on files already saved, copied transcripts, server logs or downloaded models. For a shared server, ask its operator about retention and access before sending confidential material.
