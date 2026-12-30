# Browse and import models

On desktop, **Models → Installed** shows models you can select now. **Catalog** lists suggestions you can download. On Android, the model picker shows installed models only. Both lists depend on which Ollama server you reach.

## Choose reasoning effort

Move **Effort** before sending a message in Chat or Code. The setting starts at **Medium** and follows you when switching modes or models in the same session.

| Level | What Dusk asks for |
| --- | --- |
| Low | Answer directly with minimal reasoning. |
| Medium | Check the main constraints. |
| High | Check assumptions and edge cases. |
| Ultra | Compare approaches and verify the result against every requirement. |

Dusk asks Ollama which [thinking settings](https://docs.ollama.com/capabilities/thinking) the selected model supports. With three levels, High and Ultra share the highest native setting. With an on/off switch, High and Ultra turn thinking on. Each level has separate guidance, so the slider also works when the server lacks native controls. How closely a model follows guidance varies.

Effort affects the next reply. It sets no time or step limit, changes no project permissions and leaves existing server and context limits in place. In desktop Code, you still review each proposed file before applying it.

## Share a model between Android and desktop

Pull a model once on the computer that runs Ollama. For example, run `ollama pull qwen2.5-coder:1.5b` there, or use **Models** on a desktop connected to that computer's full Ollama API. Check the exact tag with `ollama list`.

1. On Android, tap the model name beside **Code**, then **Refresh models**. If the screen says **No local models**, tap **Refresh models** below that message. Select the installed tag. The phone downloads the list and sends text for generation. The weights stay on the host.
2. On desktop, open **Settings → Ollama server**, check the address and choose **Connect** to refresh the list. Open **Models** and choose **Use** for that tag. A PC on an SSH tunnel can reach the same host as a phone using a [private HTTPS address](servers.md#connect-android-over-private-https).
3. Send a short prompt from each device. Replies can differ. Choosing a model on one device leaves the other device's selection alone.

Android remembers your choice. If that model disappears, the phone selects the first eligible model when it refreshes, or shows **No local models** if none remain. Check the name before sending. Changing the model keeps the active thread, so the next request can send earlier messages to the new model. Choose **New chat** to start with an empty conversation.

## Pull your first model

Use the Windows app or the browser interface for these steps. If you only have a phone, ask the host operator to install the model, then refresh the list on Android.

1. Check the server address in **Settings**. Connect to the full Ollama service locally or through the [desktop SSH tunnel](servers.md#connect-another-machine-over-ssh). The optional phone bridge only lists models and handles text conversations.
2. Open **Models**. Choose **Pull** beside a catalog entry, or paste a supported name or link and choose **Pull model**.
3. Keep the session open until **Download complete** appears. The host needs registry access and enough free storage. If the connection drops, check `ollama list` on the host before retrying.
4. Choose **Use** beside the installed model. Confirm its name in the composer.
5. In **Chat**, send a small test such as `What does 65 % 60 return in JavaScript?`. A correct answer is 5. The first reply may take longer while the server loads the weights.

If a model is listed but cannot answer, run `ollama run qwen2.5-coder:1.5b "Reply with OK"` on the host, substituting the installed tag you chose. Check the result there before changing the network settings. The installed list can include embedding models that cannot hold a conversation.

## Supported input formats

### Ollama name and tag

Enter `qwen2.5-coder:1.5b` to request a particular variant of [Qwen2.5 Coder](https://ollama.com/library/qwen2.5-coder:1.5b). The part before the colon names the model family and the tag chooses a variant. Use an explicit tag when comparing results across machines. Tags can change over time, so record the installed model ID with `ollama list` when you need a reproducible comparison.

### Ollama library page

Paste `https://ollama.com/library/qwen2.5-coder:1.5b` in **Model name or link** to request the same model by URL. If the copied link contains `%3A`, tracking parameters or a fragment, enter the plain tag `qwen2.5-coder:1.5b`. Check the publisher, license and supported use cases on the page.

### Hugging Face GGUF repository

Use the repository homepage in the form `https://huggingface.co/OWNER/REPOSITORY-GGUF`. Replace both uppercase placeholders with the real publisher and repository. Dusk translates that address to an Ollama model reference such as `hf.co/OWNER/REPOSITORY-GGUF`. Ollama handles the download and variant selection.

To request a specific quantization, enter a model reference such as `hf.co/OWNER/REPOSITORY-GGUF:Q4_K_M` in **Model name or link**. Replace the example tag with one the publisher actually provides. Use the short `hf.co/` form for a tagged reference. A full Hugging Face page URL only works for the repository root.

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

Run these commands on the model host. The [Ollama CLI reference](https://docs.ollama.com/cli) describes the difference between installed models and models loaded in memory.

```sh
ollama list
ollama ps
```

If a model appears only in the first list, it is still installed. The next request can load it into memory. To free memory after a task, wait for active users to finish and run `ollama stop qwen2.5-coder:1.5b`, substituting the exact running name.

Removing a download affects everyone using that host. If you administer the host and intend to remove the model from disk, confirm the exact tag with `ollama list`, then use `ollama rm` followed by that tag. Refresh the list on each client. Uninstalling Dusk leaves the host's models in place.
