import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, linkSync, lstatSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, unlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// CJK CJK A A A in Big5, which is not valid UTF-8
const BIG5_BYTES = Buffer.from('a4a4a4e5616263', 'hex');

describe('CLI', () => {
  const cliPath = resolve(__dirname, '../../dist/node/cli.js');
  const fixtureDir = resolve(__dirname, '../../fixtures');
  const tempFile = join(fixtureDir, 'temp_test.txt');

  afterEach(() => {
    // Clean up
    if (existsSync(tempFile)) {
      unlinkSync(tempFile);
    }
  });

  it('handle help message display', () => {
    const output = execFileSync('node', [cliPath, '--help'], { encoding: 'utf8' });
    expect(output).toContain('usage: pangu');
    expect(output).toContain('Paranoid text spacing');
  });

  it('handle text from command line', () => {
    const output = execFileSync('node', [cliPath, '-t', '你從什麼時候開始產生了我沒使用Monkey Patch的錯覺？'], { encoding: 'utf8' });
    expect(output.trim()).toBe('你從什麼時候開始產生了我沒使用 Monkey Patch 的錯覺？');
  });

  it('handle file content', () => {
    writeFileSync(tempFile, '老婆餅裡面沒有老婆，JavaScript裡面也沒有Java');

    const output = execFileSync('node', [cliPath, '-f', tempFile], { encoding: 'utf8' });
    expect(output.trim()).toBe('老婆餅裡面沒有老婆，JavaScript 裡面也沒有 Java');
  });

  it('preserve EOF newlines of file content exactly', () => {
    // File mode only does spacing: no newline appended, the file's own EOF newlines (zero, one, or many) pass through untouched
    writeFileSync(tempFile, '中文abc');
    expect(execFileSync('node', [cliPath, '-f', tempFile], { encoding: 'utf8' })).toBe('中文 abc');

    writeFileSync(tempFile, '中文abc\n');
    expect(execFileSync('node', [cliPath, '-f', tempFile], { encoding: 'utf8' })).toBe('中文 abc\n');

    writeFileSync(tempFile, '中文abc\n\n');
    expect(execFileSync('node', [cliPath, '-f', tempFile], { encoding: 'utf8' })).toBe('中文 abc\n\n');
  });

  it('handle file content from stdin with a - argument', () => {
    const output = execFileSync('node', [cliPath, '-f', '-'], { encoding: 'utf8', input: '老婆餅裡面沒有老婆，JavaScript裡面也沒有Java\n' });
    expect(output).toBe('老婆餅裡面沒有老婆，JavaScript 裡面也沒有 Java\n');
  });

  it.each([
    { name: 'an empty file', input: '', expected: '' },
    { name: 'a missing final newline', input: '中文abc', expected: '中文 abc' },
    { name: 'a UTF-8 BOM and trailing newlines', input: '\uFEFF中文abc\n\n', expected: '\uFEFF中文 abc\n\n' },
    { name: 'CRLF line endings', input: '中文abc\r\n第二行ABC\r\n', expected: '中文 abc\r\n第二行 ABC\r\n' },
  ])('preserve $name when reading a file from stdin', ({ input, expected }) => {
    expect(execFileSync('node', [cliPath, '-f', '-'], { encoding: 'utf8', input })).toBe(expected);
  });

  it('handle text by default', () => {
    const output = execFileSync('node', [cliPath, '與PM戰鬥的人'], { encoding: 'utf8' });
    expect(output.trim()).toBe('與 PM 戰鬥的人');
  });

  it('handle text from stdin', () => {
    const output = execFileSync('node', [cliPath], { encoding: 'utf8', input: '當你凝視著bug，bug也凝視著你\n' });
    expect(output).toBe('當你凝視著 bug，bug 也凝視著你\n');
  });

  it('handle text from stdin with -t', () => {
    const output = execFileSync('node', [cliPath, '-t'], { encoding: 'utf8', input: '測試CLI參數\n' });
    expect(output).toBe('測試 CLI 參數\n');
  });

  it('handle text from stdin with a - argument', () => {
    const output = execFileSync('node', [cliPath, '-'], { encoding: 'utf8', input: '老婆餅裡面沒有老婆\n' });
    expect(output).toBe('老婆餅裡面沒有老婆\n');
  });

  it('preserve line structure of multi-line stdin', () => {
    const output = execFileSync('node', [cliPath], { encoding: 'utf8', input: '第一行有bug\n第二行有Java\n' });
    expect(output).toBe('第一行有 bug\n第二行有 Java\n');
  });

  it('prefer an explicit argument over stdin', () => {
    const output = execFileSync('node', [cliPath, '-t', '命令列的文字有PM'], { encoding: 'utf8', input: '標準輸入的文字有bug\n' });
    expect(output.trim()).toBe('命令列的文字有 PM');
  });

  it('check stdin that already has proper spacing', () => {
    const output = execFileSync('node', [cliPath, '-c'], { encoding: 'utf8', input: '當你凝視著 bug，bug 也凝視著你\n' });
    expect(output).toBe('');
  });

  it('check stdin that lacks proper spacing', () => {
    try {
      execFileSync('node', [cliPath, '-c'], { encoding: 'utf8', input: '當你凝視著bug\n', stdio: 'pipe' });
      expect.unreachable('CLI should exit 1 for text without proper spacing');
    } catch (error) {
      const { status } = error as { status: number };
      expect(status).toBe(1);
    }
  });

  it('reject -f without a file path even when input is piped', () => {
    try {
      execFileSync('node', [cliPath, '-f'], { encoding: 'utf8', input: '當你凝視著bug\n', stdio: 'pipe' });
      expect.unreachable('CLI should reject -f without a file path');
    } catch (error) {
      const { status, stderr } = error as { status: number; stderr: string };
      expect(status).toBe(1);
      expect(stderr).toContain('pangu: error: argument --file: expected a file path');
    }
  });

  it('reject -f with an empty file path without crashing', () => {
    try {
      execFileSync('node', [cliPath, '-f', ''], { encoding: 'utf8', input: '當你凝視著bug\n', stdio: 'pipe' });
      expect.unreachable('CLI should reject -f with an empty file path');
    } catch (error) {
      const { status, stderr } = error as { status: number; stderr: string };
      expect(status).toBe(1);
      expect(stderr).toContain('pangu: error: argument --file: expected a file path');
      expect(stderr).not.toContain('node:fs');
    }
  });

  it('report a missing file in one line without a stack trace', () => {
    try {
      execFileSync('node', [cliPath, '-f', tempFile], { encoding: 'utf8', stdio: 'pipe' });
      expect.unreachable('CLI should exit 1 for a missing file');
    } catch (error) {
      const { status, stderr } = error as { status: number; stderr: string };
      expect(status).toBe(1);
      expect(stderr).toMatch(/^pangu: error: ENOENT\b.*\n$/);
      expect(stderr).toContain(tempFile);
    }
  });

  it('report a directory path in one line naming the path', () => {
    try {
      execFileSync('node', [cliPath, '-f', fixtureDir], { encoding: 'utf8', stdio: 'pipe' });
      expect.unreachable('CLI should exit 1 for a directory path');
    } catch (error) {
      const { status, stderr } = error as { status: number; stderr: string };
      expect(status).toBe(1);
      expect(stderr).toMatch(/^pangu: error: EISDIR\b.*\n$/);
      expect(stderr).toContain(fixtureDir);
    }
  });

  it('reject more than one value with every mode but -w', () => {
    const run = (...cliArgs: string[]) => {
      const { status, stderr } = spawnSync('node', [cliPath, ...cliArgs], { encoding: 'utf8' });
      return { status, stderr };
    };
    writeFileSync(tempFile, '與PM戰鬥的人');
    expect(run('-f', tempFile, 'b.txt', 'c.txt')).toEqual({ status: 1, stderr: 'pangu: error: unrecognized arguments: b.txt c.txt\n' });
    expect(run('-t', '與PM戰鬥的人', '測試CLI參數')).toEqual({ status: 1, stderr: 'pangu: error: unrecognized arguments: 測試CLI參數\n' });
    expect(run('-c', '與 PM 戰鬥的人', '測試CLI參數')).toEqual({ status: 1, stderr: 'pangu: error: unrecognized arguments: 測試CLI參數\n' });
    expect(run('與PM戰鬥的人', '測試CLI參數')).toEqual({ status: 1, stderr: 'pangu: error: unrecognized arguments: 測試CLI參數\n' });
  });

  it('reject a mode flag placed after the value', () => {
    writeFileSync(tempFile, '與PM戰鬥的人');
    const { status, stdout, stderr } = spawnSync('node', [cliPath, tempFile, '-w'], { encoding: 'utf8' });
    expect(status).toBe(1);
    expect(stdout).toMatch(/^usage: pangu/);
    expect(stderr).toBe('pangu: error: unrecognized arguments: -w\n');
  });

  it('preserve a leading BOM of stdin', () => {
    const output = execFileSync('node', [cliPath], { encoding: 'utf8', input: '\uFEFF與PM戰鬥的人\n' });
    expect(output).toBe('\uFEFF與 PM 戰鬥的人\n');
  });

  it('report a file that is not UTF-8 in one line naming the path', () => {
    writeFileSync(tempFile, BIG5_BYTES);
    try {
      execFileSync('node', [cliPath, '-f', tempFile], { encoding: 'utf8', stdio: 'pipe' });
      expect.unreachable('CLI should exit 1 for a file that is not UTF-8');
    } catch (error) {
      const { status, stdout, stderr } = error as { status: number; stdout: string; stderr: string };
      expect(status).toBe(1);
      expect(stdout).toBe('');
      expect(stderr).toMatch(/^pangu: error: .*utf-8.*\n$/);
      expect(stderr).toContain(tempFile);
    }
  });

  it('report stdin that is not UTF-8 in one line', () => {
    try {
      execFileSync('node', [cliPath, '-f', '-'], { encoding: 'utf8', input: BIG5_BYTES, stdio: 'pipe' });
      expect.unreachable('CLI should exit 1 for stdin that is not UTF-8');
    } catch (error) {
      const { status, stdout, stderr } = error as { status: number; stdout: string; stderr: string };
      expect(status).toBe(1);
      expect(stdout).toBe('');
      expect(stderr).toMatch(/^pangu: error: .*utf-8.*\n$/);
    }
  });

  it('reject mutually exclusive mode flags', () => {
    try {
      execFileSync('node', [cliPath, '-t', '-f', tempFile], { encoding: 'utf8', stdio: 'pipe' });
      expect.unreachable('CLI should reject -t together with -f');
    } catch (error) {
      const { status, stderr } = error as { status: number; stderr: string };
      expect(status).toBe(1);
      expect(stderr).toContain('pangu: error: argument --file: not allowed with argument --text');
    }
  });

  describe('--write', () => {
    const unspaced = '不能信任那些Terminal或Editor用白底的人';
    const spaced = '不能信任那些 Terminal 或 Editor 用白底的人';
    const alreadySpaced = '新來的 Designer 趁特價的時候幫自己買了一本 GoF Design Patterns';
    let dir: string;

    const run = (...cliArgs: string[]) => {
      const { status, stdout, stderr } = spawnSync('node', [cliPath, ...cliArgs], { encoding: 'utf8' });
      return { status, stdout, stderr };
    };

    const isRoot = process.getuid?.() === 0;

    beforeEach(() => {
      dir = mkdtempSync(join(tmpdir(), 'pangu-write-'));
    });

    afterEach(() => {
      rmSync(dir, { recursive: true, force: true });
    });

    it('rewrite changed files in place and leave a spaced file untouched', () => {
      const a = join(dir, 'a.txt');
      const b = join(dir, 'b.txt');
      writeFileSync(a, unspaced);
      writeFileSync(b, alreadySpaced);
      const past = new Date('2020-01-01T00:00:00Z');
      utimesSync(b, past, past);

      const result = run('-w', a, b);
      expect(result).toEqual({ status: 0, stdout: '', stderr: '' });
      expect(readFileSync(a, 'utf8')).toBe(spaced);
      expect(readFileSync(b, 'utf8')).toBe(alreadySpaced);
      expect(statSync(b).mtimeMs).toBe(past.getTime());
      expect(run('--write', a).status).toBe(0);
      expect(readdirSync(dir).sort()).toEqual(['a.txt', 'b.txt']);
    });

    it('preserve CRLF and trailing newlines', () => {
      const a = join(dir, 'a.txt');
      writeFileSync(a, `${unspaced}\r\n老婆餅裡面沒有老婆，JavaScript裡面也沒有Java\r\n\r\n`);
      expect(run('-w', a).status).toBe(0);
      expect(readFileSync(a, 'utf8')).toBe(`${spaced}\r\n老婆餅裡面沒有老婆，JavaScript 裡面也沒有 Java\r\n\r\n`);

      writeFileSync(a, unspaced);
      expect(run('-w', a).status).toBe(0);
      expect(readFileSync(a, 'utf8')).toBe(spaced);
    });

    it.skipIf(process.platform === 'win32')('preserve file permissions', () => {
      const a = join(dir, 'a.txt');
      writeFileSync(a, unspaced);
      chmodSync(a, 0o640);
      expect(run('-w', a).status).toBe(0);
      expect(statSync(a).mode & 0o777).toBe(0o640);
      expect(readFileSync(a, 'utf8')).toBe(spaced);
    });

    it('keep a hard link pointing at the rewritten inode', () => {
      const a = join(dir, 'a.txt');
      const link = join(dir, 'link.txt');
      writeFileSync(a, unspaced);
      linkSync(a, link);
      expect(run('-w', a).status).toBe(0);
      expect(readFileSync(link, 'utf8')).toBe(spaced);
      expect(statSync(a).ino).toBe(statSync(link).ino);
    });

    it.skipIf(process.platform === 'win32')('rewrite the target of a symlink and keep the symlink', () => {
      const target = join(dir, 'target.txt');
      const link = join(dir, 'link.txt');
      writeFileSync(target, unspaced);
      symlinkSync(target, link);
      expect(run('-w', link).status).toBe(0);
      expect(lstatSync(link).isSymbolicLink()).toBe(true);
      expect(readFileSync(target, 'utf8')).toBe(spaced);
    });

    it('reject no path', () => {
      const { status, stderr } = run('-w');
      expect(status).toBe(1);
      expect(stderr).toContain('pangu: error: argument --write: expected at least one file path');
    });

    it('reject stdin with -', () => {
      const { status, stderr } = run('-w', '-');
      expect(status).toBe(1);
      expect(stderr).toContain("pangu: error: argument --write: '-' (stdin) is not supported");
    });

    it('report a missing path and a directory and still rewrite the others', () => {
      const a = join(dir, 'a.txt');
      const missing = join(dir, 'missing.txt');
      writeFileSync(a, unspaced);
      const { status, stderr } = run('-w', missing, dir, a);
      expect(status).toBe(1);
      expect(stderr).toMatch(/^pangu: error: ENOENT\b.*\npangu: error: EISDIR\b.*\n$/);
      expect(stderr).toContain(missing);
      expect(stderr).toContain(`'${dir}'`);
      expect(readFileSync(a, 'utf8')).toBe(spaced);
    });

    it('write nothing when any path is -', () => {
      const a = join(dir, 'a.txt');
      writeFileSync(a, unspaced);
      expect(run('-w', a, '-').status).toBe(1);
      expect(readFileSync(a, 'utf8')).toBe(unspaced);
    });

    it.skipIf(process.platform === 'win32' || isRoot)('accept an already-spaced read-only file', () => {
      const a = join(dir, 'a.txt');
      writeFileSync(a, alreadySpaced);
      chmodSync(a, 0o444);
      expect(run('-w', a)).toEqual({ status: 0, stdout: '', stderr: '' });
      expect(readFileSync(a, 'utf8')).toBe(alreadySpaced);
    });

    it('leave a file that is not valid UTF-8 byte-identical, report it and keep going', () => {
      const big5 = join(dir, 'big5.txt');
      const b = join(dir, 'b.txt');
      const bytes = Buffer.from([0xa4, 0xa4, 0xa4, 0xe5, 0x61, 0x62, 0x63]);
      writeFileSync(big5, bytes);
      writeFileSync(b, unspaced);
      const { status, stderr } = run('-w', big5, b);
      expect(status).toBe(1);
      expect(stderr).toMatch(/^pangu: error: .*utf-8.*\n$/);
      expect(stderr).toContain(big5);
      expect(readFileSync(big5).equals(bytes)).toBe(true);
      expect(readFileSync(b, 'utf8')).toBe(spaced);
    });

    it('keep a UTF-8 BOM byte for byte', () => {
      const a = join(dir, 'a.txt');
      writeFileSync(a, Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(unspaced)]));
      expect(run('-w', a).status).toBe(0);
      expect(readFileSync(a).equals(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(spaced)]))).toBe(true);
    });

    it.skipIf(process.platform === 'win32' || isRoot)('report an unwritable file and still rewrite the others', () => {
      const locked = join(dir, 'locked.txt');
      const b = join(dir, 'b.txt');
      writeFileSync(locked, unspaced);
      chmodSync(locked, 0o444);
      writeFileSync(b, unspaced);
      const { status, stderr } = run('-w', locked, b);
      expect(status).toBe(1);
      expect(stderr).toContain(locked);
      expect(readFileSync(locked, 'utf8')).toBe(unspaced);
      expect(readFileSync(b, 'utf8')).toBe(spaced);
    });

    it('reject combinations with -t, -f and -c', () => {
      const a = join(dir, 'a.txt');
      writeFileSync(a, unspaced);
      expect(run('-w', '-t', a).stderr).toContain('pangu: error: argument --text: not allowed with argument --write');
      expect(run('-w', '-f', a).stderr).toContain('pangu: error: argument --file: not allowed with argument --write');
      expect(run('-w', '-c', a).stderr).toContain('pangu: error: argument --check: not allowed with argument --write');
      expect(run('-w', '-c', a).status).toBe(1);
      expect(readFileSync(a, 'utf8')).toBe(unspaced);
    });
  });
});
