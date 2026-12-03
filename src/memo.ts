// 빠른 메모 — 머리줄 왼쪽 위 EDITH 를 누르면 뜨는 창에 적어 둔 생각. 최신이 앞이고, 이 기기의 파일 하나(~/.local/share/edith/memos.json)에만 쌓는다.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DATA_DIR } from './config.ts';

export type Memo = { at: number; text: string };
export const MEMOS = join(DATA_DIR, 'memos.json');

// 적어 둔 메모. 파일을 못 읽으면(손으로 고치다 깨졌을 때 등) 그 파일을 .broken 으로 옮겨 두고 빈 채로 시작한다 — 다음 저장이 덮어써 메모를 잃지 않게.
export function loadMemos(file = MEMOS): Memo[] {
  let text: string;
  try { text = readFileSync(file, 'utf8'); } catch { return []; }
  try {
    const v = JSON.parse(text) as unknown;
    if (Array.isArray(v) && v.every(m => typeof m?.at === 'number' && typeof m?.text === 'string')) return v as Memo[];
  } catch { /* 아래로 */ }
  try { renameSync(file, `${file}.broken`); } catch { /* 옮기지 못해도 빈 채로 */ }
  return [];
}

// 옆 파일에 다 쓴 뒤 바꿔치기한다 — 쓰는 도중에 꺼져도 앞의 메모가 반쯤 지워지지 않게
export function saveMemos(memos: Memo[], file = MEMOS) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.new`, JSON.stringify(memos), { mode: 0o600 });
  renameSync(`${file}.new`, file);
}

// 화면이 보낸 것 — {op: "add", text} 는 맨 앞에 남기고, {op: "del", at} 은 그 메모를 지운다. 받지 않을 값이면 까닭 글.
export function memoOp(memos: Memo[], b: { op?: unknown; text?: unknown; at?: unknown }, now = Date.now()): Memo[] | string {
  if (b.op === 'add') {
    if (typeof b.text !== 'string' || !b.text.trim()) return '빈 메모';
    if (b.text.length > 20_000) return '메모가 너무 길다(2만 자까지)';
    // 같은 ms 에 둘을 남겨도 지울 때 섞이지 않게 앞 메모보다 늘 뒤 시각으로
    return [{ at: Math.max(now, (memos[0]?.at ?? 0) + 1), text: b.text.trim() }, ...memos];
  }
  if (b.op === 'del' && typeof b.at === 'number') return memos.filter(m => m.at !== b.at);
  return 'op 는 add · del';
}
