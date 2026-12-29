# Install and update Dusk

Dusk runs on the computer that holds your project. Its interface opens in your browser. The computer running the model can be the same machine or [a separate Ollama server](servers.md). You need a browser and Node.js on the project computer. Only the model host needs the model weights.

## Check your tools

Install [Node.js](https://nodejs.org/en/download) version 22 or newer. Open a fresh PowerShell window on Windows or Terminal on macOS or Linux. Check the version.

```sh
node --version
```

A result such as `v22.14.0` meets the requirement. If the command is missing after installation, close and reopen the terminal. Install [Ollama](https://ollama.com/download) on the machine you want to run the model on.

## Option 1 · Run the extracted files

Download the [GitHub source ZIP](https://github.com/Sez0x/Dusk/archive/refs/heads/main.zip). Extract it completely. On Windows, use **Extract All**. On macOS, double-click the ZIP in Finder. On Linux, use your archive manager. Keep the contents of the extracted directory together.

Open a terminal in the folder containing `dusk.mjs`. This is usually the inner `Dusk-main` folder. Run the following command for a chat session.

```sh
node dusk.mjs
```

Open the address printed by Dusk, normally `http://127.0.0.1:4317`. Keep the terminal open. Dusk tries the default Ollama address on startup. Go to [Models](models.md) to pick a model, or [connect another server](servers.md).

## Option 2 · Install the dusk command

If you use Dusk with several projects, install the command from the extracted source directory. This uses npm's global command location for your Node installation.

```sh
npm install -g .
```

Keep the source folder in place because npm can link the command to this directory. Open a terminal in your project folder and run the following.

```sh
dusk .
```

The dot means the current folder. Running `dusk` without a folder starts chat only. If the command is missing, check `npm prefix -g` and your shell's search path. You can always launch the source directly.

## Open a project by path

Stop any previous Dusk process with **Ctrl+C**. From the directory containing `dusk.mjs`, pass a path to an existing folder. Replace the example path with your own and keep the quotes around paths that contain spaces.

Windows PowerShell

```powershell
node .\dusk.mjs "C:\Projects\Sample App"
```

macOS or Linux

```sh
node ./dusk.mjs "$HOME/Projects/Sample App"
```

Use a focused project folder. Selecting your entire home directory as the project gives the app unnecessary access. Make a backup before editing. In the browser, open **Code**, select **Choose files**, pick the files you want to share and choose **Done**. Try the [coding tutorial](workflow.md) with a disposable folder first.

## Stop or switch projects

Save any answers you want to keep before reloading the browser. Stop the local process with **Ctrl+C**, restart it with the new path and reopen the printed address. Confirm the intended project and server before sending files. Stopping Dusk leaves Ollama and your downloaded models in place.

## Update or uninstall

For a ZIP update, extract a fresh copy into a separate directory and run it directly to verify it works. If you installed a global command, run `npm install -g .` from the new directory and confirm the command launches before retiring the old copy. Keep projects separate from Dusk's source files.

To remove the global command, run `npm uninstall -g dusk-community`. For a source-only installation, close Dusk and remove just its extracted directory after checking it contains no project work. Changes applied to your project remain there.
