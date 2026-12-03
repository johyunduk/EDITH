// 답을 결론부터 — rules.md 를 시스템 프롬프트 끝(세션 쪽)에 붙인다.
// 예전엔 SessionStart 명령 훅이 `node -e`(args 칸)로 rules.md 를 찍어 끼워 넣었는데, 명령 훅의 args 는 받지 않는 칸이라
// 맨 `node` 가 훅 입력 JSON 을 코드로 읽다 SyntaxError 로 끝났다 — 규칙이 한 번도 안 들어갔다(Windows 12-03 확인).
// 다른 EDITH 플러그인처럼 모듈 훅으로 바꾼다. 시스템 프롬프트에 붙으니 압축 뒤에 다시 끼울 필요도 없다.

export const SECTION_ID = 'answer-order:rules'

// 붙이지 않는 렌더 — `--bare` 의 한 줄 프롬프트에는 끼우지 않는다
export function wants(traits: readonly string[]): boolean {
  return !traits.includes('bare')
}

// 앞서 붙인 같은 칸은 빼고 끝에 하나 — 같은 렌더를 두 번 지나도 한 번만
export function withRules(sections: readonly any[], rules: string): any[] {
  const rest = sections.filter(s => s.id !== SECTION_ID)
  return rules ? [...rest, { id: SECTION_ID, text: rules, scope: 'session' }] : rest
}

export function register(on: any) {
  on('prompt.compose', async ($: any, e: any, next: any) => {
    const r = await next(e)
    if (!wants(e.traits ?? [])) return r
    // 렌더마다 읽는다 — rules.md 를 고치면 새 대화(또는 압축)부터 바로 듣는다. 못 읽으면 붙이지 않고 그대로(깨지면 열린다)
    const rules = String(await $.fs.read(`${$.plugin.root}/rules.md`).catch(() => '')).trim()
    return { sections: withRules(r.sections, rules) }
  })
}
