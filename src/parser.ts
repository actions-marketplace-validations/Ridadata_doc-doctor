export interface CodeSnippet {
  file: string;
  language: string;
  code: string;
  /** 1-indexed line where the fence opens, for comment anchoring. */
  line: number;
  /** Contents of an immediately-following ```<lang> expect block, if any. */
  expectedOutput?: string;
}

interface RawBlock {
  language: string;
  flags: string;
  code: string;
  start: number;
  end: number;
  line: number;
}

const BLOCK_RE = /```(\S+)([^\n]*)\n([\s\S]*?)```/g;

function parseBlocks(markdown: string): RawBlock[] {
  const blocks: RawBlock[] = [];
  BLOCK_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = BLOCK_RE.exec(markdown)) !== null) {
    const [full, language, flags, code] = match;
    const line = markdown.slice(0, match.index).split("\n").length;
    blocks.push({
      language: language.toLowerCase(),
      flags,
      code,
      start: match.index,
      end: match.index + full.length,
      line,
    });
  }
  return blocks;
}

const hasFlag = (flags: string, name: string) =>
  new RegExp(`\\b${name}\\b`).test(flags);

/**
 * Extracts fenced code blocks marked `verify` (e.g. ```js verify) from a
 * Markdown document. Only marked blocks are collected so authors opt in
 * per-snippet instead of every example being treated as executable.
 *
 * A verify block immediately followed by a fenced block marked `expect`
 * (only whitespace between them) has its stdout checked against that
 * block's contents.
 */
export function extractSnippets(file: string, markdown: string): CodeSnippet[] {
  const blocks = parseBlocks(markdown);
  const snippets: CodeSnippet[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (!hasFlag(block.flags, "verify")) continue;

    const next = blocks[i + 1];
    let expectedOutput: string | undefined;
    if (next && hasFlag(next.flags, "expect")) {
      const between = markdown.slice(block.end, next.start);
      if (/^\s*$/.test(between)) {
        expectedOutput = next.code;
      }
    }

    snippets.push({
      file,
      language: block.language,
      code: block.code,
      line: block.line,
      expectedOutput,
    });
  }

  return snippets;
}
