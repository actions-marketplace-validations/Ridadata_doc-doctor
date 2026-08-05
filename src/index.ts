import { readFile } from "node:fs/promises";
import * as core from "@actions/core";
import fg from "fast-glob";
import { extractSnippets } from "./parser";
import { isSupported, runSnippet } from "./runners";
import { buildSummary, postSummary, type SnippetResult } from "./comment";

async function run(): Promise<void> {
  const patterns = core
    .getInput("paths")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const timeoutSeconds = Number(core.getInput("timeout-seconds") || "10");
  const token = core.getInput("github-token");

  const files = await fg(patterns, { dot: false });
  if (files.length === 0) {
    core.info(`No files matched patterns: ${patterns.join(", ")}`);
    return;
  }

  const results: SnippetResult[] = [];
  for (const file of files) {
    const markdown = await readFile(file, "utf8");
    const snippets = extractSnippets(file, markdown);

    for (const snippet of snippets) {
      if (!isSupported(snippet.language)) {
        core.warning(
          `${file}:${snippet.line} — unsupported language "${snippet.language}", skipping`
        );
        continue;
      }
      core.info(`Running ${file}:${snippet.line} (${snippet.language})...`);
      const result = await runSnippet(snippet.language, snippet.code, timeoutSeconds);

      if (result.ok && snippet.expectedOutput !== undefined) {
        const actual = result.output.trim();
        const expected = snippet.expectedOutput.trim();
        if (actual !== expected) {
          results.push({
            snippet,
            result: {
              ok: false,
              output: `Output mismatch.\n--- expected ---\n${expected}\n--- actual ---\n${actual}`,
            },
          });
          continue;
        }
      }

      results.push({ snippet, result });
    }
  }

  const failed = results.filter((r) => !r.result.ok);
  core.setOutput("passed", results.length - failed.length);
  core.setOutput("failed", failed.length);

  if (results.length > 0) {
    const summary = buildSummary(results);
    core.summary.addRaw(summary).write();
    await postSummary(token, summary);
  }

  if (failed.length > 0) {
    core.setFailed(
      `${failed.length} of ${results.length} doc snippet(s) failed. See the job summary for details.`
    );
  }
}

run().catch((err) => {
  core.setFailed(err instanceof Error ? err.message : String(err));
});
