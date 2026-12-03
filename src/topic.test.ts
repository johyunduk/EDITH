import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tidy, topicInput, topicPrompt } from './topic.ts';

test('대화 주제 — 넘길 대화 · 앞 주제 · 답 거르기', () => {
  const it = (kind: string, text: string) => ({ t: 0, kind, text });
  const talk = [it('user', '<pasted_content id="1">배포 화면 고쳐 줘</pasted_content>'), it('tool', 'Bash ls'), it('text', '## 고쳤다\n- 두 군데'), it('user', '/compact')];
  assert.equal(topicInput(talk), '나: 배포 화면 고쳐 줘\n답: 고쳤다');
  // 길면 끝(최근)쪽만 6000자 안에서
  const long = Array.from({ length: 40 }, (_, n) => it('user', `${n}번 ${'가'.repeat(390)}`));
  const kept = topicInput(long);
  assert.ok(kept.length <= 6000 && kept.includes('나: 39번') && !kept.includes('나: 0번'));
  // 앞 주제가 있으면 그대로 두라고 넘긴다
  assert.ok(topicPrompt('배포 화면 글씨 키우기').includes('앞 주제: 배포 화면 글씨 키우기') && !topicPrompt().includes('앞 주제'));
  assert.equal(tidy(' 「배포 화면 글씨 키우기」.'), '배포 화면 글씨 키우기');
  assert.equal(tidy('전송할 때만 갱신하는 게 맞아요.\n\n이전 주제를 함께 넘기고…'), undefined);
  assert.equal(tidy(''), undefined);
  assert.equal(tidy('가'.repeat(61)), undefined);
  assert.equal(tidy(3), undefined);
});
