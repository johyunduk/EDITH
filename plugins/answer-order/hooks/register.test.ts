import { expect, test } from 'claude-code/testing'
import { SECTION_ID, wants, withRules } from './register.ts'

test('규칙 칸은 끝에 하나 — 같은 칸이 있으면 바꾸고, 규칙이 비면 안 붙인다', async () => {
  const base = [{ id: 'intro', text: 'a', scope: 'shared' }]
  expect(withRules(base, '규칙')).toEqual([...base, { id: SECTION_ID, text: '규칙', scope: 'session' }])
  expect(withRules([...base, { id: SECTION_ID, text: '옛', scope: 'session' }], '새')).toEqual([...base, { id: SECTION_ID, text: '새', scope: 'session' }])
  expect(withRules(base, '')).toEqual(base)
})

test('--bare 한 줄 프롬프트에는 안 붙인다', async () => {
  expect(wants([])).toBe(true)
  expect(wants(['skills', 'lean'])).toBe(true)
  expect(wants(['bare'])).toBe(false)
})

test('시스템 프롬프트 끝에 rules.md 가 붙는다 — 플러그인 폴더의 rules.md 를 읽는다', async ($: any, on: any) => {
  const asked: string[] = []
  // 테스트 아래엔 파일을 읽어 줄 엔진이 없다 — 읽기는 여기서 답한다(경로만 확인)
  on('fs.read', (_$: any, e: any) => { asked.push(e.path); return { value: 'ANSWER-ORDER MODE ACTIVE — 시험' } })
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: '엔진 칸', scope: 'shared' }] }))
  const r = await $.prompt.compose({ model: 'claude-opus-5-5', promptModel: 'claude-opus-5-5', surfaces: ['terminal'], tools: [], outputStyle: null, traits: [] })
  expect(r.sections.map((s: any) => s.id)).toEqual(['intro', SECTION_ID])
  expect(r.sections[1]).toEqual({ id: SECTION_ID, text: 'ANSWER-ORDER MODE ACTIVE — 시험', scope: 'session' })
  expect(asked.length).toBe(1)
  expect(asked[0].split(String.fromCharCode(92)).join('/').endsWith('answer-order/rules.md')).toBe(true)   // Windows 의 \ 도 / 로
})

test('rules.md 를 못 읽으면 엔진 칸 그대로', async ($: any, on: any) => {
  on('fs.read', () => { throw new Error('없음') })
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: '엔진 칸', scope: 'shared' }] }))
  const r = await $.prompt.compose({ model: 'claude-opus-5-5', promptModel: 'claude-opus-5-5', surfaces: ['terminal'], tools: [], outputStyle: null, traits: [] })
  expect(r.sections.map((s: any) => s.id)).toEqual(['intro'])
})
