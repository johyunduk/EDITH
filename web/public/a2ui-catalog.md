## A2UI 카드 — EDITH 카탈로그
(답 규칙 훅이 붙인다 — 설치된 EDITH 앱과 브라우저 EDITH 가 둘 다 그리는 부품만 남긴다. 여기 없는 부품은 쓰지 않는다.)
<!-- 정본 둘: ultron `crates/app/a2ui-catalog.md`(EDITH 앱) · EDITH `web/public/a2ui-catalog.md`(브라우저 EDITH). 이 파일은 브라우저 EDITH 것 — 부품을 더하거나 빼면 web/src/a2ui.ts 의 A2C 와 같이 고친다(시험이 막는다). 두 파일의 같은 부품 줄은 글자까지 같게 둔다 — 다르면 훅이 그 줄을 뺀다. -->

기본 부품
- Column{children} · Row{children} · Text{text}
- Callout{tone:"결론"|"주의", title, question?, text} — 결론은 question = 이해한 문장, text = 답
- Metric{label, value, unit?, sub?} — 숫자 타일
- Bars{title?, items:[{label, value, display?}], unit?, max?} — 가로 막대
- GroupedBar{series:[이름…], groups:[{label, diff?, values:[]}], unit?, max?}
- Details{title, items:[줄…]} — 접힌 목록
- Verified{text} — 검증 한 줄
- Links{items:[{label, href}]} — href 는 https 만

그래프
- Chart{type, title, sub?, unit?, x:[…], series:[{name, values:[…], unit?}], marks?, sort?, highlight?} — 같은 숫자의 「표로 보기」가 저절로 붙는다. 계열은 다섯까지(넘으면 잘린다), 값은 숫자만.
  - type: line(날짜별 변화, marks:[{x, label}] 로 그날 표시) · bar(항목끼리, sort:"desc" 면 큰 순서) · stack(구성이 시간에 따라, unit "%" 면 0~100% 축) · split(한 전체의 구성 — series 마다 values 한 칸, 조각 5개까지) · scatter(두 숫자의 관계 — series:[{name, points:[[x,y,"이름"],…]}] + xLabel · yLabel · labelled:["이름"], 계열 셋까지) · table(x = 줄 이름, series = 열, 열마다 unit 가능, highlight:"<열 이름>" 이면 그 열 가장 큰 줄 강조)
  - xTitle · valueTitle 은 「표로 보기」 머리(table 은 xTitle = 첫 열 머리)

소개 부품
- Header{eyebrow?, title, sub?, chips?:[{text, tone?:"막힘"|"보완"|"추천"}]}
- Flow{title?, steps:[{who, tone:"사람"|"나"|"런", text, sub?, side?, more?:[]}]} — side 는 갈래 한 줄, more 는 「자세히」로 접힘
- Cycle{title?, meLabel?, nameLabel?, loop?, stages:[{no, name, phase:"기획"|"구현"|"결과 분석", role?:"me"|"name", who?, does?:[]}]}
- Ways{title?, items:[{title, say 또는 how, note?, gets?:[]}]} — say 는 실제로 칠 문장
