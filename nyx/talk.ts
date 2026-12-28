// Talk to Nyx in the terminal: node nyx/talk.ts          or to your own one: node nyx/talk.ts my-nyx
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { Nyx } from '../src/nyx-brain.ts';

const folder = resolve(process.argv[2] ?? import.meta.dirname), brain = readFileSync(resolve(folder, 'brain.bin'));
const nyx = new Nyx(brain.buffer.slice(brain.byteOffset, brain.byteOffset + brain.byteLength) as ArrayBuffer, readFileSync(resolve(folder, 'fact-sheet.md'), 'utf8'));
const chat = createInterface({ input: process.stdin, output: process.stdout }), recent: string[] = [];
let earlier: string | null = null;

console.log('Ask away. Ctrl+C to leave.');
chat.setPrompt('\nyou: ');
chat.prompt();
for await (const question of chat) {
  if (question.trim()) {
    const reply = nyx.ask(question, { earlier, recent });
    earlier = reply.topic ?? earlier;
    recent.push(reply.text);
    console.log(`nyx: ${reply.text}${reply.source === 'ask' ? ` ${reply.topics.map((t) => t.label).join(' / ')}` : ''}${reply.links.map((l) => ` ${l.url}`).join('')}   (${Math.round(reply.ms)} ms)`);
  }
  chat.prompt();
}
