// @ts-nocheck — 코웍 허브 A2UI 그리기를 그대로 옮긴 것(gada-agent c01daab web/api/index.html 의 a2Parse · A2C · a2Draw · Chart). 코웍이 바뀌면 이 덩어리를 다시 베낀다.
// 뺀 것: 시험지 부품(Question · PickRow · SubmitBar)과 누름을 에이전트에게 되돌리는 길(a2Act) — EDITH 는 보기만 한다. Segmented · Button 은 보이기만.
// 부품을 더하거나 빼면 web/public/a2ui-catalog.md 도 같이 고친다(src/a2uiCatalog.test.ts 가 막는다) — 빌드하면 web/dist 로 가고, 답 규칙 훅이 그 파일을 Claude 에게 붙인다.
// 글은 모두 esc 를 거쳐 HTML 글로 만든다(링크는 https · 같은 서버 경로만). 쓰는 곳: Answer.tsx 의 A2Card.
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const A2BAD=new Set(['__proto__','prototype','constructor']),a2Arr=x=>Array.isArray(x)?x:[],a2N=v=>typeof v==='number'?v.toLocaleString('ko-KR'):String(v??'');
const a2Keys=p=>String(p).split('/').filter(Boolean).map(k=>{k=k.replace(/~1/g,'/').replace(/~0/g,'~');if(A2BAD.has(k))throw new Error('쓸 수 없는 경로 '+k);return k});
const a2Get=(d,p)=>a2Keys(p).reduce((o,k)=>o==null?o:o[k],d);
function a2Set(s,p,v){const ks=a2Keys(p);if(!ks.length){s.data=v&&typeof v==='object'?v:{};return}let o=s.data;for(const k of ks.slice(0,-1))o=o[k]&&typeof o[k]==='object'?o[k]:(o[k]={});const l=ks[ks.length-1];if(v===null)delete o[l];else o[l]=v}
const a2V=(x,d)=>x&&typeof x==='object'&&!Array.isArray(x)&&'@path' in x?a2Get(d,x['@path']):typeof x==='string'?x.replace(/\$\{(\/[^}]*)\}/g,(_,p)=>a2N(a2Get(d,p))):x;
const a2T=(x,d)=>esc(a2N(a2V(x,d))).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function a2Parse(src){let ms;try{const j=JSON.parse(src);ms=Array.isArray(j)?j:[j]}catch{ms=src.split('\n').filter(l=>l.trim()).map(l=>JSON.parse(l))}
 const S=new Map();for(const x of ms){const k=['createSurface','updateComponents','updateDataModel','deleteSurface'].find(k=>x&&x[k]);if(!k)throw new Error('모르는 메시지');const b=x[k],id=b.surfaceId;if(id==null)throw new Error('surfaceId 없음');
  if(k==='deleteSurface'){S.delete(id);continue}
  const s=S.get(id)||(k==='createSurface'?{id,comps:new Map(),data:{}}:null);if(!s)throw new Error('createSurface 없이 '+k);S.set(id,s);
  if(k==='updateDataModel'){a2Set(s,b.path||'/',b.value);continue}
  if(b.dataModel)a2Set(s,'/',b.dataModel);for(const c of a2Arr(b.components)){if(!c||c.id==null||!c.component)throw new Error('부품에 id · component 없음');s.comps.set(String(c.id),c)}}   // 한 메시지에 둘 다면 dataModel 먼저(규격)
 if(!S.size)throw new Error('surface 없음');for(const s of S.values())if(!s.comps.has('root'))throw new Error('root 부품 없음');return [...S.values()]}
const a2Bar=(l,v,mx,t,i)=>`<div class="a2-bar"><span class="a2-bl">${esc(a2N(l))}</span><span class="a2-tr"><i class="${i?'ct':''}" style="width:${Math.max(0,Math.min(100,(+v||0)/mx*100))}%"></i></span><em>${esc(t)}</em></div>`;
const A2TONE={막힘:'blk',블로커:'blk',blk:'blk',보완:'urg',급함:'urg','판단 필요':'urg',urg:'urg',추천:'good',good:'good',who:'who'};let A2RN=0;   // 칩 색은 이 이름만(글 그대로 class 로 넣지 않음) · A2RN: 같은 카드가 두 번 그려져도 라디오 이름이 안 겹치게
const A2WHO={사람:'p',나:'me',마크:'mk',런:'run'},a2More=(l,xs,d)=>a2Arr(xs).length?`<details class="a2-more"><summary>${l}</summary><ul>${a2Arr(xs).map(x=>`<li>${a2T(x,d)}</li>`).join('')}</ul></details>`:'';
const A2C={
 Column:(c,d,k)=>`<div class="a2-col">${k}</div>`,
 Row:(c,d,k)=>`<div class="a2-row">${k}</div>`,
 Text:(c,d)=>`<p>${a2T(c.text,d)}</p>`,
 Callout:(c,d)=>c.tone==='주의'?`<div class="a2-co warn"><b class="a2-wh">${esc(c.title||'주의')}</b><p>${a2T(c.text,d)}</p></div>`
  :`<div class="a2-co ok"><b class="a2-h">${esc(c.title||'결론')}</b>${c.question?`<p class="a2-q">${a2T(c.question,d)}</p>`:''}<p class="a2-a">${a2T(c.text,d)}</p></div>`,
 Metric:(c,d)=>`<div class="a2-met"><span class="a2-ml">${a2T(c.label,d)}</span><span class="a2-mv">${a2T(c.value,d)}<i>${a2T(c.unit??'',d)}</i></span>${c.sub?`<span class="a2-ms">${a2T(c.sub,d)}</span>`:''}</div>`,
 Bars:(c,d)=>{const it=a2Arr(a2V(c.items,d)),mx=+c.max||Math.max(1,...it.map(x=>+x.value||0));return `<div class="a2-bars">${c.title?`<b class="a2-bt">${a2T(c.title,d)}</b>`:''}${it.map(x=>a2Bar(x.label,x.value,mx,x.display??a2N(x.value)+(c.unit??''),0)).join('')}</div>`},
 GroupedBar:(c,d)=>{const se=a2Arr(c.series),g=a2Arr(a2V(c.groups,d)),u=c.unit??'',mx=+c.max||Math.max(1,...g.flatMap(x=>a2Arr(x.values).map(v=>+v||0)));
  return `<div class="a2-bars"><div class="a2-leg">${se.map((s,i)=>`<span><i class="${i?'ct':''}"></i>${esc(s)}</span>`).join('')}</div>${g.map(x=>`<div class="a2-grp"><div class="a2-gh"><span>${esc(a2N(x.label))}</span>${x.diff?`<b>${esc(a2N(x.diff))}</b>`:''}</div>${a2Arr(x.values).map((v,i)=>a2Bar(se[i]??'',v,mx,a2N(v)+u,i)).join('')}</div>`).join('')}</div>`},
 Segmented:(c,d,k,id)=>{const v=String(a2V(c.value,d));return `<div class="a2-seg" role="group" aria-label="${esc(c.label||'고르기')}">${a2Arr(c.options).map(o=>`<button type="button" data-a2="${esc(id)}" data-v="${esc(o)}" aria-pressed="${String(o)===v}">${esc(o)}${esc(c.suffix??'')}</button>`).join('')}</div>`},
 Details:(c,d)=>`<details class="a2-det"><summary>${a2T(c.title||'자세히',d)}</summary><ul>${a2Arr(a2V(c.items,d)).map(x=>`<li>${a2T(x,d)}</li>`).join('')}</ul></details>`,
 Button:(c,d,k,id)=>`<button type="button" class="a2-btn" data-a2="${esc(id)}">${a2T(c.label,d)}</button>`,
 Verified:(c,d)=>`<span class="a2-ok">✓ ${a2T(c.text,d)}</span>`,
 Header:(c,d)=>{const ch=a2Arr(c.chips);return `<div class="a2-hd">${c.eyebrow?`<b class="a2-eb">${a2T(c.eyebrow,d)}</b>`:''}<p class="a2-tt">${a2T(c.title,d)}</p>${c.sub?`<p class="a2-hs">${a2T(c.sub,d)}</p>`:''}${ch.length?`<div class="a2-chips">${ch.map(x=>`<span class="a2-chip ${A2TONE[x?.tone]||''}">${a2T(x&&typeof x==='object'?x.text:x,d)}</span>`).join('')}</div>`:''}</div>`},
 Flow:(c,d)=>`<div class="a2-fl">${c.title?`<p class="a2-sec">${a2T(c.title,d)}</p>`:''}<ol class="a2-flow">${a2Arr(c.steps).map(s=>`<li><span class="a2-who ${A2WHO[s?.tone]||''}">${esc(a2N(s?.who))}</span><div class="a2-fs"><b>${a2T(s?.text,d)}</b>${s?.sub?`<small>${a2T(s.sub,d)}</small>`:''}${s?.side?`<span class="a2-side"><em>갈래</em>${a2T(s.side,d)}</span>`:''}${a2More('자세히',s?.more,d)}</div></li>`).join('')}</ol></div>`,   // 소개 카드(12-09 마크) — 누가(tone 사람 · 나 · 마크 · 런) 무엇을, 갈래(side), 자세히(more)
 Cycle:(c,d)=>{const st=a2Arr(c.stages).filter(s=>s&&typeof s==='object'),ph=[...new Set(st.map(s=>String(s.phase??'')))],ml=c.meLabel||'내가 함',nl=c.nameLabel||'내 이름으로 옴',cl=s=>s.role==='me'?'me':s.role==='name'?'nm':'',mine=st.filter(s=>s.role==='me'||s.role==='name');   // 사이클에서 맡는 단계 — role me(내가 함) · name(내 이름으로 옴), 맡은 단계는 눌러서 하는 일(does)
  return `<div class="a2-cyc">${c.title?`<p class="a2-sec">${a2T(c.title,d)}</p>`:''}<div class="a2-phs">${ph.map(p=>{const xs=st.filter(s=>String(s.phase??'')===p);return `<div class="a2-ph"><span class="a2-phl">${esc(p)}</span><div class="a2-stg">${xs.map((s,i)=>`<span class="a2-st ${cl(s)}"${s.who?` title="${esc(s.who)}"`:''}><i>${esc(a2N(s.no))}</i>${esc(a2N(s.name))}</span>${i<xs.length-1?'<span class="a2-arw">→</span>':''}`).join('')}</div></div>`}).join('')}</div>`
   +`${c.loop?`<p class="a2-loop">↻ ${a2T(c.loop,d)}</p>`:''}<div class="a2-cl"><span><i class="me"></i>${esc(ml)}</span><span><i class="nm"></i>${esc(nl)}</span><span><i></i>다른 쪽이 함</span></div>${mine.length?`<div class="a2-mine">${mine.map(s=>`<details><summary><i>${esc(a2N(s.no))}</i>${esc(a2N(s.name))}<small>${esc(s.role==='me'?ml:nl)}</small></summary><ul>${a2Arr(s.does).map(x=>`<li>${a2T(x,d)}</li>`).join('')}</ul></details>`).join('')}</div>`:''}</div>`},
 Ways:(c,d)=>`<div class="a2-wy">${c.title?`<p class="a2-sec">${a2T(c.title,d)}</p>`:''}<div class="a2-ways">${a2Arr(c.items).map(w=>`<div class="a2-way"><b>${esc(a2N(w?.title))}</b><div>${w?.say?`<q>${a2T(w.say,d)}</q>`:''}${w?.how?a2T(w.how,d):''}${w?.note?`<span class="a2-wn">${a2T(w.note,d)}</span>`:''}${a2More('받는 것',w?.gets,d)}</div></div>`).join('')}</div></div>`,   // 부르는 법 — 예시 문장(say) 또는 하는 법(how), 받는 것(gets)
 Links:(c,d)=>{const ls=a2Arr(c.items).filter(l=>/^(https:\/\/[^\s\\]+|\/(?![\/\\])[^\s\\]*)$/.test(String(l?.href??'')));return ls.length?`<div class="a2-links">${ls.map(l=>`<a href="${esc(l.href)}" target="_blank" rel="noopener">${esc(a2N(l.label||l.href))}</a>`).join('')}</div>`:''},   // https 또는 허브 안 경로(/…)만 — javascript: · //다른곳 은 버림
 Chart:(c,d,k,id)=>{const s=a2ChSpec(c,d);return `<div class="a2-ch" data-a2ch="${esc(id)}">${s.title?`<p class="a2-cht">${esc(s.title)}${s.sub?`<small>${esc(s.sub)}</small>`:''}</p>`:''}${s.type==='table'?`<div class="a2-chw">${a2ChTable(s)}</div>`:'<div class="a2-chb"></div>'}</div>`}   // 그림은 카드가 화면에 붙어 폭을 알 때(a2ChMount), 표는 바로
};
function a2Draw(s){const seen=new Set(),r=id=>{id=String(id);const c=s.comps.get(id);if(!c||seen.has(id))return '';seen.add(id);const f=A2C[c.component];if(!f)return `<p class="meta">(모르는 부품 ${esc(c.component)})</p>`;   // seen: 부품이 서로 가리켜도 한 번만
 return f(c,s.data,a2Arr(c.children).concat(c.child!=null?[c.child]:[]).map(r).join(''),id)};return r('root')}
const A2CH_T=new Set(['line','bar','stack','split','scatter','table']),A2CH_C=['var(--a2-s1)','var(--a2-s2)','var(--a2-s3)','var(--a2-s4)','var(--a2-s5)'];
const a2Num=v=>{v=+v;return Number.isFinite(v)?v:0},a2S=v=>String(v??''),a2Tw=s=>String(s).length*7+4;   // shortcut: 글자 폭 어림(7px) — 라벨이 넘치면 canvas measureText 로
const a2Fv=(v,u)=>(Math.round(v*10)/10).toLocaleString('ko-KR')+(u??''),a2FAx=(v,top)=>top>=10000?(v?(v/10000).toLocaleString('ko-KR')+'만':'0'):v.toLocaleString('ko-KR');
function a2Ticks(max,n=4){if(!(max>0))return [0,1];const raw=max/n,p=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(m=>m*p).find(x=>x>=raw-1e-9),out=[];for(let v=0;v<max+st-1e-9;v+=st)out.push(+v.toFixed(6));if(out[out.length-1]<max)out.push(+(out[out.length-1]+st).toFixed(6));return out}
function a2ChSpec(c,d){const s=a2Arr(a2V(c.series,d)).slice(0,5);   // 받은 값은 글 · 수로만(그림 속성에 그대로 들어가지 않게), 개수 제한
 return {type:A2CH_T.has(c.type)?c.type:'bar',title:a2S(a2V(c.title,d)),sub:a2S(a2V(c.sub,d)),unit:a2S(c.unit),x:a2Arr(a2V(c.x,d)).slice(0,400).map(a2S),sort:c.sort==='desc'?'desc':'',highlight:c.highlight==null?null:a2S(c.highlight),
  xTitle:a2S(c.xTitle),valueTitle:a2S(c.valueTitle||'값'),xLabel:a2S(c.xLabel),yLabel:a2S(c.yLabel),pointLabel:a2S(c.pointLabel||'점'),labelled:a2Arr(c.labelled).map(a2S),marks:a2Arr(c.marks).slice(0,10).map(m=>({x:a2S(m?.x),label:a2S(m?.label)})),
  series:s.map(x=>({name:a2S(x?.name),unit:x?.unit==null?null:a2S(x.unit),values:a2Arr(x?.values).slice(0,400).map(a2Num),points:a2Arr(x?.points).slice(0,500).map(p=>[a2Num(p?.[0]),a2Num(p?.[1]),a2S(p?.[2])])}))}}
const a2ChCol=(c,i)=>c.type!=='split'&&c.series.length===1?'var(--a2-acc)':c.type==='bar'&&c.series.length===2?['var(--a2-acc)','var(--a2-ctrl)'][i]:A2CH_C[i%5];
const a2Hbar=(x,y,len,h,r=4)=>{r=Math.min(r,len,h/2);return `M${x},${y}h${len-r}a${r},${r} 0 0 1 ${r},${r}v${h-2*r}a${r},${r} 0 0 1 ${-r},${r}h${-(len-r)}z`};   // 바닥은 네모, 값 끝만 둥글게
const a2Vtop=(x,y,w,h,r=4)=>{r=Math.min(r,h,w/2);return `M${x},${y+h}v${-(h-r)}a${r},${r} 0 0 1 ${r},${-r}h${w-2*r}a${r},${r} 0 0 1 ${r},${r}v${h-r}z`};
const a2Row=(c,si,v,name)=>({color:a2ChCol(c,si),value:a2Fv(v,c.unit),name});
const A2CHD={
 line(c,w){const h=210,m={l:44,r:58,t:16,b:26},iw=w-m.l-m.r,ih=h-m.t-m.b,n=Math.max(1,c.x.length),S=c.series,T=a2Ticks(Math.max(0,...S.flatMap(s=>s.values))),top=T[T.length-1],X=i=>m.l+(n<2?iw/2:i*iw/(n-1)),Y=v=>m.t+ih-Math.max(0,v)/top*ih,k=Math.ceil(n/Math.max(3,Math.floor(iw/58)));let g='';
  for(const t of T)g+=`<line class="${t?'gr':'bs'}" x1="${m.l}" x2="${m.l+iw}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l-8}" y="${Y(t)+4}" text-anchor="end">${a2FAx(t,top)}</text>`;
  const L=[];for(let i=0;i<n;i+=k)L.push(i);if(n>1&&X(n-1)-X(L[L.length-1])>=44)L.push(n-1);for(const i of L)g+=`<text x="${X(i)}" y="${h-8}" text-anchor="middle">${esc(c.x[i]??'')}</text>`;   // 폭에 맞춘 눈금 수
  for(const mk of c.marks){const i=c.x.indexOf(mk.x);if(i>=0)g+=`<line class="mk" x1="${X(i)}" x2="${X(i)}" y1="${m.t-4}" y2="${m.t+ih}"/><text class="v" x="${X(i)+4}" y="${m.t+6}">${esc(mk.label)}</text>`}
  S.forEach((s,si)=>{const v=s.values.slice(0,n);if(!v.length)return;const col=a2ChCol(c,si),pts=v.map((y,i)=>`${X(i)},${Y(y)}`).join(' L'),e=v.length-1;
   if(S.length===1)g+=`<path d="M${X(0)},${Y(0)} L${pts} L${X(e)},${Y(0)} Z" style="fill:${col};opacity:.1"/>`;
   g+=`<path d="M${pts}" style="fill:none;stroke:${col};stroke-width:2;stroke-linejoin:round;stroke-linecap:round"/><circle class="rg" cx="${X(e)}" cy="${Y(v[e])}" r="4" style="fill:${col}"/><text class="v" x="${X(e)+9}" y="${Y(v[e])+4}">${esc(a2Fv(v[e],c.unit))}</text>`});
  g+=`<line class="xh" x1="0" x2="0" y1="${m.t}" y2="${m.t+ih}"/><rect class="ht" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}" tabindex="0" aria-label="${esc(c.title)} — 좌우 방향키로 이동"/>`;
  return {h,g,n,X,tip:i=>({title:c.x[i]??'',rows:S.map((s,si)=>a2Row(c,si,s.values[i]??0,s.name))})}},
 bar(c,w){const S=c.series,rows=c.x.map((x,i)=>({x,v:S.map(s=>s.values[i]??0)}));if(c.sort==='desc')rows.sort((a,b)=>b.v[0]-a.v[0]);
  const lw=Math.min(120,Math.max(40,...rows.map(r=>a2Tw(r.x)))+10),iw=Math.max(40,w-lw-70),bh=S.length>1?12:16,inner=S.length*bh+(S.length-1)*2,rh=inner+12,h=rows.length*rh+4,top=Math.max(1e-9,...rows.flatMap(r=>r.v));let g='';
  rows.forEach((r,ri)=>{const y0=ri*rh+6;g+=`<g class="a2m" data-i="${ri}" tabindex="0" aria-label="${esc(r.x)}"><rect class="ht b" x="0" y="${y0-4}" width="${w}" height="${rh}"/><text x="0" y="${y0+inner/2+4}">${esc(r.x)}</text>`;
   r.v.forEach((v,si)=>{const y=y0+si*(bh+2),len=Math.max(1,Math.max(0,v)/top*iw);g+=`<path d="${a2Hbar(lw,y,len,bh)}" style="fill:${a2ChCol(c,si)}"/><text class="v" x="${lw+len+6}" y="${y+bh/2+4}">${esc(a2Fv(v,c.unit))}</text>`});g+='</g>'});
  g+=`<line class="bs" x1="${lw}" x2="${lw}" y1="2" y2="${h-2}"/>`;
  return {h,g,tip:i=>({title:rows[i].x,rows:S.map((s,si)=>a2Row(c,si,rows[i].v[si],s.name))})}},
 stack(c,w){const S=c.series,n=Math.max(1,c.x.length),h=220,m={l:40,r:8,t:8,b:26},iw=w-m.l-m.r,ih=h-m.t-m.b,tot=c.x.map((_,i)=>S.reduce((a,s)=>a+Math.max(0,s.values[i]??0),0)),T=c.unit==='%'?[0,25,50,75,100]:a2Ticks(Math.max(0,...tot)),top=T[T.length-1],band=iw/n,cw=Math.min(24,band*.6),Y=v=>Math.max(0,v)/top*ih;let g='';
  for(const t of T)g+=`<line class="${t?'gr':'bs'}" x1="${m.l}" x2="${m.l+iw}" y1="${m.t+ih-Y(t)}" y2="${m.t+ih-Y(t)}"/><text x="${m.l-8}" y="${m.t+ih-Y(t)+4}" text-anchor="end">${c.unit==='%'?t+'%':a2FAx(t,top)}</text>`;
  c.x.forEach((x,i)=>{const cx=m.l+band*i+band/2,x0=cx-cw/2;let acc=0;g+=`<g class="a2m" data-i="${i}" tabindex="0" aria-label="${esc(x)}"><rect class="ht b" x="${m.l+band*i}" y="${m.t}" width="${band}" height="${ih}"/>`;
   S.forEach((s,si)=>{const v=Math.max(0,s.values[i]??0),hh=Y(v),gap=si?2:0,yT=m.t+ih-Y(acc)-hh;if(hh-gap>0)g+=si===S.length-1?`<path d="${a2Vtop(x0,yT,cw,hh-gap)}" style="fill:${a2ChCol(c,si)}"/>`:`<rect x="${x0}" y="${yT}" width="${cw}" height="${hh-gap}" style="fill:${a2ChCol(c,si)}"/>`;acc+=v});   // 조각 사이 2px 틈
   if(!(i%Math.ceil(n/Math.max(2,Math.floor(iw/52)))))g+=`<text x="${cx}" y="${h-8}" text-anchor="middle">${esc(x)}</text>`;g+='</g>'});
  return {h,g,tip:i=>({title:c.x[i]??'',rows:S.map((s,si)=>a2Row(c,si,s.values[i]??0,s.name)).reverse()})}},
 split(c,w){const P=c.series.map(s=>({name:s.name,v:Math.max(0,s.values[0]??0)})),tot=P.reduce((a,p)=>a+p.v,0)||1,h=28,avail=w-(P.length-1)*2;let x=0,g='';
  P.forEach((p,i)=>{const bw=p.v/tot*avail;p.share=Math.round(p.v/tot*100)+'%';p.fit=bw>=a2Tw(p.share)+8;
   g+=`<g class="a2m" data-i="${i}" tabindex="0" aria-label="${esc(p.name)} ${esc(p.share)}"><rect class="ht b" x="${x}" y="0" width="${bw+2}" height="${h}"/><rect x="${x}" y="0" width="${bw}" height="${h}" rx="4" style="fill:${a2ChCol(c,i)}"/>${p.fit?`<text class="in" x="${x+8}" y="${h/2+4}" style="fill:${i===3?'#0b0b0b':'#fff'}">${p.share}</text>`:''}</g>`;x+=bw+2});   // 노랑(4번) 위 글자만 검정
  return {h,g,legend:P.map((p,i)=>({color:a2ChCol(c,i),name:p.fit?p.name:`${p.name} ${p.share}`})),tip:i=>({title:P[i].name,rows:[{color:a2ChCol(c,i),value:`${a2Fv(P[i].v,c.unit)} · ${P[i].share}`,name:'전체 '+a2Fv(tot,c.unit)}]})}},
 scatter(c,w){const S=c.series,h=252,m={l:46,r:16,t:28,b:40},iw=w-m.l-m.r,ih=h-m.t-m.b,P=S.flatMap((s,si)=>s.points.map(p=>({si,x:p[0],y:p[1],label:p[2]})));if(!P.length)return {h,g:'',tip:()=>({title:'',rows:[]})};
  const lo=Math.floor(Math.min(...P.map(p=>p.x))),TX=a2Ticks(Math.max(...P.map(p=>p.x))-lo,4).map(t=>t+lo),TY=a2Ticks(Math.max(0,...P.map(p=>p.y))),x0=TX[0],x1=TX[TX.length-1]||x0+1,yt=TY[TY.length-1],X=v=>m.l+(v-x0)/((x1-x0)||1)*iw,Y=v=>m.t+ih-Math.max(0,v)/yt*ih;let g='';
  for(const t of TY)g+=`<line class="${t?'gr':'bs'}" x1="${m.l}" x2="${m.l+iw}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${m.l-8}" y="${Y(t)+4}" text-anchor="end">${a2FAx(t,yt)}</text>`;
  for(const t of TX)g+=`<text x="${X(t)}" y="${m.t+ih+16}" text-anchor="middle">${t.toLocaleString('ko-KR')}</text>`;
  g+=`<text x="${m.l+iw}" y="${h-4}" text-anchor="end">${esc(c.xLabel)} →</text><text x="${m.l-40}" y="${m.t-16}">↑ ${esc(c.yLabel)}</text>`;
  P.forEach((p,i)=>{g+=`<g class="a2m" data-i="${i}" tabindex="0" aria-label="${esc(p.label)}"><circle class="ht b" cx="${X(p.x)}" cy="${Y(p.y)}" r="12"/><circle class="rg" cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5" style="fill:${a2ChCol(c,p.si)}"/></g>`});
  for(const p of P)if(p.label&&c.labelled.includes(p.label))g+=`<text class="v" x="${X(p.x)+8}" y="${Y(p.y)-6}">${esc(p.label)}</text>`;
  return {h,g,tip:i=>({title:P[i].label||S[P[i].si].name,rows:[{color:a2ChCol(c,P[i].si),value:P[i].y.toLocaleString('ko-KR'),name:c.yLabel},{color:'transparent',value:P[i].x.toLocaleString('ko-KR'),name:c.xLabel}]})}}
};
function a2ChSvg(c,w){const r=A2CHD[c.type](c,w),legend=r.legend||(c.series.length>1?c.series.map((s,i)=>({color:a2ChCol(c,i),name:s.name})):null);
 return {...r,legend,svg:`<svg width="${w}" height="${r.h}" viewBox="0 0 ${w} ${r.h}" role="img" aria-label="${esc(c.title)}">${r.g}</svg>`}}
function a2ChTable(c){const th=a=>`<thead><tr>${a.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead>`;   // 그래프마다 「표로 보기」 · type table
 if(c.type==='scatter')return `<table>${th([c.pointLabel,c.xLabel,c.yLabel])}<tbody>${c.series.flatMap(s=>s.points).map(p=>`<tr><td>${esc(p[2])}</td><td>${p[0].toLocaleString('ko-KR')}</td><td>${p[1].toLocaleString('ko-KR')}</td></tr>`).join('')}</tbody></table>`;
 if(c.type==='split'){const tot=c.series.reduce((a,s)=>a+(s.values[0]??0),0)||1;return `<table>${th([c.xTitle,c.valueTitle,'비율'])}<tbody>${c.series.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(a2Fv(s.values[0]??0,c.unit))}</td><td>${Math.round((s.values[0]??0)/tot*1000)/10}%</td></tr>`).join('')}</tbody></table>`}
 const hc=c.highlight==null?-1:c.series.findIndex(s=>s.name===c.highlight),hr=hc<0?-1:c.series[hc].values.indexOf(Math.max(...c.series[hc].values));
 const cell=(s,v)=>{const dg=s.values.some(x=>!Number.isInteger(x))?1:0;return (v??0).toLocaleString('ko-KR',{minimumFractionDigits:dg,maximumFractionDigits:dg})+(s.unit??c.unit)};   // 한 열은 소수 자리를 맞춤(3.0%)
 return `<table>${th([c.xTitle,...c.series.map(s=>s.name)])}<tbody>${c.x.map((x,i)=>`<tr${i===hr?' class="hi"':''}><td>${esc(x)}</td>${c.series.map(s=>`<td>${esc(cell(s,s.values[i]))}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
function a2TipShow(ev,t){let el=document.getElementById('a2tip');if(!el){el=document.createElement('div');el.id='a2tip';document.body.appendChild(el)}el.replaceChildren();const hd=document.createElement('div');hd.className='tt';hd.textContent=t.title;el.appendChild(hd);
 for(const r of t.rows){const d=document.createElement('div');d.className='tr';const i=document.createElement('i');i.style.background=r.color;const b=document.createElement('b');b.textContent=r.value;const s=document.createElement('span');s.textContent=r.name;d.append(i,b,s);el.appendChild(d)}
 el.hidden=false;const bx=el.getBoundingClientRect();let x=ev.clientX+14,y=ev.clientY+14;if(x+bx.width>innerWidth-8)x=ev.clientX-bx.width-14;if(y+bx.height>innerHeight-8)y=ev.clientY-bx.height-14;el.style.left=x+'px';el.style.top=y+'px'}
const a2TipHide=()=>{const el=document.getElementById('a2tip');if(el)el.hidden=true};if(typeof addEventListener==='function')addEventListener('scroll',a2TipHide,{passive:true,capture:true});   // node 시험에는 없다
function a2ChMount(host,c,d){const box=host.querySelector('.a2-chb');if(!box||!c)return;const s=a2ChSpec(c,d),pt=el=>{const r=el.getBoundingClientRect();return {clientX:r.left+r.width/2,clientY:r.top}};
 const draw=()=>{const w=Math.floor(box.clientWidth);if(w<40||box._w===w)return;box._w=w;const g=a2ChSvg(s,Math.max(260,w)),leg=g.legend?`<div class="a2-chl">${g.legend.map(l=>`<span><i class="${s.type==='line'?'ln':''}" style="background:${l.color}"></i>${esc(l.name)}</span>`).join('')}</div>`:'';
  box.innerHTML=(s.type==='split'?'':leg)+`<div class="a2-chs">${g.svg}</div>`+(s.type==='split'?leg:'')+`<details class="a2-chv"><summary>표로 보기</summary><div class="a2-chw">${a2ChTable(s)}</div></details>`;
  if(g.X){const ht=box.querySelector('.ht'),xh=box.querySelector('.xh');let cur=g.n-1;const at=(i,ev)=>{cur=Math.max(0,Math.min(g.n-1,i));xh.setAttribute('x1',g.X(cur));xh.setAttribute('x2',g.X(cur));xh.style.opacity=1;a2TipShow(ev,g.tip(cur))};   // 선: 가까운 날짜로 세로선 + 그날 모든 계열
   ht.addEventListener('pointermove',ev=>{const r=ht.getBoundingClientRect();at(Math.round((ev.clientX-r.left)/r.width*(g.n-1)),ev)});
   ht.addEventListener('keydown',ev=>{if(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight')return;ev.preventDefault();at(cur+(ev.key==='ArrowRight'?1:-1),pt(ht))});
   ht.addEventListener('focus',()=>at(cur,pt(ht)));for(const e of ['pointerleave','blur'])ht.addEventListener(e,()=>{xh.style.opacity=0;a2TipHide()})}
  else box.querySelectorAll('.a2m').forEach(m=>{const show=ev=>a2TipShow(ev,g.tip(+m.dataset.i));m.addEventListener('pointermove',show);m.addEventListener('focus',()=>show(pt(m)));m.addEventListener('pointerleave',a2TipHide);m.addEventListener('blur',a2TipHide)})};
 if(window.ResizeObserver)new ResizeObserver(draw).observe(box);requestAnimationFrame(draw)}   // 누를 때 포커스를 안 옮김 — 스레드 입력칸이 접혀 카드가 밀리면 눌림이 빗나감
// EDITH 쪽 — 카드 하나(surface)의 그래프를 화면에 붙인 뒤 그린다
export const mountCharts = (el, s) => el.querySelectorAll('[data-a2ch]').forEach(x => a2ChMount(x, s.comps.get(x.dataset.a2ch), s.data));
export { a2Parse as parse, a2Draw as draw };
