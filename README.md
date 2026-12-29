# Dusk Community

Dusk is a free, open-source coding assistant for models you run with [Ollama](https://ollama.com/). Start it in a terminal, open the local browser interface and chat with a model on your computer or a server you control. In Code mode, choose the files the model can see, compare its proposed changes and apply them one file at a time.

[Download source ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip) · [Dusk on Draftworks](https://draftworks.online/dusk/) · [GitHub repository](https://github.com/Sez0x/Dusk)

## Quick start

Install [Node.js 22 or later](https://nodejs.org/en/download) on your computer. For a one-machine setup, also install and start [Ollama](https://ollama.com/download). If you already run Ollama elsewhere, follow [Connect your server](docs/servers.md).

Extract the ZIP. In a terminal in the directory containing the extracted folder, run these commands.

```sh
cd Dusk-main
node dusk.mjs
```

1. Open the local address printed in the terminal. Keep the process running.
2. Open **Models**. Choose **Use** beside an installed chat model, or enter `qwen2.5-coder:1.5b` and choose **Pull model**. After the download, choose **Use**.
3. In **Chat**, ask the model to explain a short expression, such as `Math.floor(65 / 60)`.
4. For file editing, stop Dusk with **Ctrl+C** and restart it with a project folder. For example, if your project is next to the extracted Dusk folder, run `node dusk.mjs "../my-project"`. Open **Code** and choose files.

## What this release supports

- Browse a built-in catalog and the models installed on your connected Ollama server.
- Pull by model name, Ollama library link or compatible Hugging Face GGUF repository link. The server downloads and stores the weights.
- Send text questions and include up to eight existing project text files within a combined 64 KiB limit.
- Review proposed replacements and decide which ones to apply. Run builds, tests and Git commands yourself.

Dusk Community 0.1.0 uses the Ollama API. Other inference APIs and arbitrary model file downloads are outside this release. The public Draftworks site hosts the guides. Your local Dusk process handles your projects.

## Guides

- [Install and update Dusk](docs/installation.md) covers source downloads, the optional command-line installation and project selection.
- [Connect your server](docs/servers.md) covers Windows, macOS, Linux and a separate machine over SSH.
- [Browse and import models](docs/models.md) explains names, supported links and model selection.
- [A first coding task](docs/workflow.md) walks through a reproducible bug, review and test.
- [Data and privacy](docs/privacy.md) explains what leaves your machine and what persists.
- [Troubleshooting](docs/troubleshooting.md) separates startup, connection, model and editing failures.
- [Development](docs/development.md) covers local tests and contributing.

## License

Dusk Community is distributed under the MIT license. Ollama and the models you download have their own terms. Check each model's license before redistributing it or using it in a product.
