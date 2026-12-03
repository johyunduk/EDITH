// 서버(src/server.ts) 응답 모양과 조회. 실시간 갱신은 SSE — herdr 가 바뀌면 워크스페이스 목록을 다시 받는다.
import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

export type HWorkspace = {
  workspace_id: string; number: number; label: string; agent_status?: string; tab_count: number; pane_count: number; focused: boolean;
  worktree?: { repo_key: string; repo_name: string; checkout_path: string; is_linked_worktree: boolean };
};
export type HTab = { tab_id: string; workspace_id: string; number: number; label: string; agent_status?: string; pane_count: number };
export type HPane = {
  id: string; tab: string; workspace: string; agent: string | null; name: string | null; status: string | null;
  title: string; cwd: string; focused: boolean; cols: number; rows: number;
  push?: string;   // 승인 대기 중 main · master 푸시를 묻고 있으면 그 브랜치(서버 withPush — 커밋 지킴이 머리표)
  behind?: true;   // 대기 · 끝남인데 뒤에서 셸 · 모니터 · 에이전트가 도는 Claude pane(서버 withBehind)
  topic?: string;   // 에이전트 pane 의 대화 주제 한 줄(서버 src/topic.ts — Haiku 로 뽑아 둔 것)
};
type Box = { x: number; y: number; w: number; h: number };
export type HSplit = Box & { path: boolean[]; dir: string; ratio: number };
export type HLayout = { tab: string; zoomed: boolean; panes: (Box & { id: string })[]; splits: HSplit[] };
export type HerdrView = { focused: string; workspaces: HWorkspace[]; tabs: HTab[]; panes: HPane[]; layouts: HLayout[] };

export async function get<T>(path: string, as: 'json' | 'text' = 'json'): Promise<T> {
  const r = await fetch(path);
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return (as === 'json' ? r.json() : r.text()) as Promise<T>;
}

// 쓰기 — 서버가 JSON 본문·같은 출처만 받는다.
export async function post<T = unknown>(path: string, body: unknown): Promise<T> {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(await r.text());
  return await r.json() as T;
}

export const useHerdr = () => useQuery({ queryKey: ['herdr'], queryFn: () => get<HerdrView>('/api/herdr') });
// 이 화면을 어디서 보는지 — remote 면 다른 기기의 EDITH 를 SSH 터널로 보고 있다(host 는 그 기기 이름)
// stale 은 서버 코드가 뜬 뒤 바뀜(다시 켜기), web 은 화면 빌드 시각(바뀌면 새로 고침), restart 는 화면에서 다시 켤 수 있는지 — 30초마다 다시 본다
export type View = { remote: boolean; host: string; version?: string; shot?: boolean; stale?: boolean; web?: number; restart?: boolean; board?: string; editor?: string };   // board — 「배포」 탭에 띄울 화면(설정 deploy-board) · editor — 런 화면 「에디터로 열기」 주소 꼴(설정 run-editor)
export const useView = () => useQuery({ queryKey: ['view'], queryFn: () => get<View>('/api/view'), staleTime: Infinity, refetchInterval: 30_000 });

export function useLive() {
  const qc = useQueryClient();
  useEffect(() => {
    const es = new EventSource('/api/events');
    es.addEventListener('herdr', () => void qc.invalidateQueries({ queryKey: ['herdr'] }));
    return () => es.close();
  }, [qc]);
}
