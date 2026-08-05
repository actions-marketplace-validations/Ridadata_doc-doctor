import { exec as childExec } from "node:child_process";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(childExec);

export interface RunResult {
  ok: boolean;
  output: string;
}

interface LanguageRunner {
  extension: string;
  command: (file: string) => string;
}

const RUNNERS: Record<string, LanguageRunner> = {
  js: { extension: "js", command: (f) => `node "${f}"` },
  javascript: { extension: "js", command: (f) => `node "${f}"` },
  py: { extension: "py", command: (f) => `python3 "${f}"` },
  python: { extension: "py", command: (f) => `python3 "${f}"` },
  sh: { extension: "sh", command: (f) => `bash "${f}"` },
  bash: { extension: "sh", command: (f) => `bash "${f}"` },
};

export function isSupported(language: string): boolean {
  return language in RUNNERS;
}

export async function runSnippet(
  language: string,
  code: string,
  timeoutSeconds: number
): Promise<RunResult> {
  const runner = RUNNERS[language];
  if (!runner) {
    return { ok: false, output: `No runner registered for language "${language}".` };
  }

  const dir = await mkdtemp(join(tmpdir(), "doc-doctor-"));
  const file = join(dir, `snippet.${runner.extension}`);
  try {
    await writeFile(file, code, "utf8");
    const { stdout, stderr } = await exec(runner.command(file), {
      timeout: timeoutSeconds * 1000,
    });
    return { ok: true, output: stdout || stderr };
  } catch (err) {
    const error = err as { stdout?: string; stderr?: string; message: string };
    const output = error.stderr || error.stdout || error.message;
    return { ok: false, output };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
