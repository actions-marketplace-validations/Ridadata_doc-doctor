import * as github from "@actions/github";
import type { CodeSnippet } from "./parser";
import type { RunResult } from "./runners";

export interface SnippetResult {
  snippet: CodeSnippet;
  result: RunResult;
}

const MARKER = "<!-- doc-doctor:summary -->";

export function buildSummary(results: SnippetResult[]): string {
  const failed = results.filter((r) => !r.result.ok);
  const passed = results.length - failed.length;

  const lines = [
    MARKER,
    `### 📋 Doc Doctor — ${passed} passed, ${failed.length} failed`,
    "",
  ];

  for (const { snippet, result } of failed) {
    lines.push(`**❌ ${snippet.file}:${snippet.line}** (${snippet.language})`);
    lines.push("```");
    lines.push(result.output.trim().slice(0, 2000));
    lines.push("```");
    lines.push("");
  }

  return lines.join("\n");
}

export async function postSummary(token: string, body: string): Promise<void> {
  const context = github.context;
  const prNumber = context.payload.pull_request?.number;
  if (!prNumber) {
    return; // Not running on a pull_request event — nothing to comment on.
  }

  const octokit = github.getOctokit(token);
  const { owner, repo } = context.repo;

  const existing = await octokit.rest.issues.listComments({
    owner,
    repo,
    issue_number: prNumber,
  });
  const previous = existing.data.find((c) => c.body?.includes(MARKER));

  if (previous) {
    await octokit.rest.issues.updateComment({
      owner,
      repo,
      comment_id: previous.id,
      body,
    });
  } else {
    await octokit.rest.issues.createComment({
      owner,
      repo,
      issue_number: prNumber,
      body,
    });
  }
}
