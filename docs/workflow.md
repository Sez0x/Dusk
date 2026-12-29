# A first coding task

Try a small change you can verify without trusting the model's explanation. In this example a countdown displays 65 seconds as `1:5`. The intended output is `1:05`. The example uses Node.js and a throwaway folder so you can inspect the entire change.

## Start on Android or desktop

On a phone, open [Dusk for Android](android.md), switch to **Code** and paste the `clock` function below. Ask what happens when the remainder is less than ten. **Copy reply** places the answer on your phone's clipboard. Transfer it to your computer through a trusted channel if you want to keep it.

Create the files and run the checks on your computer. Run `node --version` in a terminal first. If the command is missing, [install Node.js](https://nodejs.org/en/download). The Windows app's bundled runtime is private to the app.

## Make a sample project

In a terminal on the computer where you edit code, create an empty folder and enter it.

```sh
mkdir dusk-countdown
cd dusk-countdown
```

Save this as `clock.cjs` in that folder.

```js
function clock(seconds) {
  return Math.floor(seconds / 60) + ':' + (seconds % 60)
}

module.exports = clock
```

Save a second file called `check.cjs`.

```js
const assert = require('node:assert/strict')
const clock = require('./clock.cjs')

for (const [seconds, expected] of [
  [65, '1:05'], [0, '0:00'], [59, '0:59'],
  [60, '1:00'], [6000, '100:00']
]) {
  assert.equal(clock(seconds), expected)
}
console.log('All five cases passed')
```

Run the checks yourself.

```sh
node check.cjs
```

The first assertion should fail. If the error says a module is missing, check the folder and filenames before working on the code.

## Give the model a narrow question

Open the sample project using one of these methods.

- **Windows app** — Choose **Open folder** and select `dusk-countdown`. Dusk restarts with the default local Ollama address and resets your model selection. If you use another server, reconnect in **Settings** before choosing a model.
- **Global command** — Run `dusk .` inside the sample folder and open the printed address.
- **Source** — In a second terminal, start Dusk from its source directory with the [full path to the sample folder](installation.md#open-a-project-by-path). Open the printed address.

Select an [installed model](models.md) and switch to **Code**. Open **Choose files**, select `clock.cjs` and `check.cjs` and choose **Done**. The button should now say **2 files**. For a first pass, ask for an explanation. Press **Enter** to send or **Shift+Enter** for a new line.

```text
Read clock.cjs and check.cjs. Why does the first assertion fail?
Explain which expression loses the leading zero. Do not change any files.
```

A useful answer distinguishes the remainder, which is correctly computed as the number 5, from its display as a string. If the answer describes code you never supplied, check what context you sent.

## Request one change

Stay in the same **Code** conversation. Select **2 files**, clear the checkbox beside `check.cjs` and choose **Done**. Confirm the button now says **1 file**. This keeps the tests out of the next request and limits proposals to `clock.cjs`. Previous messages may still describe the tests.

```text
Fix clock.cjs only. Format the seconds field with exactly two digits.
Keep the minutes unbounded. Use no dependencies and preserve the export.
Leave check.cjs alone.
```

Expand **clock.cjs** in the reply to compare **Before** and **After**. Read the whole file, including the last line. The proposed replacement should retain the export. One valid solution is to replace the return statement with these two lines.

```js
const remainder = String(seconds % 60).padStart(2, '0')
return Math.floor(seconds / 60) + ':' + remainder
```

A solution that wraps minutes at 60 will fail the last case. Choose **Apply change** for `clock.cjs` only if you agree with the full replacement. Look for **Applied to clock.cjs**. If you disagree, leave it unapplied and describe the correction you want. If the file has changed in your editor since the proposal, save the file and ask for a fresh review.

## Verify and recover

In a terminal in `dusk-countdown`, run `node check.cjs` again and look for `All five cases passed`. If the global command is still running in your first terminal, use another one. If a test fails, share the specific assertion and ask for a smaller correction. To reset the exercise, copy the original function back into `clock.cjs`.

For a real repository, start with a backup or a commit you can return to. Check `git status --short` before and after the task, inspect `git diff`, and open new files separately. A regular diff omits untracked files. Keep unrelated changes separate and run your project's checks before committing.

## Return to an earlier conversation

On desktop, open the sidebar and select the conversation by its first message. If the sidebar is hidden, choose **Open navigation** at the top left. An earlier Code thread restores its own file selection, while the model picker keeps the current model. Check both before sending a follow-up. The sidebar history lasts only for this session.

To start a separate task, choose **New chat**, then **Chat** or **Code**. To continue on a phone, transfer only the text you want to share. [See what each device remembers](privacy.md#what-happens-when-you-clear-a-chat).

## Working on larger projects

- Describe the current behavior, the expected result and the smallest input that reproduces the problem.
- Start with the failing test and the function it calls. Add a caller or type declaration if the model needs more context.
- Ask for a plan when a change crosses multiple files. Agree on the public interface before requesting implementation.
- Read proposed commands before running them. Check the working folder, arguments, network access and files they can modify.
- For large refactors, verify one step at a time. When you start a new conversation, include the current files and a short summary of the decisions already made.

See [Data and privacy](privacy.md) for what to check before sending project material to a server.
