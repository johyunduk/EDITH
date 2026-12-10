// 대화 칸이 쓰는 규칙 — 답 태그 나누기(색 상자), 커밋 상자 글 풀기, 곁 질문 접기. 화면(Chat.tsx · Answer.tsx)과 시험(src/talk.test.ts)이 같이 쓴다.

// 답 태그 — 답에 남는 인용문 표시. `> [!결론]` 줄 다음에 `> ` 로 이어지는 줄이 내용이다. EDITH 는 색 상자로 그리고, 다른 화면(터미널 · GitHub)에서는 그냥 인용문으로 보인다.
// 답을 이렇게 쓰게 하려면 Claude 에게 규칙(CLAUDE.md 등)으로 알려 준다 — 쓰는 법은 docs/customize.md 「답 태그」.
// 해결 방안 — 짚은 문제마다 고칠 방향. 프로토타입 — Claude 가 만든 HTML 파일, 줄마다 경로 하나(protoPaths).
export const TAGS = ['결론', '할 일', '주의', '확인 못 함', '커밋', '해결 방안', '프로토타입'] as const;
export type Tag = typeof TAGS[number];
// card — 닫힌 ```a2ui 블록 안의 글(A2UI 메시지, a2ui.ts). 화면이 카드로 그리고 나머지 글은 접는다(코웍 · 데스크톱 앱과 같게)
export type Part = { tag?: Tag; text: string; card?: true };

const tagOf = (line: string) => {
  const m = line.trim().match(/^>\s*\[!(.+)\]$/);
  return m && (TAGS as readonly string[]).includes(m[1]) ? m[1] as Tag : undefined;
};

// 답을 태그 상자 · 카드 블록과 나머지 마크다운으로 나눈다. 코드 블록 안의 태그 모양 줄은 글로 둔다. 태그 · 카드가 없으면 원래 글 하나 그대로.
// 닫는 ``` 가 없는 ```a2ui 는 글로 둔다(쓰는 중인 답).
export function answerParts(text: string): Part[] {
  const parts: Part[] = [], lines = text.split('\n');
  let rest = '', fence = false;
  for (let i = 0; i < lines.length; i++) {
    const end = !fence && lines[i].trim() === '```a2ui' ? lines.findIndex((l, j) => j > i && l.trim() === '```') : -1;
    if (end > 0) {
      if (rest.trim()) parts.push({ text: rest });
      rest = '';
      parts.push({ card: true, text: lines.slice(i + 1, end).join('\n') });
      i = end;
      continue;
    }
    const tag = fence ? undefined : tagOf(lines[i]);
    if (!tag) {
      if (lines[i].trimStart().startsWith('```')) fence = !fence;
      rest += `${lines[i]}\n`;
      continue;
    }
    const body: string[] = [];
    while (i + 1 < lines.length && lines[i + 1].trimStart().startsWith('>')) body.push(lines[++i].trimStart().slice(1).replace(/^ /, ''));
    if (rest.trim()) parts.push({ text: rest });
    rest = '';
    parts.push({ tag, text: body.join('\n').trim() });
  }
  if (!parts.length) return [{ text }];
  if (rest.trim()) parts.push({ text: rest });
  return parts;
}

// 프로토타입 상자의 파일 경로들 — 줄마다 하나, 목록 표시(- )와 감싼 ` 는 뗀다. ~/ 는 서버가 홈으로 푼다.
export const protoPaths = (body: string) => body.split('\n').map(l => l.trim().replace(/^- /, '').trim().replace(/^`+|`+$/g, '').trim()).filter(Boolean);

// 커밋 상자의 레포 한 묶음 — 머리줄(원격 레포 이름 · 작업 폴더)과 단계(커밋 · 머지 · 푸시, 단계마다 줄들).
export type CommitGroup = { name: string; path: string; steps: { label: string; lines: string[] }[] };

// 커밋 상자 글 → 레포 묶음. 「이름: 값」 줄에서 레포는 새 묶음, 커밋 · 머지 · 푸시는 단계, 이름 없는 줄은 바로 앞 단계의 다음 줄(푸시 여럿을 한 줄씩).
export function commitGroups(body: string): CommitGroup[] {
  const groups: CommitGroup[] = [];
  for (const line of body.split('\n').map(l => l.trim()).filter(Boolean)) {
    const m = line.match(/^(레포|커밋|머지|푸시)\s*:\s*(.*)$/);
    if (m?.[1] === '레포') {
      const path = m[2].split('`')[1] ?? m[2], remote = m[2].match(/\(([^()]*)\)\s*$/)?.[1] ?? '';
      groups.push({ name: (remote || path).split(/[/:]/).at(-1) ?? '', path, steps: [] });
      continue;
    }
    if (!groups.length) groups.push({ name: '', path: '', steps: [] });
    const g = groups.at(-1)!, last = g.steps.at(-1);
    if (m) g.steps.push({ label: m[1], lines: [m[2]] });
    else if (last) last.lines.push(line);
    else g.steps.push({ label: '', lines: [line] });
  }
  return groups;
}

// 커밋 상자 한 줄의 조각 — 그냥 글, 브랜치(알약), 해시 · 범위(흐린 고정폭), 화살표.
export type Seg = { kind: 'text' | 'branch' | 'hash'; text: string } | { kind: 'arrow' };

// 백틱 안은 브랜치 — 16진 7~40자나 「..」 범위면 해시. 백틱 밖의 「→」 는 화살표.
export function commitSegs(line: string): Seg[] {
  const segs: Seg[] = [];
  line.split('`').forEach((piece, i) => {
    if (i % 2) { segs.push({ kind: piece.includes('..') || /^[0-9a-f]{7,40}$/i.test(piece) ? 'hash' : 'branch', text: piece }); return; }
    piece.split('→').forEach((t, j) => {
      if (j) segs.push({ kind: 'arrow' });
      if (t.trim()) segs.push({ kind: 'text', text: t.trim() });
    });
  });
  return segs;
}

// 곁 질문 — 위로 올려 읽던 중에 보내 답을 카드로 본 질문. 보낼 때 끝 항목 자리(at) → 펴 뒀나.
// 보낼 때 자리 뒤의 첫 내 말이 그 질문이다. 질문 자리 → (보낼 때 자리, 펴 뒀나)와, 항목마다 숨기나(접힌 질문 뒤부터 다음 내 말 · 다른 세션 말 앞까지).
type TalkItem = { kind: string; at?: number };
export function asideRows(items: TalkItem[], asides: Map<number, boolean>) {
  const found = new Map<number, { after: number; open: boolean }>();
  for (const [after, open] of asides) {
    const q = items.find(i => i.kind === 'user' && (i.at ?? -1) > after);
    if (q?.at !== undefined) found.set(q.at, { after, open });
  }
  let hide = false;
  const hidden = items.map(i => {
    if (i.kind === 'user' || i.kind === 'peer') { hide = i.kind === 'user' && found.get(i.at ?? -1)?.open === false; return false; }
    return hide;
  });
  return { found, hidden };
}

// 그 질문의 답 — 보낼 때 자리 뒤 첫 내 말 다음부터 다음 내 말 · 다른 세션 말 앞까지의 글(도구 줄 빼고). 질문이 아직 기록에 없으면 null.
export function answerOf<T extends TalkItem>(items: T[], after: number) {
  const k = items.findIndex(i => i.kind === 'user' && (i.at ?? -1) > after);
  if (k < 0) return null;
  const end = items.findIndex((i, j) => j > k && (i.kind === 'user' || i.kind === 'peer'));
  return { ask: items[k], said: items.slice(k + 1, end < 0 ? undefined : end).filter(i => i.kind === 'text') };
}

// 답 카드 자리(대화 칸 대비 x · y · 너비 · 높이)를 dx · dy 만큼 옮기거나(resize 면 오른쪽 아래를 늘려) 칸 안에 맞춘다 — 너비 0.3 · 높이 0.15 보다 작아지지 않는다.
export type Rect = [number, number, number, number];
export function cardRect([x, y, w, h]: Rect, dx: number, dy: number, resize: boolean): Rect {
  const c = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  const [nx, ny, nw, nh] = resize ? [x, y, c(w + dx, 0.3, 1 - x), c(h + dy, 0.15, 1 - y)] : [x + dx, y + dy, c(w, 0.3, 1), c(h, 0.15, 1)];
  return [c(nx, 0, 1 - nw), c(ny, 0, 1 - nh), nw, nh];
}
