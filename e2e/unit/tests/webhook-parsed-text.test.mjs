import assert from 'node:assert/strict';
import { test } from 'node:test';

import { htmlToText, webhookParsedText } from '../../../worker/src/utils/html_to_text.ts';

test('webhook parsedText uses readable HTML when plain text is empty', () => {
  const html = '<p>Hello <b>code</b></p><style>hidden</style><script>secret()</script>one<br>two &amp; three';
  assert.equal(webhookParsedText({ text: '', html }), 'Hello code \none\ntwo & three');
  assert.equal(webhookParsedText({ text: ' plain body ', html }), ' plain body ');
  assert.equal(webhookParsedText({ text: ' \n', html: '<p>from html</p>' }), 'from html');
  assert.equal(webhookParsedText({ text: '', html: '' }, 'test parsed text'), '');
  assert.equal(webhookParsedText(undefined, ''), '');
  assert.equal(webhookParsedText(null, 'test parsed text'), 'test parsed text');
});

test('htmlToText strips markup, preserves block breaks, and decodes entities', () => {
  const html = '<head><title>x</title></head><p>Line 1<br/>Line 2</p><div>&#65;&#x42; &quot;ok&quot; &#39;y&#39;</div>';
  assert.equal(htmlToText(html), 'Line 1\nLine 2\nAB "ok" \'y\'');
});

test('webhook parsedText keeps a literal < the same way htmlToText does', () => {
  const html = '<p>score < 10</p>';
  assert.equal(htmlToText(html), 'score < 10');
  assert.equal(webhookParsedText({ text: '', html }), htmlToText(html));

  const followedByBlock = '<p>score < 10</p><p>more</p>';
  assert.equal(webhookParsedText({ text: '', html: followedByBlock }), htmlToText(followedByBlock));
});

test('webhook parsedText keeps the body after an ignored block longer than 100000 characters', () => {
  for (const tag of ['style', 'script', 'head', 'svg']) {
    const html = `<${tag}>${'SECRET'.repeat(20000)}</${tag}><p>visible body</p>`;
    assert.ok(html.length > 100000);
    const result = webhookParsedText({ text: '', html });
    assert.equal(result, htmlToText(html));
    assert.equal(result.includes('SECRET'), false);
    assert.equal(result.includes('visible body'), true);
  }
});
