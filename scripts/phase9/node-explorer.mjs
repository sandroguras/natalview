import { readFileSync } from 'node:fs';
import { explorer } from './explorer.mjs';
export default explorer(readFileSync('.cache/sky9.bin'), JSON.parse(readFileSync('.cache/stars8.json')));
