#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { arrayBuffer } from 'node:stream/consumers';
import pangu from './index.js';

const usage = `
usage: pangu [-t | -c] [text]
       pangu -f path
       pangu -w path [path ...]
       pangu -h | -v

pangu.js v${pangu.version} -- Paranoid text spacing for good readability, to automatically insert whitespace between CJK and half-width characters (alphabetical letters, numerical digits and symbols).

positional arguments:
  text           the text to apply spacing; omit it to read stdin when input is piped
  path           the file path to apply spacing

optional arguments:
  -h, --help     show this help message and exit
  -v, --version  show program's version number and exit
  -t, --text     specify the input value is a text
  -f, --file     specify the input value is a file path (pass - to read from stdin)
  -c, --check    check if text has proper spacing (exit 0 if yes, 1 if no)
  -w, --write    rewrite one or more files in place; do not use it on Markdown
`.trim();

const [, , ...args] = process.argv;

type Mode = '--text' | '--file' | '--check' | '--write';

const modeFlags: Record<string, Mode> = {
  '-t': '--text',
  '--text': '--text',
  '-f': '--file',
  '--file': '--file',
  '-c': '--check',
  '--check': '--check',
  '-w': '--write',
  '--write': '--write',
};

// fatal makes decoding throw on invalid UTF-8 instead of substituting U+FFFD, which would destroy a Big5 or GBK file when written back. ignoreBOM keeps a leading BOM in the string, so it survives
const utf8Decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

// An explicit - always means stdin. A missing argument only falls back to stdin when something is actually piped in, so running pangu with no arguments in a terminal still prints
// the usage instead of waiting for input that never comes
function wantsStdin(arg: string | undefined) {
  return arg === '-' || (arg === undefined && !process.stdin.isTTY);
}

// Reading has to be async: readFileSync(0) throws EAGAIN once a pipe carries more than a buffer or two. console.log() puts a trailing newline back, so dropping one here passes piped
// input through byte for byte. Input that is not UTF-8 throws, the same as spaceFileSync()
async function readStdin() {
  return utf8Decoder.decode(await arrayBuffer(process.stdin)).replace(/\n$/, '');
}

function spaceTextPrinted(text: string | undefined) {
  if (typeof text === 'string') {
    console.log(pangu.spaceText(text));
  } else {
    console.log(usage);
    process.exitCode = 1;
  }
}

// Prints a system error (anything with a code) as one line and sets the exit code. Returns false for anything else, so the caller can rethrow a real bug
function reportSystemError(error: unknown, path: string) {
  if (error instanceof Error && 'code' in error) {
    console.error(`pangu: error: ${'path' in error ? error.message : `${error.message} '${path}'`}`);
    process.exitCode = 1;
    return true;
  }
  return false;
}

// An empty string is what -f "$EMPTY_VAR" expands to, so it counts as a missing path rather than a file to open
function spaceFilePrinted(path: string | undefined) {
  if (path) {
    let spacedText: string;
    try {
      spacedText = pangu.spaceFileSync(path);
    } catch (error) {
      // A system error (ENOENT, EACCES, EISDIR) or a file that is not UTF-8 is the user's input, not a pangu bug, so it gets one line instead of a stack trace. Node's message names the path only when
      // the failed syscall took one: a directory opens fine and fails at read, which takes a file descriptor, and decoding takes only the bytes
      if (reportSystemError(error, path)) {
        return;
      }
      throw error;
    }
    // File mode only does spacing: no newline appended, the file's own EOF newlines (or lack of one) pass through untouched
    process.stdout.write(spacedText);
  } else {
    console.error('pangu: error: argument --file: expected a file path');
    console.log(usage);
    process.exitCode = 1;
  }
}

// Skipping an unchanged file keeps its modification time. Writing to the path itself, not renaming a new file over it, keeps permissions, ownership, hard links and symlinks
function spaceFileInPlace(path: string) {
  const original = utf8Decoder.decode(readFileSync(path));
  const spaced = pangu.spaceText(original);
  if (spaced !== original) {
    writeFileSync(path, spaced);
  }
}

function spaceFilesInPlace(paths: string[]) {
  if (paths.length === 0) {
    console.error('pangu: error: argument --write: expected at least one file path');
    console.log(usage);
    process.exitCode = 1;
    return;
  }

  if (paths.includes('-')) {
    console.error("pangu: error: argument --write: '-' (stdin) is not supported, pass file paths");
    console.log(usage);
    process.exitCode = 1;
    return;
  }

  // One bad file does not stop the rest, the same as gofmt -w and prettier --write
  for (const path of paths) {
    try {
      spaceFileInPlace(path);
    } catch (error) {
      if (!reportSystemError(error, path)) {
        throw error;
      }
    }
  }
}

function checkSpacing(text: string | undefined) {
  if (typeof text === 'string') {
    const hasProperSpacing = pangu.hasProperSpacing(text);
    if (!hasProperSpacing) {
      // Print the corrected version to stderr so a failing -c is debuggable. stdout stays empty, so -c composes in a pipeline
      console.error(`Corrected: ${pangu.spaceText(text)}`);
    }
    process.exitCode = hasProperSpacing ? 0 : 1;
  } else {
    console.log(usage);
    process.exitCode = 1;
  }
}

// Every exit goes through process.exitCode rather than process.exit(), because process.exit() truncates a piped stdout at one pipe buffer and pangu now streams whole files through it
async function main() {
  // -t, -f, -c and -w are mutually exclusive
  const givenModes = new Set(args.filter((arg) => arg in modeFlags).map((flag) => modeFlags[flag]));
  if (givenModes.size > 1) {
    const [first, second] = [...givenModes];
    console.error(`pangu: error: argument ${second}: not allowed with argument ${first}`);
    console.log(usage);
    process.exitCode = 1;
    return;
  }

  const [firstArg] = args;
  if (firstArg === undefined) {
    spaceTextPrinted(wantsStdin(undefined) ? await readStdin() : undefined);
    return;
  }

  // Every mode but -w takes one value. Ignoring the rest would make "a.txt -w" space the text "a.txt" and exit 0 without touching the file
  const takesOneValue = !['-h', '--help', '-v', '--version', '-w', '--write'].includes(firstArg);
  const extraArgs = args.slice(firstArg in modeFlags ? 2 : 1);
  if (takesOneValue && extraArgs.length > 0) {
    console.error(`pangu: error: unrecognized arguments: ${extraArgs.join(' ')}`);
    console.log(usage);
    process.exitCode = 1;
    return;
  }

  switch (firstArg) {
    case '-h':
    case '--help':
      console.log(usage);
      break;
    case '-v':
    case '--version':
      console.log(`pangu.js ${pangu.version}`);
      break;
    case '-t':
    case '--text':
      spaceTextPrinted(wantsStdin(args[1]) ? await readStdin() : args[1]);
      break;
    case '-f':
    case '--file':
      // An explicit - is the conventional spelling for "the file is stdin" (cf. tar -f -). A missing path is a usage error instead of a stdin fallback, so that -f with an empty path variable
      // reports the missing path instead of silently spacing whatever happens to be piped in
      if (args[1] === '-') {
        // Match -f PATH: decode on the stream to keep a leading UTF-8 BOM and write without adding a newline.
        const contents = await text(process.stdin.setEncoding('utf8'));
        process.stdout.write(pangu.spaceText(contents));
      } else {
        spaceFilePrinted(args[1]);
      }
      break;
    case '-c':
    case '--check':
      checkSpacing(wantsStdin(args[1]) ? await readStdin() : args[1]);
      break;
    case '-w':
    case '--write':
      spaceFilesInPlace(args.slice(1));
      break;
    case '-':
      spaceTextPrinted(await readStdin());
      break;
    default:
      spaceTextPrinted(firstArg);
  }
}

try {
  await main();
} catch (error) {
  if (error instanceof Error && 'code' in error && error.code === 'ERR_ENCODING_INVALID_ENCODED_DATA') {
    console.error(`pangu: error: ${error.message} (stdin)`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
