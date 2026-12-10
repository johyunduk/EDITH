// 에이전트 답 — 답 태그(talk.ts answerParts)는 색 상자로, 나머지는 마크다운 그대로. 태그가 없으면 전처럼 마크다운 하나.
// 내 말풍선이 강조색 계열이라 상자는 강조색을 피한다 — 결론은 무채색 카드(왼쪽 굵은 줄), 할 일은 보라, 주의는 노랑, 커밋은 주황, 해결 방안 · 프로토타입은 하늘, 확인 못 함은 상자 없이 흐린 글씨.
// ```a2ui 카드 블록은 카드로 그리고 나머지 글은 「글로 보기」 로 접는다(코웍 · 데스크톱 앱과 같게) — 프로토타입 상자는 누를 것이라 접지 않는다.
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Icon, Md } from './ui.tsx';
import { WARN } from './herdrUi.tsx';
import { answerParts, commitGroups, commitSegs, type Part } from './talk.ts';
import { draw, mountCharts, parse } from './a2ui.ts';
import { ProtoBox } from './Proto.tsx';
import './a2ui.css';

// 폰 대화 화면은 결론만 펴고 나머지(본문 · 할 일 · 주의 · 커밋 · 확인 못 함)는 칩으로 접는다 — mobile/Chats.tsx 가 켠다
export const CompactAnswer = createContext(false);

const ARROW = <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>;   // lucide arrow-right
const COMMIT = <><circle cx="12" cy="12" r="3" /><path d="M3 12h6" /><path d="M15 12h6" /></>;   // lucide git-commit-horizontal
const MERGE = <><circle cx="18" cy="18" r="3" /><circle cx="6" cy="6" r="3" /><path d="M6 21V9a9 9 0 0 0 9 9" /></>;   // lucide git-merge
const FIX = <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />;   // lucide wrench
const PUSH = <><path d="m18 9-6-6-6 6" /><path d="M12 3v14" /><path d="M5 21h14" /></>;   // lucide arrow-up-from-line

type Surface = ReturnType<typeof parse>[number];
const tryParse = (src: string) => { try { return { cards: parse(src) as Surface[] }; } catch (e) { return { error: e instanceof Error ? e.message : String(e) }; } };

// 카드가 그려지는 답인가 — 대화 칸이 말풍선 바탕을 빼고 카드를 폭 그대로 놓는다(Chat.tsx)
export const hasCard = (text: string) => answerParts(text).some(p => p.card && tryParse(p.text).cards);

// t — 답이 적힌 시각(ms, 모르면 0). 프로토타입 상자가 「이 답 뒤에 고쳐짐」 을 가린다
export function Answer({ text, t = 0 }: { text: string; t?: number }) {
  const { parts, cards } = useMemo(() => {
    const cards: Surface[] = [];
    const parts = answerParts(text).filter(p => { const r = p.card ? tryParse(p.text) : undefined; if (r?.cards) cards.push(...r.cards); return !r?.cards; });
    return { parts, cards };
  }, [text]);
  const compact = useContext(CompactAnswer);
  if (cards.length) {
    const protos = parts.filter(p => p.tag === '프로토타입'), rest = parts.filter(p => p.tag !== '프로토타입' && (p.tag || p.text.trim()));
    return (
      <div className="min-w-0 space-y-2.5">
        {cards.map((s, i) => <A2Card key={i} s={s} />)}
        {protos.map((p, i) => <Box key={i} part={p} t={t} />)}
        {rest.length > 0 && <TextFold parts={rest} t={t} />}
      </div>
    );
  }
  if (parts.length === 1 && !parts[0].tag && !parts[0].card) return <Md text={text} />;
  if (compact && parts.some(p => p.tag === '결론')) return <Folded parts={parts} t={t} />;
  return <div className="min-w-0 space-y-2.5">{parts.map((p, i) => <Box key={i} part={p} t={t} />)}</div>;
}

// 카드 한 장 — 코웍 그리기(a2ui.ts)가 만든 HTML(글은 이스케이프됨). 그래프는 화면에 붙어 폭을 안 뒤에 그린다
function A2Card({ s }: { s: Surface }) {
  const ref = useRef<HTMLDivElement>(null), html = useMemo(() => draw(s) as string, [s]);
  useEffect(() => { if (ref.current) mountCharts(ref.current, s); }, [s]);
  return <div ref={ref} className="a2c" dangerouslySetInnerHTML={{ __html: html }} />;
}

// 카드 밑 「글로 보기」 — 펴면 글 전체를 말풍선 바탕으로(카드 답은 바깥 말풍선이 없다)
function TextFold({ parts, t }: { parts: Part[]; t: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button aria-expanded={open} onClick={() => setOpen(!open)} className={`h-8 rounded-full border border-foreground/15 bg-card px-3 text-xs font-semibold ${open ? 'ring-2 ring-ring/30' : ''}`}>글로 보기 {open ? '▴' : '▾'}</button>
      {open && <div className="w-fit max-w-full space-y-2.5 rounded-2xl rounded-tl-md bg-muted/70 px-3.5 py-2.5">{parts.map((p, i) => <Box key={i} part={p} t={t} />)}</div>}
    </>
  );
}

// 접은 답 — 결론 상자 아래에 나머지를 칩으로, 누르면 그 상자가 칩 아래에 펼쳐진다
const CHIP: Record<string, string> = {
  '본문': 'border-foreground/15 bg-card', '할 일': 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-400',
  '주의': 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400', '커밋': 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-400',
  '확인 못 함': 'border-foreground/15 text-muted-foreground', '해결 방안': 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400',
};
function Folded({ parts, t }: { parts: Part[]; t: number }) {
  const [open, setOpen] = useState<number[]>([]);
  const rest = parts.map((p, i) => ({ p, i })).filter(x => x.p.tag !== '결론' && x.p.tag !== '프로토타입');
  return (
    <div className="min-w-0 space-y-2">
      {parts.filter(p => p.tag === '결론').map((p, i) => <Box key={i} part={p} t={t} />)}
      {rest.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {rest.map(({ p, i }) => {
            const label = p.tag ?? '본문', on = open.includes(i);
            return <button key={i} aria-expanded={on} onClick={() => setOpen(o => on ? o.filter(x => x !== i) : [...o, i])}
              className={`h-8 rounded-full border px-3 text-xs font-semibold ${CHIP[label]} ${on ? 'ring-2 ring-ring/30' : ''}`}>{label} {on ? '▴' : '▾'}</button>;
          })}
        </div>
      )}
      {rest.filter(x => open.includes(x.i)).map(({ p, i }) => <Box key={i} part={p} t={t} />)}
      {parts.filter(p => p.tag === '프로토타입').map((p, i) => <Box key={`p${i}`} part={p} t={t} />)}
    </div>
  );
}

function Box({ part: { tag, text, card }, t }: { part: Part; t: number }) {
  if (card) return (   // 깨진 카드 블록 — 원문과 까닭
    <div className="space-y-1"><Md text={`\`\`\`json\n${text}\n\`\`\``} /><div className="text-xs text-destructive">⚠ 카드 형식 오류 — {tryParse(text).error}</div></div>
  );
  if (!tag) return <Md text={text} />;
  if (tag === '프로토타입') return <ProtoBox text={text} t={t} />;
  if (tag === '확인 못 함') return (
    <div className="border-t pt-2 text-muted-foreground [&_.md]:text-[0.8125rem] [&_.md]:text-muted-foreground">
      <div className="text-xs font-semibold">{tag}</div><Md text={text} />
    </div>
  );
  if (tag === '커밋') return <CommitBox text={text} />;
  const head = (tone: string, mark: React.ReactNode) => <div className={`mb-1 flex items-center gap-1.5 text-xs font-semibold ${tone}`}>{mark}{tag}</div>;
  if (tag === '결론') return (
    <div className="flex gap-2.5 rounded-xl border border-foreground/12 bg-card py-2.5 pr-3.5 pl-2.5">
      <span className="w-1 shrink-0 rounded-full bg-foreground" />
      <div className="min-w-0 flex-1">{head('text-foreground', <span className="size-1.5 rounded-full bg-foreground" />)}<Md text={text} /></div>
    </div>
  );
  if (tag === '해결 방안') return (
    <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-2.5">{head('text-sky-700 dark:text-sky-400', <Icon className="size-3.5">{FIX}</Icon>)}<Md text={text} /></div>
  );
  const todo = tag === '할 일';
  return (
    <div className={`rounded-xl border px-3.5 py-2.5 ${todo ? 'border-violet-500/40 bg-violet-500/10' : 'border-amber-500/40 bg-amber-500/10'}`}>
      {todo ? head('text-violet-700 dark:text-violet-400', <Icon className="size-3.5">{ARROW}</Icon>) : head('text-amber-700 dark:text-amber-400', <Icon className="size-3.5">{WARN}</Icon>)}
      <Md text={text} />
    </div>
  );
}

// 커밋 상자 — 레포마다 머리줄(원격 레포 이름 + 작업 폴더), 그 아래 커밋 · 머지 · 푸시를 세로 줄로 이은 단계.
// 브랜치는 알약, 해시 · 범위는 흐린 고정폭, 「 — 」 뒤 요약은 아랫줄.
function CommitBox({ text }: { text: string }) {
  const tone = 'text-orange-700 dark:text-orange-400';
  const line = (l: string) => {
    const [main, summary] = l.split(' — ');
    return (
      <div key={l}>
        <div className="flex flex-wrap items-center gap-1.5">
          {commitSegs(main).map((s, i) => s.kind === 'arrow' ? <b key={i} className={tone}>→</b>
            : s.kind === 'branch' ? <span key={i} className="rounded-full border border-orange-500/30 bg-orange-500/15 px-2 font-mono text-xs">{s.text}</span>
            : s.kind === 'hash' ? <span key={i} className="font-mono text-xs text-muted-foreground">{s.text}</span>
            : <span key={i}>{s.text}</span>)}
        </div>
        {summary && <div className="text-xs text-muted-foreground">{summary}</div>}
      </div>
    );
  };
  return (
    <div className="space-y-1.5 rounded-xl border border-orange-500/40 bg-orange-500/10 px-3.5 py-2.5 text-[0.84375rem]">
      <div className={`flex items-center gap-1.5 text-xs font-semibold ${tone}`}><Icon className="size-3.5">{COMMIT}</Icon>커밋 · 푸시</div>
      {commitGroups(text).map((g, i) => (
        <div key={i} className="space-y-2">
          {(g.name || g.path) && (
            <div className="flex flex-wrap items-center gap-2.5 border-b border-orange-500/30 pb-2">
              <span className="font-semibold">{g.name}</span><span className="font-mono text-xs text-muted-foreground">{g.path}</span>
            </div>
          )}
          {/* 단계 점을 잇는 세로 줄 — 점 바탕이 줄을 가린다 */}
          <div className="relative">
            <span className="absolute top-5 bottom-3 left-[10px] w-0.5 rounded bg-orange-500/35" />
            <div className="space-y-2.5">
              {g.steps.map((s, j) => (
                <div key={j} className="flex items-start gap-2">
                  <span className={`relative grid size-[22px] shrink-0 place-items-center rounded-full border border-orange-500 bg-card ${tone}`}>
                    <Icon className="size-3">{s.label === '머지' ? MERGE : s.label === '푸시' ? PUSH : COMMIT}</Icon>
                  </span>
                  <span className={`w-8 shrink-0 pt-0.5 text-xs font-semibold ${tone}`}>{s.label}</span>
                  <div className="min-w-0 flex-1 space-y-0.5">{s.lines.map(line)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
