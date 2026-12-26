// Makes the public résumé PDF from the résumé doc.
//
//   npm run resume -- "Neha Sharma - Resume.html"      (the doc, exported as HTML)
//
// The phone number is cut out before the PDF is made, so it was never in the file. Plans and member counts go, too.
// tests/resume.test.ts reads the finished PDF and stops the deploy if there is one in it anyway.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const PDF = 'public/Neha-Sharma-Resume.pdf';
// Ten digits or more, however they are spaced: +91 98765 43210, (987) 654-3210, 9876543210
export const PHONE = /\+?\d(?:[\s().–-]*\d){9,}/;

const root = fileURLToPath(new URL('../', import.meta.url));
const font = (name: string) => pathToFileURL(join(root, 'node_modules/@fontsource', name)).href;

export function withoutPhone(html: string): string {
  const [first = '', ...rest] = html.split('</p>'); // the contact line: India · email · phone · links
  const kept = first.split(' · ').filter((part) => !PHONE.test(part.replace(/<[^>]*>/g, '')) && !/href="(tel|sms):/.test(part));
  const out = [kept.join(' · '), ...rest].join('</p>');
  if (PHONE.test(out.replace(/<[^>]*>/g, ' ')) || /href="(tel|sms):/.test(out)) throw new Error('There is still something that looks like a phone number outside the contact line. Take it out of the doc first.');
  return out;
}

// The public one only has what is already done: no exam or talk that is still ahead, and no member counts.
// The doc keeps them, for the people Neha sends it to herself.
export function doneOnly(html: string): string {
  return html
    .replace(/<li>(?:(?!<\/li>)[\s\S])*\bupcoming\b(?:(?!<\/li>)[\s\S])*<\/li>/gi, '')
    .replace(/ \([^()]*\bexam in [^()]*\)/gi, '')
    .replace(/: grew from zero in (\w+ \d{4}) to [\d,]+\+? members;/gi, ': started from zero in $1;');
}

export function page(html: string): string {
  const body = html.replace(/(\s|^)([\w.]+@[\w.]+\w)(?=\s)/, '$1<a href="mailto:$2">$2</a>');
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Neha Sharma - Résumé</title><style>
@font-face{font-family:Geist;font-weight:400;src:url(${font('geist/files/geist-latin-400-normal.woff2')})}
@font-face{font-family:Geist;font-weight:600;src:url(${font('geist/files/geist-latin-600-normal.woff2')})}
@font-face{font-family:"Instrument Serif";src:url(${font('instrument-serif/files/instrument-serif-latin-400-normal.woff2')})}
@page{size:A4;margin:11mm 15mm 9mm}
*{margin:0;padding:0;box-sizing:border-box}
body{font:400 9.1pt/12.3pt Geist;color:#15173a;font-variant-ligatures:none}
h1{font:400 28pt/28pt "Instrument Serif"}
h1+p{margin:3pt 0 6pt;color:#4a4b68}h1+p a{white-space:nowrap}
h2{font:400 15pt/16pt "Instrument Serif";margin:8.5pt 0 4pt;padding-bottom:1.5pt;border-bottom:.6pt solid #cfcbe6;break-after:avoid}
a{color:inherit;text-decoration:underline;text-decoration-color:#a99be8;text-decoration-thickness:.7pt;text-underline-offset:1.6pt}
strong{font-weight:600}
ul{list-style:none}
li{position:relative;padding-left:9pt;margin-bottom:2.1pt;break-inside:avoid}
li::before{content:"•";position:absolute;left:0;color:#ff5a3c}
</style><body>${body}</body></html>`;
}

export function chrome(): string {
  const found = [process.env.CHROME, '/opt/pw-browsers/chromium', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'].find((p) => p && existsSync(p));
  if (!found) throw new Error('Chrome not found. Put its path in the CHROME variable.');
  return found;
}

export function print(html: string, to: string): void {
  const folder = mkdtempSync(join(tmpdir(), 'resume-')), file = join(folder, 'resume.html');
  try {
    writeFileSync(file, page(html));
    execFileSync(chrome(), ['--headless', '--disable-gpu', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), '--no-pdf-header-footer', '--user-agent=nehavoc.dev', '--virtual-time-budget=4000', `--print-to-pdf=${resolve(to)}`, pathToFileURL(file).href], { stdio: 'pipe', timeout: 60_000 });
  } finally { rmSync(folder, { recursive: true, force: true }); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const doc = process.argv[2];
  if (!doc) throw new Error('Which file? npm run resume -- "Neha Sharma - Resume.html"');
  print(doneOnly(withoutPhone(readFileSync(doc, 'utf8'))), join(root, PDF));
  console.log(`${PDF} is ready. npm test checks it once more, then have a look at it yourself.`);
}
