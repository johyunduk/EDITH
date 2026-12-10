import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draw, parse } from '../web/src/a2ui.ts';

test('A2UI 카드 — 코웍 부품으로 그리고, 글은 이스케이프, 링크는 https 만', () => {
  const src = [
    '{"version":"1.0","createSurface":{"surfaceId":"a","catalogId":"cowork","components":[',
    '{"id":"root","component":"Column","children":["c","l"]},',
    '{"id":"c","component":"Callout","tone":"결론","title":"노쇼","question":"몇 건?","text":"**412건** <i>"},',
    '{"id":"l","component":"Links","items":[{"label":"x","href":"javascript:alert(1)"},{"label":"y","href":"https://a.b"}]}',
    ']}}',
  ].join('\n');
  const html = draw(parse(src)[0]);
  assert.match(html, /<div class="a2-co ok"><b class="a2-h">노쇼<\/b>/);
  assert.match(html, /<b>412건<\/b> &lt;i&gt;/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /href="https:\/\/a\.b"/);
  assert.throws(() => parse('{"nope":1}'), /모르는 메시지/);
  assert.throws(() => parse('{"createSurface":{"surfaceId":"a","components":[{"id":"x","component":"Text"}]}}'), /root 부품 없음/);
});
