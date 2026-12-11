/* 블로그 형태 다양화 샘플 뷰어 (내부 검토용) */
const ORDER = ['bon','paks','ubody','buldang','hdc','runkm'];
const NAMES = {bon:'본신경외과의원',paks:'팍스신통의원',ubody:'삼성유바디외과',buldang:'불당치과교정과',hdc:'더건강한치과',runkm:'달리기한의원'};
const COLORS = {bon:'#1f3a5f',paks:'#1e5b4f',ubody:'#6b2f5b',buldang:'#127a8a',hdc:'#d9772b',runkm:'#8a3b2a'};
const SLOTS = ['07:00','11:30','17:30'];
const FCOL = {'정보해설':'#5b6b7a','진료실문답':'#2f7dd1','하루타임라인':'#8e44ad','자가체크리스트':'#16a085','오해와사실':'#d35400','비교표':'#c0392b','단계별따라하기':'#27ae60','시기이슈':'#b7950b'};
const QSTYLES = ['line','bubble','underline','corner','postit','default'];
const ST = {data:{}, matrix:null, day:1};
const esc = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');

/* ---------- 너그러운 정규화 ---------- */
function normSlot(s){ if(s==null) return ''; s=String(s).trim(); const m=s.match(/(\d{1,2})\s*[:시.]\s*(\d{2})?/); if(!m) return s; return String(m[1]).padStart(2,'0')+':'+(m[2]||'00'); }
function normPhoto(p, blog){ if(!p) return ''; if(typeof p==='object') p=p.src||p.path||p.url||''; p=String(p).replace(/\\/g,'/'); if(/^https?:/.test(p)) return p; p=p.replace(/^(\.\.\/|\.\/)+/,''); const i=p.indexOf('photos/'); if(i>=0) return p.slice(i); if(!p.includes('/')) return 'photos/'+blog+'/'+p; return p; }
function arr(x){ return Array.isArray(x)?x:(x==null?[]:[x]); }
function txt(b){ return b.text ?? b.content ?? b.body ?? b.value ?? ''; }
function normBlock(b, blog){
  if(typeof b==='string') return {t:'p',text:b};
  if(Array.isArray(b)) { const [t,...r]=b; return normBlock(Object.assign({t}, typeof r[0]==='object'&&!Array.isArray(r[0])?r[0]:{text:r[0]}), blog); }
  b=Object.assign({}, b); b.t = (b.t||b.type||b.kind||'p').toString().toLowerCase();
  const alias={heading:'h',h2:'h',h3:'h',subtitle:'h',paragraph:'p',text:'p',image:'photo',img:'photo',quotation:'quote',checklist:'check',faq:'qa',myths:'myth',step:'steps',links:'related',sum:'summary',start:'author'};
  if(alias[b.t]) b.t=alias[b.t];
  if(b.photo) b.photo=normPhoto(b.photo,blog);
  if(b.src||b.path||b.url&&b.t==='photo') b.src=normPhoto(b.src||b.path||b.url,blog);
  if(b.t==='photo' && !b.src && b.photo) b.src=b.photo;
  if(b.items==null && b.lines && b.t!=='author') b.items=b.lines;
  if(b.t==='steps') b.items=arr(b.items).map(s=>typeof s==='string'?{title:s,text:''}:Object.assign({},s,{photo:normPhoto(s.photo||s.src,blog)}));
  if(b.t==='quote'){ b.style=(b.style||'default').toLowerCase(); if(!QSTYLES.includes(b.style)) b.style='default'; }
  return b;
}
function normPost(p, blog){
  p=Object.assign({}, p);
  p.day = parseInt(p.day ?? p.일차, 10);
  p.slot = normSlot(p.slot ?? p.time ?? p.시각);
  p.format = (p.format||p.형식||'').replace(/\s/g,'');
  p.exposure = !!(p.exposure ?? p.노출);
  p.blocks = arr(p.blocks || p.body || p.content).map(b=>normBlock(b,blog));
  p.title = p.title || (p.blocks.find(b=>b.t==='cover')||{}).title || '(제목 없음)';
  return p;
}
function normData(d, key){
  d=Object.assign({}, d); d.blog=key; d.name=d.name||NAMES[key]||key; d.card=d.card||{};
  d.posts=arr(d.posts).map(p=>normPost(p,key)).filter(p=>p.day>=1);
  return d;
}

/* ---------- 글 렌더 ---------- */
function theme(blog){ return ORDER.includes(blog)?'th-'+blog:'th-x'; }
function renderBlock(b, blog, ctx){
  const B = (cls,inner)=>`<div class="b ${cls||''}">${inner}</div>`;
  switch(b.t){
    case 'cover': return `<div class="cov">${b.photo?`<img src="${esc(b.photo)}" loading="lazy">`:''}<div class="cbox"><div class="ct">${md(b.title)}</div>${b.sub?`<div class="cs">${md(b.sub)}</div>`:''}</div></div><div style="height:18px"></div>`;
    case 'author': { const lines=arr(b.lines||b.items); return B('author', `${b.photo?`<img src="${esc(normPhoto(b.photo,blog))}" loading="lazy" style="border-radius:6px">`:''}<div class="al">${lines.map((l,i)=>i===0?`<div class="hi">${md(l).replace(esc(b.name||'@@'),'<b>'+esc(b.name||'')+'</b>')}</div>`:`<div>- ${md(l)}</div>`).join('')}</div>`); }
    case 'summary': return B('sum', renderSummary(b, blog));
    case 'h': { ctx.h=(ctx.h||0)+1; if(blog==='paks') return `<div class="b h"><span class="no">${esc(b.label||String(ctx.h).padStart(2,'0'))}</span><span>${md(b.text)}</span></div>`;
      if(blog==='buldang'){ const L=['TIP','STEP','CHECK']; return `<div class="b h"><span class="lb">${esc(b.label||L[(ctx.h-1)%3])}</span>${md(b.text)}</div>`; }
      return `<div class="b h">${md(b.text)}</div>`; }
    case 'p': return `<p class="b">${md(txt(b))}</p>`;
    case 'quote': return B('q-'+b.style, `<span class="qt">${md(txt(b))}</span>${b.source?`<div class="qsrc">${md(b.source)}</div>`:''}`);
    case 'corner': return B('corner', renderCorner(b, blog));
    case 'list': { const tag=b.ordered?'ol':'ul'; return B('', `<${tag}>${arr(b.items).map(i=>`<li>${md(i)}</li>`).join('')}</${tag}>`); }
    case 'check': return B('', `<ul class="chkl">${arr(b.items).map(i=>`<li>${md(i)}</li>`).join('')}</ul>`);
    case 'table': return B('', table(b.head, b.rows));
    case 'qa': return B('qa', `<div class="q">Q. ${md(b.q)}</div><div class="a">A. ${md(b.a)}</div>${b.who?`<div class="who">${md(b.who)}</div>`:''}`);
    case 'timeline': return B('tl', arr(b.items).map(i=>`<div class="ti"><div class="tm">${esc(i.time)}</div><div class="tc"><b>${md(i.title)}</b>${md(i.text)}</div></div>`).join(''));
    case 'myth': return B('myth', arr(b.items).map(i=>`<div class="mi"><div class="m">${md(i.myth)}</div><div class="f">${md(i.fact)}</div></div>`).join(''));
    case 'steps': return B('steps', arr(b.items).map((s,i)=>`<div class="si"><div class="sn">${i+1}</div><div><b>${md(s.title)}</b><div>${md(s.text)}</div>${s.photo?`<img src="${esc(s.photo)}" loading="lazy">`:''}</div></div>`).join(''));
    case 'photo': return `<div class="b wide">${b.src?`<img src="${esc(b.src)}" loading="lazy">`:''}${b.caption?`<div class="cap">${md(b.caption)}</div>`:''}</div>`;
    case 'video': return B('', `<div class="video">&#9654; ${md(b.title||'영상')}</div>`);
    case 'cta': return B('cta', `${md(txt(b))}${b.link?`<span class="lk"><b>네이버 예약</b>${esc(b.link)}</span>`:''}`);
    case 'map': return B('map', `<div class="mi"></div><div class="mn">${esc(b.name||'')}</div>`);
    case 'related': return B('related', `<b>함께 보면 좋은 글</b>${arr(b.items).map(i=>`<a>${md(typeof i==='string'?i:(i.title||i.text))}</a>`).join('')}`);
    default: return txt(b)?`<p class="b">${md(txt(b))}</p>`:'';
  }
}
function table(head, rows){ head=arr(head); rows=arr(rows); return `<table>${head.length?`<tr>${head.map(h=>`<th>${md(h)}</th>`).join('')}</tr>`:''}${rows.map(r=>`<tr>${arr(r).map(c=>`<td>${md(c)}</td>`).join('')}</tr>`).join('')}</table>`; }
function renderSummary(b, blog){
  const items=arr(b.items), lab=b.label;
  if(blog==='bon') return `<b class="lab">${esc(lab||'30초 요약')}</b>${items.map(i=>`<p>${md(i)}</p>`).join('')}`;
  if(blog==='paks') return `<span class="lab">${esc(lab||'한 줄 결론')}</span><div class="one">${md(items[0]||'')}</div>${items.slice(1).map(i=>`<div class="why">${md(i)}</div>`).join('')}`;
  if(blog==='ubody') return `<span class="lab">${esc(lab||'오늘의 핵심 3')}</span><ul>${items.map(i=>`<li>${md(i)}</li>`).join('')}</ul>`;
  if(blog==='buldang') return `<span class="lab">${esc(lab||'이 글에서 얻어 갈 것')}</span><ol>${items.map(i=>`<li>${md(i)}</li>`).join('')}</ol>`;
  if(blog==='hdc'){ let head=b.head, rows=b.rows; if(!rows){ rows=items.map(i=>String(i).split(/\s:\s|:\s/)); head=head||['항목','정리']; } return `<span class="lab">${esc(lab||'정리 표')}</span>${table(head,rows)}`; }
  if(blog==='runkm') return `<span class="lab">${esc(lab||'기억할 3줄')}</span>${items.map(i=>`<p>${md(i)}</p>`).join('')}`;
  return `<b>${esc(lab||'요약')}</b>${items.map(i=>`<p>${md(i)}</p>`).join('')}`;
}
function renderCorner(b, blog){
  const lab=b.label||'', t=txt(b);
  if(blog==='ubody'){ const ls=String(t).split(/\n+/).filter(Boolean); return `<span class="cl">${esc(lab)}</span>${ls.map((l,i)=>`<div style="text-align:${i%2?'right':'left'};margin:4px 0"><span class="bub" style="${i%2?'background:#6b2f5b;color:#fff;border-radius:16px 16px 4px 16px':''}">${md(l)}</span></div>`).join('')}`; }
  if(blog==='hdc') return table([lab],[[t]]);
  return `<span class="cl">${esc(lab)}</span>${md(t)}`;
}
function renderPost(d, p){
  const ctx={};
  return `<div class="post ${theme(d.blog)}"><div class="ptitle">${md(p.title)}</div><div class="pinfo">${esc(d.name)} · ${esc(p.date||'')} ${esc(p.slot)}${p.author?' · '+esc(p.author):''}</div>${p.blocks.map(b=>renderBlock(b,d.blog,ctx)).join('')}</div>`;
}

/* ---------- 화면 ---------- */
const fb = f => `<span class="fbadge" style="background:${FCOL[f]||'#777'}">${esc(f||'?')}</span>`;
function blogsPresent(){ return ORDER.filter(k=>ST.data[k]).concat(Object.keys(ST.data).filter(k=>!ORDER.includes(k))); }
function getPost(blog, day, slot){ const d=ST.data[blog]; if(!d) return null; return d.posts.find(p=>p.day===day&&p.slot===slot)||null; }
function plannedFormat(blog, day, slot){ const m=ST.matrix&&ST.matrix[blog]; return m&&m[day-1]?m[day-1][SLOTS.indexOf(slot)]:''; }
function thumb(blog, day, slot, scale){
  const W=700*scale, H=1400*scale; const p=getPost(blog,day,slot);
  if(!p) return `<div class="cell" style="width:${W}px"><div class="cellmeta">${fb(plannedFormat(blog,day,slot))}<div class="tt" style="color:#aaa">아직 데이터 없음</div></div><div class="thumbwrap empty" style="height:${H}px">준비 중</div></div>`;
  const d=ST.data[blog];
  return `<div class="cell" style="width:${W}px" onclick="openPost('${blog}',${day},'${slot}')"><div class="cellmeta">${fb(p.format)}${p.exposure?'<span class="xbadge">노출 글</span>':''}<div class="tt">${esc(p.title)}</div></div><div class="thumbwrap" style="height:${H}px"><div class="post-scale" style="transform:scale(${scale});transform-origin:0 0;width:700px">${renderPost(d,p)}</div></div></div>`;
}
function viewDay(){
  const day=ST.day, blogs=ORDER; const scale=0.34;
  let h=`<div class="days">${[...Array(10)].map((_,i)=>`<button class="${i+1===day?'on':''}" onclick="setDay(${i+1})">${i+1}일차${ST.dates[i]?' <small>'+ST.dates[i].slice(5)+'</small>':''}</button>`).join('')}</div>`;
  h+=`<p class="hint">6곳 × 3편의 글 첫 화면(위에서 약 1.5 화면)을 실제 모양 그대로 줄여 놓았습니다. 누르면 전체 글이 열립니다.</p>`;
  h+=`<div class="grid" id="daygrid" style="grid-template-columns:28px repeat(${blogs.length}, ${700*scale}px)"><div></div>${blogs.map(b=>`<div class="colhead"><span class="dot" style="background:${COLORS[b]}"></span>${esc(NAMES[b])}</div>`).join('')}`;
  for(const s of SLOTS){ h+=`<div class="slotlab">${s}</div>`+blogs.map(b=>thumb(b,day,s,scale)).join(''); }
  return h+'</div>';
}
function viewMatrix(){
  let h=`<div class="legend">${Object.keys(FCOL).map(fb).join('')}</div><p class="hint">칸 색 = 형식. 실제 데이터가 들어온 글은 데이터의 형식, 없으면 배치표의 형식을 흐리게 보여 줍니다.</p><div style="overflow-x:auto"><table class="matrix"><tr><th rowspan="2">일차</th>${ORDER.map(b=>`<th colspan="3" style="color:${COLORS[b]}">${esc(NAMES[b])}</th>`).join('')}</tr><tr>${ORDER.map(()=>SLOTS.map(s=>`<th>${s}</th>`).join('')).join('')}</tr>`;
  for(let d=1;d<=10;d++){ h+=`<tr><th>${d}일차</th>`+ORDER.map(b=>SLOTS.map(s=>{ const p=getPost(b,d,s); const f=p?p.format:plannedFormat(b,d,s); return `<td style="${p?'':'opacity:.45'}">${fb(f)}${p&&p.exposure?'<br><small>노출</small>':''}</td>`; }).join('')).join('')+'</tr>'; }
  return h+'</table></div>';
}
function viewBlog(key){
  key=key||blogsPresent()[0]||'bon'; const d=ST.data[key];
  let h=`<div class="btabs">${ORDER.map(b=>`<a href="#blog=${b}" class="${b===key?'on':''}"><span class="dot" style="background:${COLORS[b]}"></span>${esc(NAMES[b])} <small>${ST.data[b]?ST.data[b].posts.length+'편':'없음'}</small></a>`).join('')}</div>`;
  if(!d) return h+'<div class="cardbox">아직 이 업체 데이터가 들어오지 않았습니다.</div>';
  const c=d.card||{}; const rows=[['말하는 사람',c.speaker],['말투',c.tone],['고유 코너',c.corner],['요약 방식',c.summary],['인용구 모양',c.quote],['소제목 모양',c.heading],['대표 색',c.color?`<span class="dot" style="background:${esc(c.color)}"></span> ${esc(c.color)}`:''],['마무리',c.ending],['기존 규칙과 다른 점',arr(c.conflicts).map(esc).join('<br>')]];
  h+=`<div class="cardbox"><b style="font-size:18px;color:${COLORS[key]||'#222'}">${esc(d.name)}</b> <small>${esc(d.blogId||'')}</small><dl>${rows.map(([a,b])=>`<dt>${a}</dt><dd>${a==='대표 색'||a==='기존 규칙과 다른 점'?(b||'-'):esc(b||'-')}</dd>`).join('')}</dl></div>`;
  const posts=[...d.posts].sort((a,b)=>a.day-b.day||a.slot.localeCompare(b.slot));
  h+=`<div class="list30">${posts.map(p=>`<div><div style="font-size:12px;color:#666;margin-bottom:3px">${p.day}일차 ${p.slot}</div>${thumb(key,p.day,p.slot,0.285)}</div>`).join('')}</div>`;
  return h;
}

/* ---------- 겹침 점검 ---------- */
function endWord(t){ t=String(t).replace(/[?？!.,"'\u201c\u201d\u2018\u2019)\]]+$/,'').trim(); const w=t.split(/\s+/); return w[w.length-1]||''; }
function shapeOf(t){ t=String(t); const q=/[?？]/.test(t)?'질문':'평서'; const c=t.includes(',')?'쉼표':'단문'; const n=/\d/.test(t)?'숫자':''; return [q,c,n].filter(Boolean).join('·')+'·'+endWord(t); }
function firstSentence(p){ const b=p.blocks.find(b=>b.t==='p'); if(!b) return ''; return String(txt(b)).split(/(?<=[.?!])\s/)[0].replace(/\s+/g,' ').trim(); }
function computeChecks(){
  const R={};
  const blogs=blogsPresent(); const all=[]; blogs.forEach(b=>ST.data[b].posts.forEach(p=>all.push(Object.assign({blog:b},p))));
  // 1 같은 날 같은 시각 형식 겹침 + 같은 업체 하루 3편 겹침
  const sameSlot=[], sameDayBlog=[];
  for(let d=1;d<=10;d++){ for(const s of SLOTS){ const fs={}; all.filter(p=>p.day===d&&p.slot===s).forEach(p=>{ (fs[p.format]=fs[p.format]||[]).push(p.blog); }); Object.entries(fs).forEach(([f,bs])=>{ if(bs.length>1) sameSlot.push(`${d}일차 ${s} ${f}: ${bs.map(b=>NAMES[b]||b).join(', ')}`); }); }
    blogs.forEach(b=>{ const ps=all.filter(p=>p.blog===b&&p.day===d); const f=ps.map(p=>p.format); const dup=f.filter((x,i)=>f.indexOf(x)!==i); if(dup.length) sameDayBlog.push(`${NAMES[b]||b} ${d}일차: ${dup.join(', ')} 겹침`); }); }
  R.sameSlot=sameSlot; R.sameDayBlog=sameDayBlog;
  // 2 같은 업체 연속 겹침(전날 같은 시각, 바로 앞 글)
  const consec=[], adj=[];
  blogs.forEach(b=>{ const ps=[...ST.data[b].posts].sort((a,c)=>a.day-c.day||a.slot.localeCompare(c.slot));
    ps.forEach((p,i)=>{ if(i>0&&ps[i-1].format===p.format) adj.push(`${NAMES[b]||b} ${ps[i-1].day}일차 ${ps[i-1].slot} → ${p.day}일차 ${p.slot}: ${p.format} 연달아`);
      const y=ps.find(q=>q.day===p.day-1&&q.slot===p.slot); if(y&&y.format===p.format) consec.push(`${NAMES[b]||b} ${y.day}→${p.day}일차 ${p.slot}: 전날 같은 시각과 같은 ${p.format}`); }); });
  R.consec=consec; R.adj=adj;
  // 3 제목 끝말 반복(같은 업체 10일 안 3번 이상) + 업체끼리 같은 날 같은 꼴
  const endRep=[], shapeSame=[];
  blogs.forEach(b=>{ const cnt={}; ST.data[b].posts.forEach(p=>{ const e=endWord(p.title); (cnt[e]=cnt[e]||[]).push(p.day+'일차 '+p.slot); }); Object.entries(cnt).forEach(([e,l])=>{ if(l.length>=3) endRep.push(`${NAMES[b]||b} 끝말 "${e}" ${l.length}번 (${l.join(', ')})`); }); });
  for(let d=1;d<=10;d++){ const m={}; all.filter(p=>p.day===d).forEach(p=>{ const s=shapeOf(p.title); (m[s]=m[s]||[]).push(p); }); Object.entries(m).forEach(([s,ps])=>{ const bs=[...new Set(ps.map(p=>p.blog))]; if(bs.length>1) shapeSame.push(`${d}일차 꼴 "${s}": ${ps.map(p=>(NAMES[p.blog]||p.blog)+' '+p.slot).join(', ')}`); }); }
  R.endRep=endRep; R.shapeSame=shapeSame;
  // 4 업체끼리 같은 첫 문장
  const fsMap={}; all.forEach(p=>{ const f=firstSentence(p); if(!f) return; const k=f.slice(0,18); (fsMap[k]=fsMap[k]||[]).push(p); });
  R.firstSame=Object.entries(fsMap).filter(([k,ps])=>new Set(ps.map(p=>p.blog)).size>1).map(([k,ps])=>`"${k}…": ${ps.map(p=>(NAMES[p.blog]||p.blog)+' '+p.day+'일차 '+p.slot).join(', ')}`);
  // 5 배치표와 다른 형식
  R.mismatch=all.filter(p=>{ const f=plannedFormat(p.blog,p.day,p.slot); return f&&f!==p.format; }).map(p=>`${NAMES[p.blog]||p.blog} ${p.day}일차 ${p.slot}: 데이터 ${p.format}, 배치표 ${plannedFormat(p.blog,p.day,p.slot)}`);
  R.total=all.length; R.byBlog=blogs.map(b=>`${NAMES[b]||b} ${ST.data[b].posts.length}편`);
  return R;
}
function viewCheck(){
  const R=computeChecks(); window.CHECK=R;
  const box=(lab,list,sub,warn)=>`<div class="chk"><div class="lab">${lab}</div><div class="num ${list.length?(warn?'warn':'bad'):'ok'}">${list.length}</div><div class="sub">${sub}</div></div>`;
  let h=`<p class="hint">들어온 데이터 ${R.total}편(${R.byBlog.join(', ')})으로 자동 계산합니다. 0이면 겹침 없음.</p><div class="checks">`;
  h+=box('같은 날 같은 시각 형식 겹침',R.sameSlot,'6곳이 같은 시각에 같은 형식을 쓴 경우');
  h+=box('같은 업체 하루 3편 형식 겹침',R.sameDayBlog,'한 업체 하루 3편 안 같은 형식');
  h+=box('같은 업체 전날 같은 시각 겹침',R.consec,'전날 같은 시각과 같은 형식');
  h+=box('같은 업체 바로 앞 글과 같은 형식(참고)',R.adj,'전날 17:30 글과 다음 날 07:00 글이 같은 형식. 배치표에서 생긴 것',true);
  h+=box('제목 끝말 반복(3번 이상)',R.endRep,'같은 업체 10일 안 같은 끝 낱말 3번 이상');
  h+=box('업체끼리 같은 날 같은 제목 꼴',R.shapeSame,'질문/평서, 쉼표, 숫자, 끝 낱말이 모두 같은 경우',true);
  h+=box('업체끼리 같은 첫 문장',R.firstSame,'본문 첫 문장 앞 18자가 같은 경우');
  h+=box('배치표와 다른 형식',R.mismatch,'format_matrix.json 과 다른 칸',true);
  h+='</div>';
  [['같은 날 같은 시각 형식 겹침',R.sameSlot],['같은 업체 하루 3편 형식 겹침',R.sameDayBlog],['같은 업체 전날 같은 시각 겹침',R.consec],['같은 업체 바로 앞 글과 같은 형식(참고)',R.adj],['제목 끝말 반복',R.endRep],['업체끼리 같은 날 같은 제목 꼴',R.shapeSame],['업체끼리 같은 첫 문장',R.firstSame],['배치표와 다른 형식',R.mismatch]].forEach(([l,list])=>{ if(list.length) h+=`<details class="det"><summary>${l} ${list.length}건 보기</summary><ul>${list.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details>`; });
  return h;
}

/* ---------- 라우팅 ---------- */
function openPost(blog, day, slot){ const d=ST.data[blog], p=getPost(blog,day,slot); if(!p) return; const m=document.getElementById('modal'); m.querySelector('.body').innerHTML=`<div class="pmeta">${fb(p.format)} ${p.exposure?'<span class="xbadge">노출 글</span>':''} ${esc(d.name)} · ${p.day}일차 ${esc(p.date||'')} ${p.slot} · 예상 분량 ${p.chars||'-'}자(공백 제외)</div>${renderPost(d,p)}`; m.classList.add('on'); m.scrollTop=0; }
function closePost(){ document.getElementById('modal').classList.remove('on'); }
function setDay(d){ location.hash='#day='+d; }
function route(){
  const h=location.hash.slice(1); const [k,v]=h.split('=');
  document.querySelectorAll('nav.tabs a').forEach(a=>a.classList.toggle('on', a.dataset.k===(k||'day')));
  const main=document.getElementById('main');
  if(k==='matrix') main.innerHTML=viewMatrix();
  else if(k==='blog') main.innerHTML=viewBlog(v);
  else if(k==='check') main.innerHTML=viewCheck();
  else { ST.day=Math.min(10,Math.max(1,parseInt(v||ST.day,10)||1)); main.innerHTML=viewDay(); }
}
async function init(){
  const bust='?t='+Date.now();
  const man=await fetch('data/manifest.json'+bust).then(r=>r.json()).catch(()=>({blogs:ORDER}));
  ST.matrix=await fetch('data/format_matrix.json'+bust).then(r=>r.json()).catch(()=>null);
  await Promise.all((man.blogs||ORDER).map(async k=>{ try{ const r=await fetch('data/'+k+'.json'+bust); if(!r.ok) return; ST.data[k]=normData(await r.json(),k); }catch(e){ console.warn(k,e); } }));
  ST.dates=[...Array(10)].map((_,i)=>{ for(const k in ST.data){ const p=ST.data[k].posts.find(p=>p.day===i+1&&p.date); if(p) return p.date; } return ''; });
  window.addEventListener('hashchange',route); route();
  document.getElementById('stamp').textContent=(man.updated||'')+' 기준';
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closePost(); });
init();
