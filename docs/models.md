# Browse and import models

The browser combines a small built-in catalog with the installed models reported by your current Ollama server. A catalog entry is a suggestion you can download. An installed entry is available to select. Changing servers can change the installed list.

## Share a model between Android and desktop

Pull a model once on the computer that runs Ollama. For example, run `ollama pull qwen2.5-coder:1.5b` there, or use **Models** on a desktop connected to that computer's full Ollama API. Check the exact tag with `ollama list`.

1. On Android, tap the model name beside **Code**, then **Refresh models**. Select the installed tag. The phone downloads the list and sends text for generation. The weights stay on the host.
2. On desktop, reconnect to the same Ollama instance in **Settings**, open **Models** and choose **Use** for that tag. A PC on an SSH tunnel can reach the same host as a phone using a private HTTPS address.
3. Send a short prompt from each device. Replies can differ. Choosing a model on one device leaves the other device's selection alone.

If a model disappears, check the host and refresh before sending more work. Android saves the selected name. If it becomes unavailable, check which model is shown after refresh. Switching models within a thread can send previous messages to the newly chosen model. Start a new chat to keep the contexts separate.

## Pull your first model

1. Check the server address in **Settings**. Model storage and inference use that machine.
2. Open **Models**. Choose **Pull** beside a catalog entry, or paste a supported name or link and choose **Pull model**.
3. Let the transfer finish. A first download needs a network connection from the model host and enough free storage there.
4. Choose **Use** beside the installed model. Confirm its name in the composer.
5. In **Chat**, send a small test such as `What does 65 % 60 return in JavaScript?`. A correct answer is 5. The first reply may take longer while the server loads the weights.

## Supported input formats

### Ollama name and tag

Enter `qwen2.5-coder:1.5b` to request a particular variant of [Qwen2.5 Coder](https://ollama.com/library/qwen2.5-coder:1.5b). The part before the colon names the model family and the tag chooses a variant. Use an explicit tag when comparing results across machines. Tags can change over time, so record the installed model ID with `ollama list` when you need a reproducible comparison.

### Ollama library page

Paste `https://ollama.com/library/qwen2.5-coder:1.5b` to request the same model by URL. Use a model's library page instead of a search results URL. Check the publisher, license and supported use cases on the page.

### Hugging Face GGUF repository

Use the repository homepage in the form `https://huggingface.co/OWNER/REPOSITORY-GGUF`. Replace both uppercase placeholders with the real publisher and repository. Dusk translates that address to an Ollama model reference such as `hf.co/OWNER/REPOSITORY-GGUF`. Ollama handles the download and variant selection.

Look for a compatible GGUF file in the repository. The name alone does not guarantee compatibility. See [Hugging Face's Ollama guide](https://huggingface.co/docs/hub/ollama) for supported models and quantization choices. Access to gated repositories depends on the server's setup. Keep access tokens out of Dusk's model input.

## What to do with other links

A file preview page, a direct weights download, a checkpoint in another format or a private web page may have no matching Ollama reference. Find the publisher's Ollama page or a compatible GGUF repository. If the model already runs on Ollama, connect to that instance and use its installed list. Dusk does not convert model weights.

## Choose a model for your hardware

Start with a small instruction-tuned text model for the connection test. A model trained to follow instructions usually works better for code proposals than a base completion model. Embedding models produce representations for search and are unsuitable for a chat test.

- **Disk** holds downloaded weights between sessions. Check the model host before pulling several variants.
- **Memory** holds the running model and its context. A download can succeed even when the model is too large to load.
- **Context** includes your instructions, conversation and selected files. Even files within Dusk's size limit can exceed a model's context. Try a fresh chat with one short file.
- **Speed** depends on the host, model, quantization and context. Compare the same prompt twice to separate startup time from subsequent generation.

## Manage server storage

Run `ollama list` on the model host to see installed names and sizes. Check which other users and projects rely on a model before removing it. Use the server's administration tools for cleanup. Uninstalling the Dusk client leaves downloaded weights on that server.
