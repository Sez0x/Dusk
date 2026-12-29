# A first coding task

Try a small change you can verify without trusting the model's explanation. In this example a countdown displays 65 seconds as `1:5`. The intended output is `1:05`. The example uses Node.js and a throwaway folder so you can inspect the entire change.

## Start on Android or desktop

On a phone, open [Dusk for Android](android.md) and try the question in **Code** with the `clock` function below. Ask what happens when the remainder is less than ten. **Copy reply** lets you transfer the explanation to your computer. Create the files and run the checks on that computer.

In the Windows app, **Open folder** starts a fresh session. Select the sample project after creating it. The test commands below require a `node` command in your terminal even when the app itself uses the bundled runtime.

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

If you installed the global command, run `dusk .` inside the sample folder. Otherwise, start Dusk from its source directory and pass the full path to `dusk-countdown` as shown in the [installation guide](installation.md).

Open the printed address, select an [installed model](models.md) and switch to **Code**. Open **Choose files**, select `clock.cjs` and `check.cjs` and choose **Done**. For a first pass, ask for an explanation. Press **Enter** to send or **Shift+Enter** for a new line.

```text
Read clock.cjs and check.cjs. Why does the first assertion fail?
Explain which expression loses the leading zero. Do not change any files.
```

A useful answer distinguishes the remainder, which is correctly computed as the number 5, from its display as a string. If the answer describes code you never supplied, check what context you sent.

## Request one change

```text
Fix clock.cjs only. Format the seconds field with exactly two digits.
Keep the minutes unbounded. Use no dependencies and preserve the export.
Leave check.cjs alone.
```

Compare **Before** and **After** for `clock.cjs`. Read the whole file, including the last line. The proposed replacement should retain the export. One valid solution is to replace the return statement with these two lines.

```js
const remainder = String(seconds % 60).padStart(2, '0')
return Math.floor(seconds / 60) + ':' + remainder
```

A solution that wraps minutes at 60 will fail the last case. A solution that edits the expected values changes the specification. Choose **Apply change** for `clock.cjs` only if you agree with the full replacement. Leave unrelated proposals unapplied. If the file has changed in your editor since the proposal, ask for a fresh review.

## Verify and recover

Run `node check.cjs` again and look for `All five cases passed`. If it fails, share the specific assertion and ask for a smaller correction. To reset the exercise, copy the original function back into `clock.cjs`.

For a real repository, start with a backup or a commit you can return to. Check `git status --short` before and after the task, inspect `git diff`, and open new files separately. A regular diff omits untracked files. Keep unrelated changes separate and run your project's checks before committing.

## Working on larger projects

- Describe the current behavior, the expected result and the smallest input that reproduces the problem.
- Start with the failing test and the function it calls. Add a caller or type declaration if the model needs more context.
- Ask for a plan when a change crosses multiple files. Agree on the public interface before requesting implementation.
- Read proposed commands before running them. Check the working folder, arguments, network access and files they can modify.
- For large refactors, verify one step at a time. When you start a new conversation, include the current files and a short summary of the decisions already made.

See [Data and privacy](privacy.md) for what to check before sending project material to a server.
