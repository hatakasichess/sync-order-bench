import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findLeaks } from '../scripts/lib/leaks.mjs';

const me = '1+someone@users.noreply.github.com';
const commit = (over) => ({ author: me, committer: me, message: 'A change', files: [], ...over });
const inFile = (text, path = 'README.md') => findLeaks(commit({ files: [{ path, text }] }));
// Written in parts, so that this file passes the check itself.
const mail = ['someone', 'mail.com'].join('@');

test('an ordinary commit is fine', () => {
  assert.deepEqual(findLeaks(commit({ message: 'Fix\n\nCo-Authored-By: Claude <noreply@anthropic.com>', files: [{ path: '.env.example', text: 'KEY=' }] })), []);
});

test('finds private files, wherever they are', () => {
  for (const path of ['private/PLAN.md', '.env', 'app/.env.local', 'environment/code.tar.gz']) assert.equal(inFile('', path).length, 1, path);
});

test('finds email addresses in the author, the message and the files', () => {
  assert.equal(findLeaks(commit({ author: mail })).length, 1);
  assert.equal(findLeaks(commit({ message: `Thanks ${mail}` })).length, 1);
  assert.deepEqual(inFile(`one\ntwo ${mail}`), ['README.md:2: an email address']);
});

test('finds paths of a computer', () => {
  for (const path of [['C:', 'Users', 'me'].join('\\'), ['d:', 'projects'].join('/'), ['', 'home', 'me', 'x'].join('/')]) assert.equal(inFile(`see ${path}`).length, 1, path);
  assert.deepEqual(inFile('/app/meter, https://example.com/home/page'), []);
});

test('finds tokens and does not print them', () => {
  const token = 'ghp_' + 'a1B2'.repeat(9);
  const found = inFile(`token=${token}`);
  assert.equal(found.length, 1);
  assert.ok(!found[0].includes(token));
});
