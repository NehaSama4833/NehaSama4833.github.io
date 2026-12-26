import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAIL, toGmail } from '../src/mail.ts';

test('a mail link becomes the same letter in Gmail, and only ever to Neha', () => {
  assert.equal(toGmail(`mailto:${MAIL}`), `https://mail.google.com/mail/?view=cm&fs=1&to=${MAIL}`);
  assert.equal(toGmail(`mailto:${MAIL}?subject=About%20your%20r%C3%A9sum%C3%A9`), `https://mail.google.com/mail/?view=cm&fs=1&to=${MAIL}&su=About%20your%20r%C3%A9sum%C3%A9`);
  const odd = new URL(toGmail(`mailto:${MAIL}?subject=a%26bcc%3Devil%40x.io&bcc=evil@x.io`));
  assert.deepEqual([...odd.searchParams.keys()], ['view', 'fs', 'to', 'su']); assert.equal(odd.searchParams.get('to'), MAIL);
});
