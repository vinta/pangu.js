import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { Pangu } from '../shared/index.js';

// Reading with the 'utf8' encoding turns invalid bytes into U+FFFD without an error, which loses the text for good once the result is written back
const utf8Decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

export class NodePangu extends Pangu {
  public async spaceFile(path: string) {
    return this.spaceText(utf8Decoder.decode(await readFile(path)));
  }

  public spaceFileSync(path: string) {
    return this.spaceText(utf8Decoder.decode(readFileSync(path)));
  }
}

export const pangu = new NodePangu();

export default pangu;
