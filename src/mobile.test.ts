import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { HPane } from '../web/src/api.ts';
import { approvals, deployCards, deployDays, phoneRoute, phoneRuns, runPct, type DeployItem, type RunItem } from '../web/src/mobile/data.ts';

test('폰 주소 — 데스크톱 주소를 폰 화면으로', () => {
  assert.deepEqual(phoneRoute(''), { tab: 'home' });
  assert.deepEqual(phoneRoute('#/herdr'), { tab: 'chats' });
  assert.deepEqual(phoneRoute('#/herdr/w1%3Ap2'), { tab: 'chats', screen: 'chat', id: 'w1:p2' });
  assert.deepEqual(phoneRoute('#/runs/12/out/3'), { tab: 'runs', screen: 'run', id: '12' });
  assert.deepEqual(phoneRoute('#/results'), { tab: 'deploy' });
  assert.deepEqual(phoneRoute('#/workshop/eng'), { tab: 'home', screen: 'pc' });
  assert.deepEqual(phoneRoute('#/settings'), { tab: 'home', screen: 'settings' });
});

const pane = (id: string, status: string, push?: string) => ({ id, status, push, agent: 'claude' }) as unknown as HPane;
const run = (id: number, state: string, created = id): RunItem => ({ id, name: `r${id}`, state, created, total: 4, done: 1 });

test('승인 — 푸시 승인이 먼저, 그다음 확인 필요 런', () => {
  const got = approvals([pane('a', 'blocked'), pane('b', 'working'), pane('c', 'blocked', 'main')], [run(1, 'running'), run(2, 'check')]);
  assert.deepEqual(got.map(x => x.kind === 'pane' ? x.pane.id : x.run.id), ['c', 'a', 2]);
});

test('런 차례 — 확인 필요부터, 끝은 최근 몇 개만, 버림은 뺀다', () => {
  const got = phoneRuns([run(1, 'done', 1), run(2, 'running'), run(3, 'check'), run(4, 'dropped'), run(5, 'done', 5), run(6, 'done', 6)], 2);
  assert.deepEqual(got.map(r => r.id), [3, 2, 6, 5]);
  assert.equal(runPct(run(1, 'running')), 25);
  assert.equal(runPct({ ...run(1, 'queued'), total: 0 }), 0);
});

test('배포 카드 — 안건마다 묶고 가장 뒤처진 레포 기준, 배포일 순', () => {
  const env = (n: number) => Array.from({ length: 3 }, (_, i) => ({ state: i < n ? 'in' : 'missing' }));
  const item = (id: string, tag: string, n: number, date?: string, extra: Partial<DeployItem> = {}): DeployItem =>
    ({ id, repo: `/r/${id}`, branch: `b/${id}`, tag, notes: [], date, tasks: [], state: { pushed: true, envs: env(n) }, ...extra });
  const cards = deployCards({
    envs: [{ name: 'dev', ref: 'origin/dev' }, { name: 'stage', ref: 'origin/stage' }, { name: 'prod', ref: 'origin/master' }],
    items: [
      item('a1', '공지', 2, '2026-12-09', { tasks: [{ env: 'stage', text: '캐시', done: false }] }), item('a2', '공지', 1),
      item('b', '대시보드', 3, '2026-12-04'), item('c', '보관', 3, undefined, { done: '2026-12-01' }),
    ],
  });
  assert.deepEqual(cards.map(c => c.name), ['대시보드', '공지']);
  const notice = cards[1];
  assert.deepEqual(notice.marks, [true, true, true, false, false]);   // a2 가 dev 까지 — 뒤처진 쪽
  assert.equal(notice.next, 'stage');
  assert.equal(notice.left, 1);
  assert.equal(cards[0].next, undefined);   // 운영까지 다 감
  assert.deepEqual(deployDays(cards).map(g => g.label), ['12/04 (금) 배포', '12/09 (수) 배포']);
});
