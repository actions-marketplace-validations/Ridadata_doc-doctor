# Doc Doctor

Your README's code examples rot the moment nobody re-runs them. Doc Doctor is a
GitHub Action that executes the snippets you mark as `verify` and fails the PR
if they're broken — so "copy this and it works" stays true.

## Usage

Mark any fenced code block you want executed by adding `verify` after the
language tag:

```js verify
console.log("this actually runs in CI");
```

Add the action to a workflow:

```yaml verify
name: Doc Doctor
on: pull_request
jobs:
  check-docs:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: your-username/doc-doctor@v1
```

On failure, Doc Doctor posts one summarized PR comment showing which snippet
broke and why, and fails the check.

### Checking output, not just exit code

Follow a `verify` block directly with a fenced block marked `expect` (no
prose in between) and Doc Doctor will fail the snippet if its stdout doesn't
match:

```js verify
console.log("2 + 2 =", 2 + 2);
```

```text expect
2 + 2 = 4
```

## Inputs

| Input             | Default                    | Description                                  |
| ------------------ | --------------------------- | --------------------------------------------- |
| `paths`            | `README.md,docs/**/*.md`   | Comma-separated glob of Markdown files to scan |
| `timeout-seconds`  | `10`                        | Max time a single snippet may run              |
| `github-token`     | `${{ github.token }}`      | Token used to post the PR comment              |

## Supported languages (v1)

Node.js (`js`), Python 3 (`python`), Bash (`sh`) — the runtimes already
preinstalled on GitHub-hosted runners, so there's nothing extra to install.

## Local development

```sh
npm install
npm run typecheck
npm test
npm run build
```

`dist/` is committed (GitHub Actions run the built file directly); CI fails
if you forget to rebuild it before pushing.

## License

MIT
