import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claudeChip, columns, dropShared, firstChecks, homePhase, mainOutputs, merge, notionUrl, pastDays, phaseTime, phases, short, statusOf } from '../web/src/runFlow.ts';
import type { FlowStep } from '../web/src/stepFlow.ts';

// 맨 위: 엔진 i(체인 a · b) → 체인 p → be 갈래(체인 d → e) · fe 갈래(체인 f) → 체인 j. p 에 고치는 노드 x.
const E = (name: string) => ({ name, kind: 'engine' as const }), C = (name: string) => ({ name, kind: 'chain' as const });
const st = (key: string, boxes: FlowStep['boxes'], more: Partial<FlowStep> = {}): FlowStep =>
  ({ key, title: key, lane: boxes?.at(-1)?.name ?? '', group: key.slice(0, key.lastIndexOf('.') + 1), kind: 'skill', deps: [], boxes, ...more });
const STEPS = [
  st('i.a.1', [E('기획'), C('받기')]), st('i.a.2', [E('기획'), C('받기')]), st('i.b.1', [E('기획'), C('검증')]),
  st('p.1', [C('계획')]), st('p.x', [C('계획')], { fixOnly: true }),
  st('d.1', [C('DB')], { track: 'be' }), st('e.1', [C('BE 구현')], { track: 'be' }), st('f.1', [C('FE')], { track: 'fe' }),
  st('j.1', [C('E2E')]),
];

test('런 흐름 큰 단계 — 맨 위 상자마다, 엔진 안은 체인별 소제목, 고치는 노드는 세지 않는다', () => {
  const ps = phases(STEPS);
  assert.deepEqual(ps.map(p => [p.id, p.name, p.kind, p.track ?? '', p.keys.length]),
    [['i', '기획', 'engine', '', 3], ['p', '계획', 'chain', '', 1], ['d', 'DB', 'chain', 'be', 1], ['e', 'BE 구현', 'chain', 'be', 1], ['f', 'FE', 'chain', 'fe', 1], ['j', 'E2E', 'chain', '', 1]]);
  assert.deepEqual(ps[0].groups.map(g => [g.name, g.keys.length]), [['받기', 2], ['검증', 1]]);
  assert.deepEqual(ps[1].groups, [{ name: '', keys: ['p.1', 'p.x'] }]);
});

test('런 흐름 칸 — 이어진 갈래 단계는 갈래마다 줄 하나로 묶고, 갈래 없는 단계는 상자 하나', () => {
  const cols = columns(phases(STEPS));
  assert.deepEqual(cols.map(c => c.kind === 'box' ? c.phase.id : c.rows.map(r => `${r.track}:${r.phases.map(p => p.id).join('>')}`).join(' | ')),
    ['i', 'p', 'be:d>e | fe:f', 'j']);
});

test('런 흐름 상태 — 하나라도 돌면 live, 다 끝(건너뜀 포함)이면 done, 몇은 끝이면 part', () => {
  assert.equal(statusOf(['done', 'running', 'wait']), 'live');
  assert.equal(statusOf(['done', 'skipped']), 'done');
  assert.equal(statusOf(['done', 'wait']), 'part');
  assert.equal(statusOf(['wait']), 'wait');
  assert.equal(merge(['done', 'wait']), 'part');
  assert.equal(merge(['done', 'live']), 'live');
});

test('레일 처음 단계 — 지금, 없으면 마지막으로 끝난 단계(건너뛴 것 빼고), 그것도 없으면 첫 단계', () => {
  const ps = phases(STEPS), pick = (st: Record<string, string>, idle: string[] = []) =>
    homePhase(ps, p => (st[p.id] ?? 'wait') as 'live' | 'done' | 'part' | 'wait', p => idle.includes(p.id));
  assert.equal(pick({ i: 'done', p: 'done', d: 'live' }), 'd');
  assert.equal(pick({ i: 'done', p: 'done', f: 'done' }, ['f']), 'p');
  assert.equal(pick({}), 'i');
  assert.equal(homePhase([], () => 'wait', () => false), undefined);
});

test('단계 걸린 시간 — 시도마다 일한 시간 합, 도는 시도는 지금까지(답 기다림 뺌), 다른 노드 · 줄은 안 센다', () => {
  const es = [
    { kind: 'node', t: 1000, keys: ['a'], tone: 'done', work: 300 },
    { kind: 'rewind', t: 1500, keys: ['a'] },
    { kind: 'node', t: 2000, keys: ['b'], tone: 'done', work: 50 },
    { kind: 'node', t: 5000, keys: ['a'], tone: 'now', human: 400 },
  ];
  assert.deepEqual(phaseTime(es, ['a'], 6000), { start: 1000, took: 300 + 600 });
  assert.equal(phaseTime(es, ['x'], 6000), undefined);
});

test('산출물 줄 — 판에 올린 것 · 요약이 고른 것만 줄로, 하나도 없으면 모두 줄로', () => {
  const outs = [{ label: 'ERD', board: true }, { label: '기록' }, { label: '가이드' }];
  assert.deepEqual(mainOutputs(outs, ['가이드']), { main: [0, 2], rest: [1] });
  assert.deepEqual(mainOutputs([{ label: 'a' }, { label: 'b' }]), { main: [0, 1], rest: [] });
});

test('확인할 것 — 묶음 차례대로 앞 n개만', () => {
  const gs = [{ title: '가', items: ['1', '2'] }, { title: '나', items: ['3', '4'] }, { title: '다', items: ['5'] }];
  assert.deepEqual(firstChecks(gs, 3).map(g => [g.title, g.items]), [['가', ['1', '2']], ['나', ['3']]]);
  assert.equal(firstChecks(gs, Infinity).length, 3);
});

test('사람용 한 줄 — 요약의 첫 문장(「—」 앞)만, 길면 자른다', () => {
  assert.equal(short('기능 카드 2장을 만들었다. 사용자당 1건 덮어쓰기.\n둘째 줄'), '기능 카드 2장을 만들었다');
  assert.equal(short('Codex 리뷰 2왕복 — 지적 6건 모두 반영'), 'Codex 리뷰 2왕복');
  assert.equal(short('가'.repeat(100), 10), `${'가'.repeat(9)}…`);
  assert.equal(short(''), undefined);
});

test('Claude 설정 칩 — 모델 · 강도 · 누가 정했는지(이유 첫 낱말), 설정 없으면 기본', () => {
  assert.equal(claudeChip({ model: 'opus', effort: 'xhigh', why: '판단자 deep — 확신 0.51' }), 'Opus · xhigh · 판단자');
  assert.equal(claudeChip({ model: 'claude-sonnet-5-5', effort: 'medium' }), 'Sonnet · medium');
  assert.equal(claudeChip({}), '기본');
  assert.equal(claudeChip(null), undefined);
});

test('같은 낱말로 시작하는 이름 — 모두 같을 때만 뗀다', () => {
  assert.deepEqual(['우리 기획', '우리 BE 계획'].map(dropShared(['우리 기획', '우리 BE 계획'])), ['기획', 'BE 계획']);
  assert.deepEqual(['우리 기획', '테스트'].map(dropShared(['우리 기획', '테스트'])), ['우리 기획', '테스트']);
  assert.equal(dropShared(['우리', '우리 기획'])('우리 기획'), '우리 기획');   // 떼면 빈 이름이 되는 것이 있으면 그대로
  assert.equal(dropShared(['우리 기획'])('우리 기획'), '우리 기획');   // 하나뿐이면 그대로
});

test('런 입력의 노션 주소 — 첫 것만, 둘레 괄호 · 낫표 · 끝 문장부호 빼고', () => {
  assert.equal(notionUrl('https://www.notion.so/team/0123456789abcdef0123456789abcdef\n브랜치: x'), 'https://www.notion.so/team/0123456789abcdef0123456789abcdef');
  assert.equal(notionUrl('기획은 「https://acme.notion.site/Plan-abc?pvs=4」 참고.'), 'https://acme.notion.site/Plan-abc?pvs=4');
  assert.equal(notionUrl('이슈(https://notion.so/p/123), 그리고 https://notion.so/p/456.'), 'https://notion.so/p/123');
  assert.equal(notionUrl('https://github.com/a/b 와 notion.so 라는 말'), undefined);
  assert.equal(notionUrl('https://app.notion.com/4025b1b0fcd98188bd37e0a4d864af23'), 'https://app.notion.com/p/4025b1b0fcd98188bd37e0a4d864af23');
  assert.equal(notionUrl('https://app.notion.com/p/worksmate/4025b1b0fcd98188bd37e0a4d864af23'), 'https://app.notion.com/p/worksmate/4025b1b0fcd98188bd37e0a4d864af23');
});

test('지난 런 탭 — 찾기 낱말 · 상태로 거르고 만든 날로 묶는다', () => {
  const at = (d: number, h: number) => new Date(2026, 9, d, h).getTime(), now = new Date(2026, 9, 30, 18);
  const runs = [
    { id: 19, name: '엔진', state: 'done', created: at(30, 12), tag: 'TICKET-12', title: '목록 버튼' },
    { id: 17, name: '엔진', state: 'done', created: at(30, 9), tag: 'BUG-34', title: '연락처 저장', agenda: '연락처' },
    { id: 13, name: '엔진', state: 'dropped', created: at(26, 13), title: '한도 계산' },
  ];
  assert.deepEqual(pastDays(runs, '', 'all', now).map(([d, rs]) => [d, rs.map(r => r.id)]), [['오늘 10.30', [19, 17]], ['10.26', [13]]]);
  assert.deepEqual(pastDays(runs, '', 'dropped', now).map(([, rs]) => rs.map(r => r.id)), [[13]]);
  assert.deepEqual(pastDays(runs, 'bug 연락처', 'all', now).flatMap(([, rs]) => rs.map(r => r.id)), [17]);
  assert.deepEqual(pastDays(runs, '#13', 'all', now).flatMap(([, rs]) => rs.map(r => r.id)), [13]);
  assert.deepEqual(pastDays(runs, '없는말', 'all', now), []);
});
