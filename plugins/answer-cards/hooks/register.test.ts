import { expect, test } from 'claude-code/testing'
import { SECTION_ID, shared, withCards } from './register.ts'

const APP = '## A2UI 카드 — EDITH 카탈로그\n<!-- 앱 것 -->\n\n- Text{text}\n- Chart{type}\n- Verified{text}\n'
const WEB = '## A2UI 카드 — EDITH 카탈로그\n<!-- 브라우저 것 -->\n\n- Text{text}\n- Chart{type}\n'
const BOTH = '## A2UI 카드 — EDITH 카탈로그\n\n- Text{text}\n- Chart{type}'
const COMPOSE = { model: 'claude-opus-5-5', promptModel: 'claude-opus-5-5', surfaces: ['terminal'], tools: [], outputStyle: null, traits: [] as string[] }

// 이 기기를 흉내 낸다 — 홈 /u, 끝이 맞는 경로의 파일만 있다(Windows 의 \ 도 / 로)
function machine(on: any, files: Record<string, string>) {
  on('env.get', (_$: any, e: any) => ({ value: e.name === 'HOME' ? '/u' : undefined }))
  on('fs.read', (_$: any, e: any) => {
    const path = e.path.split(String.fromCharCode(92)).join('/')
    const hit = Object.keys(files).find(k => path.endsWith(k))
    if (hit === undefined) throw new Error('없음')
    return { value: files[hit] }
  })
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: '엔진 칸', scope: 'shared' }] }))
}
const INSTALLED = {
  '/u/Applications/EDITH.app/Contents/Resources/a2ui-catalog.md': APP,
  '/u/.claude/plugins/known_marketplaces.json': JSON.stringify({ edith: { installLocation: '/w/EDITH' } }),
  '/w/EDITH/web/dist/a2ui-catalog.md': WEB,
  'answer-cards/rules.md': '카드 규칙\n',
}

test('두 카탈로그에 다 있는 줄만 — 한쪽에만 있는 부품 · 주석은 빠지고, 하나뿐이면 그것', async () => {
  expect(shared(APP, WEB)).toBe(BOTH)
  expect(shared(APP.split('\n').join('\r\n'), WEB)).toBe(BOTH)
  expect(shared(APP, null)).toBe(APP.trim())
  expect(shared(null, WEB)).toBe(WEB.trim())
  expect(shared(null, null)).toBe('')
})

test('카드 칸은 끝에 하나 — 같은 칸이 있으면 바꾸고, 글이 비면 안 붙인다', async () => {
  const base = [{ id: 'intro', text: 'a', scope: 'shared' }]
  expect(withCards([...base, { id: SECTION_ID, text: '옛', scope: 'session' }], '새')).toEqual([...base, { id: SECTION_ID, text: '새', scope: 'session' }])
  expect(withCards(base, '')).toEqual(base)
})

test('EDITH 앱 · 브라우저 EDITH 가 다 깔려 있으면 규칙 + 둘 다 그리는 부품만', async ($: any, on: any) => {
  machine(on, INSTALLED)
  const r = await $.prompt.compose(COMPOSE)
  expect(r.sections.map((s: any) => s.id)).toEqual(['intro', SECTION_ID])
  expect(r.sections[1]).toEqual({ id: SECTION_ID, text: `카드 규칙\n\n${BOTH}`, scope: 'session' })
})

test('EDITH 앱만 있으면 앱 카탈로그 그대로', async ($: any, on: any) => {
  const { '/w/EDITH/web/dist/a2ui-catalog.md': _web, ...appOnly } = INSTALLED
  machine(on, appOnly)
  const r = await $.prompt.compose(COMPOSE)
  expect(r.sections[1].text).toBe(`카드 규칙\n\n${APP.trim()}`)
})

test('카드를 그릴 EDITH 화면이 없으면 아무것도 안 붙인다', async ($: any, on: any) => {
  machine(on, { 'answer-cards/rules.md': '카드 규칙' })
  const r = await $.prompt.compose(COMPOSE)
  expect(r.sections.map((s: any) => s.id)).toEqual(['intro'])
})

test('--bare 한 줄 프롬프트에는 안 붙인다', async ($: any, on: any) => {
  machine(on, INSTALLED)
  const r = await $.prompt.compose({ ...COMPOSE, traits: ['bare'] })
  expect(r.sections.map((s: any) => s.id)).toEqual(['intro'])
})

test('끄면 안 붙인다', { options: { enabled: false } }, async ($: any, on: any) => {
  machine(on, INSTALLED)
  const r = await $.prompt.compose(COMPOSE)
  expect(r.sections.map((s: any) => s.id)).toEqual(['intro'])
})

test('대장간에서 승인한 부품 줄은 카탈로그 뒤에', async ($: any, on: any) => {
  const FORGE = '대장간 부품(이 기기에서 승인한 것)\n- heidi.funnel{steps} — 깔때기\n'
  machine(on, { ...INSTALLED, '/u/.local/share/edith/forge-catalog.md': FORGE })
  const r = await $.prompt.compose(COMPOSE)
  expect(r.sections[1].text).toBe(`카드 규칙\n\n${BOTH}\n\n${FORGE.trim()}`)
})

test('대장간 카탈로그만 있고 EDITH 화면이 없으면 아무것도 안 붙인다', async ($: any, on: any) => {
  machine(on, { 'answer-cards/rules.md': '카드 규칙', '/u/.local/share/edith/forge-catalog.md': '- heidi.funnel{steps}' })
  const r = await $.prompt.compose(COMPOSE)
  expect(r.sections.map((s: any) => s.id)).toEqual(['intro'])
})
