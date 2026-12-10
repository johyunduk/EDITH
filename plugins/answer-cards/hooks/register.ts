// 답 끝 카드(A2UI) — 카드 규칙(rules.md)과 EDITH 카탈로그를 시스템 프롬프트 끝(세션 쪽)에 붙인다.
// 카탈로그는 이 기기에 설치된 EDITH 화면에서 읽는다: EDITH 앱(~/Applications/EDITH.app 안 — ultron install.sh 가 넣는다)과
// 브라우저 EDITH(edith 마켓으로 걸린 EDITH 폴더의 web/dist — npm run build 가 넣는다).
// 둘 다 있으면 두 파일에 다 있는 줄만 — 한쪽만 그리는 부품을 쓰면 다른 쪽 화면에 「모르는 부품」 이 뜬다(그래서 두 파일의 같은 부품 줄은 글자까지 같게 둔다).
// 카탈로그가 하나도 없으면(카드를 그릴 화면이 없으면) 아무것도 붙이지 않는다. 못 읽으면 붙이지 않고 그대로(깨지면 열린다).
// 대장간 부품(EDITH 앱 「대장간」 에서 승인한 것 — ~/.local/share/edith/forge-catalog.md, 앱이 쓴다)은 그 뒤에 붙인다.
// shortcut: 대장간 부품은 EDITH 앱만 그린다(브라우저 EDITH 는 아직 「모르는 부품」) — 브라우저 EDITH 가 그리게 되면 거기서도 같은 파일을 읽는다.

export const SECTION_ID = 'answer-cards:rules'

// 두 카탈로그에 다 있는 줄(빈 줄은 둔다), 하나뿐이면 그것
export function shared(app: string | null, web: string | null): string {
  if (app === null || web === null) return (app ?? web ?? '').trim()
  const have = new Set(web.split(/\r?\n/))
  return app.split(/\r?\n/).filter(l => l === '' || have.has(l)).join('\n').trim()
}

// 앞서 붙인 같은 칸은 빼고 끝에 하나 — 같은 렌더를 두 번 지나도 한 번만
export function withCards(sections: readonly any[], text: string): any[] {
  const rest = sections.filter(s => s.id !== SECTION_ID)
  return text ? [...rest, { id: SECTION_ID, text, scope: 'session' }] : rest
}

// 켜짐(기본)·꺼짐 — 옵션 enabled(EDITH 설정 화면 「Claude」 칸 · /config). 호출 때마다 /config 에서 읽어 떠 있는 세션에도 바로 듣는다.
const KEY = 'answer-cards.enabled'
let loaded: boolean | undefined
async function enabled($: any) {
  const row = (await $.config.list().catch(() => [])).find((r: any) => r.key === KEY)
  return (row ? row.value : loaded) !== false
}

async function catalogs($: any): Promise<[string | null, string | null, string | null]> {
  const read = (path: string) => $.fs.read(path).then(String).catch(() => null)
  const home = ((await $.env.get('HOME')) ?? (await $.env.get('USERPROFILE')) ?? '').replace(/[\\/]$/, '')
  const app = await read(`${home}/Applications/EDITH.app/Contents/Resources/a2ui-catalog.md`)
  const markets = await read(`${home}/.claude/plugins/known_marketplaces.json`)
  let at: string | undefined
  try { at = markets ? JSON.parse(markets).edith?.installLocation : undefined } catch { at = undefined }
  return [app, at ? await read(`${at}/web/dist/a2ui-catalog.md`) : null, await read(`${home}/.local/share/edith/forge-catalog.md`)]
}

export function register(on: any, options: { enabled?: boolean } = {}) {
  loaded = options.enabled
  on('prompt.compose', async ($: any, e: any, next: any) => {
    const r = await next(e)
    // `--bare` 의 한 줄 프롬프트에는 끼우지 않는다
    if ((e.traits ?? []).includes('bare') || !(await enabled($))) return r
    const [app, web, forge] = await catalogs($)
    const base = shared(app, web)
    const catalog = base && forge?.trim() ? `${base}\n\n${forge.trim()}` : base
    const rules = catalog ? String(await $.fs.read(`${$.plugin.root}/rules.md`).catch(() => '')).trim() : ''
    return { sections: withCards(r.sections, rules ? `${rules}\n\n${catalog}` : '') }
  })
}
