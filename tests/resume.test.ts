import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extractText, getDocumentProxy } from 'unpdf';
import { PDF, PHONE, doneOnly, withoutPhone } from '../scripts/resume.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url));

// The log of this test is public. So when it fails it never prints what it found.
test('the résumé anyone can download has no phone number in it', async () => {
  const file = read(PDF), pdf = await getDocumentProxy(new Uint8Array(file)), { text } = await extractText(pdf, { mergePages: true });
  // If the text can't be read, a number could be hiding in it. Then it must not go live either.
  for (const known of ['Neha Sharma', 'nehasharma.byte@gmail.com', 'nehavoc.dev', 'Education', 'Projects', 'Open source']) assert.ok(text.includes(known), `can't find "${known}" in the PDF`);
  assert.ok(!/\/Subtype\s*\/Image/.test(file.toString('latin1')), 'there is a picture in it, and this test can not read pictures');
  const { info } = await pdf.getMetadata() as { info: Record<string, unknown> };
  assert.ok(!PHONE.test([text, info['Title'], info['Author'], info['Subject'], info['Keywords']].join(' | ')), 'ten digits or more in a row: that looks like a phone number');
  const links: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) for (const { url } of await (await pdf.getPage(n)).getAnnotations()) if (url) links.push(url);
  assert.ok(links.length > 5 && links.every((l) => /^(https:\/\/(?!wa\.me|api\.whatsapp)|mailto:)/.test(l)), 'a link in it calls or texts someone');
  assert.equal(pdf.numPages, 1, 'the site says it is one page');
  // Neha tells people about things once they have happened. And the public one counts no members.
  assert.ok(!/upcoming|\bexam\b|\d[\d,]*\+? members/i.test(text), 'there is a plan or a member count in it');
});

test('a phone number is cut out however it is written, and nothing else is', () => {
  const doc = (n: string) => `<h1>Neha Sharma</h1>\n<p>India · neha@example.com${n} · <a href="https://nehavoc.dev">nehavoc.dev</a></p>\n<p>Hi</p>`;
  for (const n of ['9876543210', '98765 43210', '+91 98765 43210', '+91-98765-43210', '(+91) 9876543210', '<a href="tel:+919876543210">call me</a>']) assert.equal(withoutPhone(doc(` · ${n}`)), doc(''), n);
  assert.throws(() => withoutPhone(`${doc('')}<p>Call me on 98765 43210</p>`), /phone number/);
  for (const fine of ['blocked 190 of 195 attacks but broke 5 of 30', 'from zero in April 2026 to 1,234+ members', 'linkedin.com/in/neha-sharma-b08737316', 'PR #3285, issue #3895, GuideLLM 0.8.1']) assert.ok(!PHONE.test(fine), fine);
});

test('plans and member counts are cut out, everything else stays', () => {
  const li = (s: string) => `<li><p>${s}</p></li>`, talk = li('Speaker, Somewhere (November 2026): “A talk”.');
  assert.equal(doneOnly(`<ul>${talk}${li('Speaker, Elsewhere (March 2030, upcoming): “Another talk (with brackets)”.')}${talk}</ul>`), `<ul>${talk}${talk}</ul>`);
  assert.equal(doneOnly(li('Cloud: AWS (Some Certificate exam in March 2030), security')), li('Cloud: AWS, security'));
  assert.equal(doneOnly(li('Leader: grew from zero in April 2026 to 1,234+ members; organize events.')), li('Leader: started from zero in April 2026; organize events.'));
});

test('the button and Nyx both point at a file that exists', () => {
  const address = PDF.replace('public', '');
  assert.ok(read('src/app.js').toString().includes(`href="${address}" download`));
  assert.ok(read('nyx/fact-sheet.md').toString().includes(`https://nehavoc.dev${address}`));
});
