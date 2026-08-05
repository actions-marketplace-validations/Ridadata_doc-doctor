import { test } from "node:test";
import assert from "node:assert/strict";
import { extractSnippets } from "../src/parser";

test("extracts a snippet marked verify", () => {
  const markdown = [
    "# Title",
    "",
    "```js verify",
    'console.log("hi");',
    "```",
    "",
    "```js",
    "// not marked, should be ignored",
    "```",
  ].join("\n");

  const snippets = extractSnippets("README.md", markdown);

  assert.equal(snippets.length, 1);
  assert.equal(snippets[0].language, "js");
  assert.equal(snippets[0].file, "README.md");
  assert.match(snippets[0].code, /console\.log/);
});

test("returns an empty array when nothing is marked", () => {
  const markdown = "```js\nconsole.log(1);\n```";
  assert.deepEqual(extractSnippets("README.md", markdown), []);
});

test("attaches an adjacent expect block's contents as expectedOutput", () => {
  const markdown = [
    "```js verify",
    'console.log("hi");',
    "```",
    "",
    "```text expect",
    "hi",
    "```",
  ].join("\n");

  const [snippet] = extractSnippets("README.md", markdown);

  assert.equal(snippet.expectedOutput?.trim(), "hi");
});

test("does not attach expectedOutput when the expect block is not adjacent", () => {
  const markdown = [
    "```js verify",
    'console.log("hi");',
    "```",
    "",
    "some prose in between",
    "",
    "```text expect",
    "hi",
    "```",
  ].join("\n");

  const [snippet] = extractSnippets("README.md", markdown);

  assert.equal(snippet.expectedOutput, undefined);
});
