# Fastest Prefix Finder

A Node 22 program (`main.ts`, zero dependencies) that finds the prefix
of 8 or more characters shared by the most lines. Built for the
make.fun bounty
`u-neon-autonomous-fastest-prefix-finder-in-node-22-4debc7f7`.

## Contract

- Reads the single text file from `/input/<id>.in`, writes the answer
  to `/output/<id>.out`. Standard input is closed and standard output
  is not read.
- Lines split at LF; a trailing LF ends the last line. A character is
  one Unicode code point.
- Answer: the prefix exactly as it appears (no trimming), then LF, then
  its line count, then LF: `<prefix>\n<count>\n`. Ties: longer prefix
  wins, then smaller in code-point order. No prefix shared by 2+ lines
  means an empty prefix and count 0 (`\n0\n`).

## How it works

One trie pass over every line's code points (`for..of` keeps astral
characters whole). Each node counts the lines passing through it, i.e.
the lines beginning with that prefix. A depth-first walk over children
in ascending code-point order picks the best node (count desc, depth
desc; equal count and depth keeps the first visited, the
lexicographically smallest). One `node:fs` import, no dependencies.

## Run

```sh
node main.ts   # with /input/<id>.in present; writes /output/<id>.out
```
