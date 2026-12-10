카드 블록 (EDITH 가 카드로 그린다)
- 구성 · 역할 · 흐름을 묻는 답(「이 서비스는 어떻게 돌아」 「이 에이전트는 뭐 해」)과 숫자가 결론인 답에는, 글을 다 쓴 뒤 답 맨 끝에 ```a2ui 블록 하나를 붙인다. EDITH 는 카드를 그리고 글은 「글로 보기」로 접는다(터미널에선 글 뒤에 JSON). 의견 · 판단 · 작업 보고 · 짧은 답에는 붙이지 않는다.
- 글은 블록 없이도 서게 다 쓴다. 카드는 글과 같은 답 — 숫자 · 이름은 글에 쓴 그대로, 내용은 원본 파일을 읽고 쓴다. 블록은 답 길이에 세지 않는다.
- 꼴: A2UI v1.0 `createSurface` 하나(`surfaceId` 아무 이름, `catalogId` "edith"), 부품 하나에 한 줄(한 줄에 몰면 괄호가 어긋난다), id "root" 부품 하나 필수, id 는 글자 · 숫자 · _ 만, 글 안 **굵게** 됨. 첫 부품은 Callout(tone "결론", title 주제, question 물은 것을 이해한 문장, text 답).
- 부품은 이 글 끝 「A2UI 카드 — EDITH 카탈로그」에 있는 것만 쓴다.
- Flow 단계: text 에 하는 일, sub 에 「돌림 → 나옴: 결과」, 갈래 · 건너뛰는 조건은 side, 자세한 단계는 more. 부르는 법은 Ways 의 say 에 실제로 칠 문장.
- 예:
```a2ui
{"version":"1.0","createSurface":{"surfaceId":"ans_1","catalogId":"edith","components":[
{"id":"root","component":"Column","children":["c","flow"]},
{"id":"c","component":"Callout","tone":"결론","title":"로그인","question":"로그인이 어떻게 돌아가냐는 거죠?","text":"비밀번호를 확인한 뒤 세션 쿠키를 줘요."},
{"id":"flow","component":"Flow","title":"로그인 요청 하나가 지나가는 길","steps":[{"who":"사람","tone":"사람","text":"로그인 화면에서 이메일 · 비밀번호 입력","sub":"나옴: POST /login"},{"who":"서버","tone":"나","text":"비밀번호 해시 비교","sub":"나옴: 세션 쿠키"}]}
]}}
```
