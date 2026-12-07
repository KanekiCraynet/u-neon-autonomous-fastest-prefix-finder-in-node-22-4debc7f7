// Fastest Prefix Finder — Node 22, zero dependencies.
//
// Contract: read the single text file in /input/<id>.in, write the
// prefix of 8 or more characters shared by the most lines, then its
// count, to /output/<id>.out: "<prefix>\n<count>\n". stdin is closed,
// stdout is not read. Ties: longer prefix wins, then smaller in Unicode
// code-point order. No prefix shared by 2+ lines means "\n0\n".
// A character is one Unicode code point; lines split at LF only.
//
// How it works: one trie pass over every line's code points. Each trie
// node counts the lines passing through it, i.e. the lines beginning
// with that prefix. A depth-first walk over children in ascending
// code-point order then picks the best node (count desc, depth desc);
// equal count and depth keeps the first visited, which is the
// lexicographically smallest. Node startup dominates the graders'
// timings, so this file stays minimal: one fs import.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

// Mount stand-ins: the kit's process driver exposes the case mounts only
// via MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR; the docker grader mounts
// them at /input and /output (and sets the same vars to those paths).
const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const inName = readdirSync(inDir)[0];
const id = inName.slice(0, -3); // strip ".in"
const text = readFileSync(inDir + '/' + inName, 'utf8');

// Lines: split at LF. A trailing LF ends the last line, it does not
// start another; an empty input holds no lines at all.
let lines: string[];
if (text.length === 0) {
  lines = [];
} else {
  lines = text.split('\n');
  if (text.charCodeAt(text.length - 1) === 10) lines.pop();
}

interface Node {
  n: number; // lines passing through this node
  c: Map<string, Node>;
}
const root: Node = { n: 0, c: new Map() };
for (const line of lines) {
  let node = root;
  // for..of yields one Unicode code point per step (astral characters
  // stay whole), which is exactly the spec's "character".
  for (const ch of line) {
    let nx = node.c.get(ch);
    if (nx === undefined) {
      nx = { n: 0, c: new Map() };
      node.c.set(ch, nx);
    }
    node = nx;
    node.n++;
  }
}

// Best candidate: highest count, then greatest depth, then smallest in
// code-point order. The walk visits children in ascending code-point
// order, so among equal count and depth the first visited is the
// smallest — replace only on a strictly better count or depth.
let bestCount = 0;
let bestDepth = 0;
let bestPrefix = '';
const prefix: string[] = [];
// Iterative DFS: [node, depth, children iterator state].
const stack: { node: Node; depth: number; keys: string[]; k: number }[] = [
  { node: root, depth: 0, keys: [...root.c.keys()].sort((a, b) => a.codePointAt(0)! - b.codePointAt(0)!), k: 0 },
];
while (stack.length > 0) {
  const frame = stack[stack.length - 1];
  if (frame.k >= frame.keys.length) {
    stack.pop();
    if (frame.depth > 0) prefix.pop();
    continue;
  }
  const ch = frame.keys[frame.k++];
  const node = frame.node.c.get(ch)!;
  prefix.push(ch);
  const depth = frame.depth + 1;
  if (depth >= 8 && node.n >= 2) {
    if (node.n > bestCount || (node.n === bestCount && depth > bestDepth)) {
      bestCount = node.n;
      bestDepth = depth;
      bestPrefix = prefix.join('');
    }
  }
  stack.push({
    node,
    depth,
    keys: [...node.c.keys()].sort((a, b) => a.codePointAt(0)! - b.codePointAt(0)!),
    k: 0,
  });
}

mkdirSync(outDir, { recursive: true });
writeFileSync(
  outDir + '/' + id + '.out',
  bestCount === 0 ? '\n0\n' : bestPrefix + '\n' + bestCount + '\n',
);
