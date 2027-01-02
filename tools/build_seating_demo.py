#!/usr/bin/env python3
"""สร้างหน้าเดโม /seating-demo/ จากแอปผังที่นั่งจริง (seating/index.html)

- ไม่มีรายชื่อแขกจริง ไม่ต่อเซิร์ฟเวอร์ · ข้อมูลเก็บในเบราว์เซอร์ของคนที่ลองเท่านั้น (คีย์ sdemo-*)
- ตั้งชื่องาน โต๊ะ VIP / โต๊ะกลม / โต๊ะยาว และเปิด-ปิดฟีเจอร์ได้เอง · ผังจัดเรียงอัตโนมัติ
- RSVP: พิมพ์ในตารางเอง (ไม่มีปุ่มดึงจาก Google Sheet)

รัน:  python3 tools/build_seating_demo.py
"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from seating_demo_sample import sample_state, ZONES

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'seating', 'index.html')
OUT = os.path.join(ROOT, 'seating-demo', 'index.html')
s = open(SRC, encoding='utf8').read()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'anchor count {n} != {count}: {old[:90]!r}')
    s = s.replace(old, new)


def rep_re(pat, new, count=1):
    global s
    s2, n = re.subn(pat, new, s, flags=re.S)
    if n != count:
        sys.exit(f'regex count {n} != {count}: {pat[:90]!r}')
    s = s2


# ---------- 1. ไม่ต่อเซิร์ฟเวอร์ · คีย์เก็บข้อมูลแยกจากหน้าจริง ----------
rep('<script>window.WN_REMOTE="/api/seating"</script>\n', '')
rep_re(r"let fileDoc=null;if\(/\^https\?:\$/\.test\(location\.protocol\)&&!window\.WN_REMOTE\)",
       "let fileDoc=null;if(false)")
s = s.replace("'wn-", "'sdemo-")
rep('<title>ผังที่นั่ง · Wanida &amp; Nattakorn</title>', '<title>ผังที่นั่งงานแต่ง · เดโม</title>')
rep_re(r'<meta name="description" content="[^"]*">',
       '<meta name="description" content="ลองจัดโต๊ะ ลงทะเบียนแขก และจัดที่นั่งงานแต่ง · ข้อมูลเก็บในเครื่องของคุณเท่านั้น">')
rep_re(r"const RSVP_URL='[^']*';", "const RSVP_URL='';")

s = s.replace("url(fonts/", "url(/seating/fonts/").replace('href="icon.svg"', 'href="/seating/icon.svg"')

# ---------- 2. ข้อมูลตัวอย่าง ----------
a = s.index('const DATA={'); b = s.index('\n', a)
s = s[:a] + 'const DATA=' + json.dumps({'state': sample_state(), 'zones': ZONES, 'order': list(ZONES.keys())}, ensure_ascii=False) + ';' + s[b:]

# ---------- 3. โต๊ะจากการตั้งค่า (แทนผังตายตัวของงานจริง) ----------
# ลบบรรทัดเดิมที่ย้ายไปอยู่ข้างบนแล้ว
rep_re(r"/\* สลับฝั่ง: โต๊ะตำแหน่งตรงข้ามบนผัง \*/\nconst MIRROR=.*?\n", '')
rep_re(r"for\(const t of ALL_TABLES\)Object\.defineProperty\(t,'capacity'.*?\n", '')
rep_re(r"const capTotal=\(\)=>TABLES\.reduce\(\(a,t\)=>a\+t\.capacity,0\);\nconst tlabel=g=>g\.removed\?'ตัดออก'.*?\nconst crossed=.*?\n", '')
a = s.index('const ALL_TABLES=(()=>{'); b = s.index('const seatedAt=')
tables_js = r"""/* ---------- ตั้งค่างาน (เดโม) ---------- */
const CFG_KEY='sdemo-cfg';
const FEAT=[['checkin','ลงทะเบียนวันงาน (แท็บ 🎉 วันงาน)'],['favors','ของชำร่วย'],['lucky','เลขนำโชค + พิมพ์คูปอง'],['bands','สายรัดข้อมือ โสด / มีคู่ / คุยๆ'],['longseat','จัดที่นั่งรายตัวบนโต๊ะยาว'],['rsvp','คอลัมน์ RSVP (มา / ไม่มา) ในตาราง'],['cardroom','คอลัมน์ Card และห้องพัก']];
const CFG_DEFAULT={couple:'บีม & ฟ้า',date:'14 ก.พ. 2027',venue:'งานตัวอย่าง',vip:{n:4,cap:10},round:{groom:8,bride:8,cap:10},long:{groom:1,bride:1,cap:40},features:{checkin:true,favors:true,lucky:true,bands:true,longseat:true,rsvp:true,cardroom:false}};
function normCfg(c){c=c&&typeof c==='object'?c:{};const d=CFG_DEFAULT,n=(v,lo,hi,fb)=>clamp(v,lo,hi,fb),str=(v,fb)=>typeof v==='string'&&v.trim()?v.trim().slice(0,60):fb;
 const f={};for(const [k] of FEAT)f[k]=c.features&&typeof c.features[k]==='boolean'?c.features[k]:d.features[k];
 return{couple:str(c.couple,d.couple),date:typeof c.date==='string'?c.date.trim().slice(0,40):d.date,venue:typeof c.venue==='string'?c.venue.trim().slice(0,60):d.venue,
  vip:{n:n(c.vip&&c.vip.n,0,12,d.vip.n),cap:n(c.vip&&c.vip.cap,2,20,d.vip.cap)},round:{groom:n(c.round&&c.round.groom,0,40,d.round.groom),bride:n(c.round&&c.round.bride,0,40,d.round.bride),cap:n(c.round&&c.round.cap,2,20,d.round.cap)},
  long:{groom:n(c.long&&c.long.groom,0,3,d.long.groom),bride:n(c.long&&c.long.bride,0,3,d.long.bride),cap:n(c.long&&c.long.cap,4,120,d.long.cap)},features:f}}
let CFG=null;try{const c=JSON.parse(localStorage.getItem(CFG_KEY)||'null');if(c)CFG=normCfg(c)}catch{}
const C=()=>CFG||CFG_DEFAULT,F=k=>!!C().features[k];
let ALL_TABLES=[],TBL=new Map(),TABLES=[],ACTIVE=new Set(),MIRROR={},TORD=new Map();
function buildTables(){const c=C(),T=[],CX=MW/2;
 const mk=(id,kind,side,x,y,w,h,cap)=>{const t={id,kind,side,x,y,w,h,extra:false,baseCap:cap,label:kind==='vip'?`VIP ${id.slice(1)}`:kind==='long'?`โต๊ะยาว ${id}`:`โต๊ะ ${id}`,short:kind==='long'?`L${id}`:id};
  Object.defineProperty(t,'capacity',{get(){let v=0;try{v=S.st&&S.st.caps&&S.st.caps[t.id]}catch{}return v||t.baseCap}});T.push(t);return t};
 const TW=136,TH=118,G=8;let y=40;
 /* VIP: แถวบนกลาง ซ้ายเจ้าบ่าว ขวาเจ้าสาว */
 const vg=Math.ceil(c.vip.n/2),vb=c.vip.n-vg,vrows=Math.ceil(Math.max(vg,vb)/4);let vi=1;
 for(let i=0;i<vg;i++){const r=Math.floor(i/4),k=i%4;mk('V'+(vi++),'vip','groom',CX-10-(k+1)*(TW+G)+G,y+r*(TH+G),TW,TH,c.vip.cap)}
 for(let i=0;i<vb;i++){const r=Math.floor(i/4),k=i%4;mk('V'+(vi++),'vip','bride',CX+10+k*(TW+G),y+r*(TH+G),TW,TH,c.vip.cap)}
 y+=vrows*(TH+G)+(vrows?14:0);
 /* โต๊ะยาว: กลางผัง ยาวตามจำนวนที่นั่ง */
 const LW=160,LH=Math.max(230,Math.ceil(c.long.cap/2)*19+50);const L=[];let li=0;
 for(let k=0;k<c.long.groom;k++)L.push(mk(String.fromCharCode(65+li++),'long','groom',CX-10-(k+1)*(LW+14)+14,y,LW,LH,c.long.cap));
 for(let k=0;k<c.long.bride;k++)L.push(mk(String.fromCharCode(65+li++),'long','bride',CX+10+k*(LW+14),y,LW,LH,c.long.cap));
 /* โต๊ะกลม: ถัดออกไปซ้าย/ขวาของโต๊ะยาว · เต็มแถวแล้วลงแถวใหม่ */
 const gEdge=c.long.groom?CX-10-c.long.groom*(LW+14)+14-12:CX-10,bEdge=c.long.bride?CX+10+c.long.bride*(LW+14)-14+12:CX+10;
 /* ช่องวางโต๊ะกลมต่อฝั่ง: ข้างโต๊ะยาวก่อน (ถ้ามีที่) แล้วต่อใต้โต๊ะยาวเต็มครึ่งผัง */
 const half=Math.floor((CX-10-6+G)/(TW+G)),yBelow=y+(L.length?LH+22:0);
 const slots=(side,n)=>{const out=[];const edge=side==='groom'?gEdge:bEdge;const room=side==='groom'?edge-6:MW-6-edge;const cols=Math.floor((room+G)/(TW+G));
  const besideRows=L.length&&cols>0?Math.max(1,Math.floor((LH+G)/(TH+G))):0;
  for(let r=0;r<besideRows&&out.length<n;r++)for(let k=0;k<cols&&out.length<n;k++)out.push(side==='groom'?[edge-(k+1)*(TW+G)+G,y+r*(TH+G)]:[edge+k*(TW+G),y+r*(TH+G)]);
  const y0=besideRows||!L.length?(L.length?yBelow:y):yBelow;
  for(let i=0;out.length<n;i++){const r=Math.floor(i/half),k=i%half;out.push(side==='groom'?[CX-10-(k+1)*(TW+G)+G,y0+r*(TH+G)]:[CX+10+k*(TW+G),y0+r*(TH+G)])}
  return out};
 let ri=1,maxY=y+(L.length?LH:0);
 for(const [x,yy] of slots('groom',c.round.groom)){const t=mk(String(ri++),'round','groom',x,yy,TW,TH,c.round.cap);maxY=Math.max(maxY,t.y+TH)}
 for(const [x,yy] of slots('bride',c.round.bride)){const t=mk(String(ri++),'round','bride',x,yy,TW,TH,c.round.cap);maxY=Math.max(maxY,t.y+TH)}
 ALL_TABLES=T;TORD=new Map(T.map((t,i)=>[t.id,(t.kind==='vip'?0:t.kind==='long'?100:200)+i]));ALL_TABLES.sort((a,b)=>TORD.get(a.id)-TORD.get(b.id));
 TBL=new Map(ALL_TABLES.map(t=>[t.id,t]));TABLES=ALL_TABLES.slice();ACTIVE=new Set(TABLES.map(t=>t.id));MH=Math.max(560,maxY+40);
 MIRROR={};for(const kind of ['vip','long','round']){const g=T.filter(t=>t.kind===kind&&t.side==='groom'),b=T.filter(t=>t.kind===kind&&t.side==='bride');for(let i=0;i<Math.min(g.length,b.length);i++){MIRROR[g[i].id]=b[i].id;MIRROR[b[i].id]=g[i].id}}}
function tord(id,removed){if(removed)return 5000;if(!id)return 4000;return TORD.has(id)?TORD.get(id):3000}
buildTables();
function setLayout(){}
const capTotal=()=>TABLES.reduce((a,t)=>a+t.capacity,0);
const tlabel=g=>g.removed?'ตัดออก':g.table&&TBL.has(g.table)?TBL.get(g.table).label:'ยังไม่จัดโต๊ะ';
const crossed=g=>seatedAt(g)&&TBL.get(g.table).side!==g.side;
"""
s = s[:a] + tables_js + s[b:]
# ความจุ: ทุกแบบโต๊ะ ปรับได้อิสระ
rep("const caps={};if(o.caps&&typeof o.caps==='object')for(const [k,v] of Object.entries(o.caps)){const t=TBL.get(k);const n=clamp(v,8,10,0);if(t&&t.kind==='round'&&n&&n!==8)caps[k]=n}",
    "const caps={};if(o.caps&&typeof o.caps==='object')for(const [k,v] of Object.entries(o.caps)){const t=TBL.get(k);const n=clamp(v,1,150,0);if(t&&n&&n!==t.baseCap)caps[k]=n}")
rep("if(o.layout!==LAYOUT){const mv=migrateLayout(o.guests);if(mv.length)lastMigration=mv}", "")
rep("if(o.capsV!==2){", "if(false){")
rep("raf=0;setLayout(!!S.st.extra5);", "raf=0;")
rep("const capOf=t=>t.kind==='round'?10:t.baseCap;", "const capOf=t=>t.capacity;")
rep("const caps={};for(const [tid,n] of bload){const t=TBL.get(tid);if(t.kind==='round'&&n>8)caps[tid]=Math.min(10,n)}", "const caps={...(S.st.caps||{})};")
rep_re(r"\$\{t\.kind==='round'\?`<div class=\"capctl\"><span>ที่นั่งโต๊ะนี้</span><div class=\"seg\">\$\{\[8,9,10\]\.map.*?ใช้ \$\{t\.capacity\} ที่กับทุกโต๊ะธรรมดา</button></div>`:''\}",
       "<div class=\"capctl\"><span>ที่นั่งโต๊ะนี้</span><input type=\"number\" min=\"1\" max=\"150\" class=\"capin\" data-chg=\"tcap\" data-tid=\"${t.id}\" value=\"${t.capacity}\" inputmode=\"numeric\"> ที่${t.capacity!==t.baseCap?` <button class=\"linkbtn\" data-act=\"setcap\" data-tid=\"${t.id}\" data-v=\"${t.baseCap}\">กลับเป็น ${t.baseCap}</button>`:''}</div>")
rep("case 'setcap':{const tid=el.dataset.tid,n=+v;const caps={...(S.st.caps||{})};if(n===8)delete caps[tid];",
    "case 'setcap':{const tid=el.dataset.tid,n=+v;const caps={...(S.st.caps||{})};if(n===TBL.get(tid).baseCap)delete caps[tid];")
rep(" else if(c==='day-sort'){", " else if(c==='tcap'){const tid=t.dataset.tid,tt=TBL.get(tid);if(!tt)return;const n=clamp(t.value,1,150,tt.capacity);const caps={...(S.st.caps||{})};if(n===tt.baseCap)delete caps[tid];else caps[tid]=n;commit({...S.st,caps},`ตั้ง${tt.label}เป็น ${n} ที่`)}\n else if(c==='day-sort'){")

# ---------- 4. หัวเว็บ · สถิติ · ผัง ----------
rep("""<header class="top"><div class="logo">W·N</div><div><h1>ผังที่นั่ง Wanida &amp; Nattakorn</h1><div class="sub">16 · 01 · 2027 · บ้านเคียงสะหวัน</div></div>""",
    """<header class="top"><div class="logo">${esc(initials(C().couple))}</div><div><h1>ผังที่นั่ง ${esc(C().couple)} <span class="demotag">เดโม</span></h1><div class="sub">${esc([C().date,C().venue].filter(Boolean).join(' · '))} · <button class="linkbtn" data-act="setup">⚙ ตั้งค่างาน / โต๊ะ / ฟีเจอร์</button></div></div>""")
rep_re(r'<div class="stat hide-sm"><div class="k">ที่นั่งทั้งงาน</div>.*?</label></div>',
       '<div class="stat hide-sm"><div class="k">ที่นั่งทั้งงาน</div><div class="v num">${capTotal()}</div><div class="s">${[["vip","VIP"],["round","โต๊ะกลม"],["long","โต๊ะยาว"]].map(([k,n])=>{const l=TABLES.filter(t=>t.kind===k);return l.length?`${n} ${l.length}`:""}).filter(Boolean).join(" · ")}</div><div class="s">ว่างรวม ${capTotal()-(tot-un)} ที่</div></div>')
rep("""<div class="newzone" style="top:786px">โต๊ะจีน 31–45${S.st.extra5?' · โต๊ะเสริม 46–50':''}</div>""", "")
rep("""${sec('VIP 1–8',vip)}${sec('Long table · บุฟเฟ่ต์',lng)}${sec('โต๊ะจีน 9–'+(S.st.extra5?'50':'45'),rnd)}""",
    """${sec('VIP',vip)}${sec('โต๊ะยาว',lng)}${sec('โต๊ะกลม',rnd)}""")

# ---------- 5. เปิด/ปิดฟีเจอร์ ----------
rep("['sheet','📄 ชีต'],['day','🎉 วันงาน']]", "['sheet','📄 ชีต'],...(F('checkin')?[['day','🎉 วันงาน']]:[])]")
rep("raf=0;const D=derive();", "raf=0;if(S.view==='day'&&!F('checkin'))S.view='sheet';const D=derive();")
# วันงาน: สถิติ / เครื่องมือ / คอลัมน์
rep("  ${favCards}<div class=\"dstat\"><div class=\"k\">🎁 ยังไม่กำหนดของ</div>", "  ${F('favors')?favCards:''}${F('favors')?`<div class=\"dstat\"><div class=\"k\">🎁 ยังไม่กำหนดของ</div>")
rep("""⚙ แก้ชนิด/จำนวนของชำร่วย</button></div></div>
  <div class="dstat"><div class="k">🎟 เลขนำโชค</div>""", """⚙ แก้ชนิด/จำนวนของชำร่วย</button></div></div>`:''}
  ${F('lucky')?`<div class="dstat"><div class="k">🎟 เลขนำโชค</div>""")
rep("""<div class="s">คูปองเปล่าสำรอง ${S.st.luckySpare.length} ใบ</div></div>
  <div class="dstat"><div class="k">สายรัดข้อมือ (ผู้ใหญ่)</div>""", """<div class="s">คูปองเปล่าสำรอง ${S.st.luckySpare.length} ใบ</div></div>`:''}
  ${F('bands')?`<div class="dstat"><div class="k">สายรัดข้อมือ (ผู้ใหญ่)</div>""")
rep("""<div class="s">เด็กไม่ต้องใส่</div></div></section>`;""", """<div class="s">เด็กไม่ต้องใส่</div></div>`:''}</section>`;""")
rep("""<div class="dtools"><button class="btn sm" data-act="lucky-gen">🎟 ออกเลขนำโชค</button><button class="btn sm" data-act="coupons">🖨 พิมพ์คูปองเลขนำโชค</button><button class="btn sm" data-act="export-draw" title="เฉพาะคนที่มาถึงแล้วและมีเลข">⤓ รายชื่อลุ้นรางวัล</button><button class="btn sm" data-act="fav-types">⚙ ของชำร่วย</button>""",
    """<div class="dtools">${F('lucky')?`<button class="btn sm" data-act="lucky-gen">🎟 ออกเลขนำโชค</button><button class="btn sm" data-act="coupons">🖨 พิมพ์คูปองเลขนำโชค</button><button class="btn sm" data-act="export-draw" title="เฉพาะคนที่มาถึงแล้วและมีเลข">⤓ รายชื่อลุ้นรางวัล</button>`:''}${F('favors')?`<button class="btn sm" data-act="fav-types">⚙ ของชำร่วย</button>`:''}""")
rep("""const DAYF=[['all','ทั้งหมด',()=>true],['notyet','ยังไม่มา',g=>!g.arrived],['here','มาถึงแล้ว',g=>!!g.arrived],['nofav','มาแล้ว ยังไม่รับของ',g=>g.arrived&&!g.favorGot],['nolucky','ยังไม่มีเลข',g=>!g.lucky],['notable','ยังไม่มีโต๊ะ',g=>!g.table]];""",
    """const DAYF_ALL=[['all','ทั้งหมด',()=>true],['notyet','ยังไม่มา',g=>!g.arrived],['here','มาถึงแล้ว',g=>!!g.arrived],['nofav','มาแล้ว ยังไม่รับของ',g=>g.arrived&&!g.favorGot,'favors'],['nolucky','ยังไม่มีเลข',g=>!g.lucky,'lucky'],['notable','ยังไม่มีโต๊ะ',g=>!g.table]];
const DAYF_=()=>DAYF_ALL.filter(x=>!x[3]||F(x[3]));""")
s = s.replace("(DAYF.find(x=>x[0]===S.dayF)||DAYF[0])[2]", "(DAYF_().find(x=>x[0]===S.dayF)||DAYF_()[0])[2]")
s = s.replace("${DAYF.map(([v,t,f])=>", "${DAYF_().map(([v,t,f])=>")
rep("""  <span class="sp"></span><label class="dsel">ตั้งของชำร่วยให้ ${rows.length} รายชื่อที่แสดง <select data-chg="day-setfav" data-fk="day-setfav"><option value="">เลือก…</option>${S.st.favorTypes.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}<option value="none">— ไม่มี</option></select></label>""",
    """  <span class="sp"></span>${F('favors')?`<label class="dsel">ตั้งของชำร่วยให้ ${rows.length} รายชื่อที่แสดง <select data-chg="day-setfav" data-fk="day-setfav"><option value="">เลือก…</option>${S.st.favorTypes.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('')}<option value="none">— ไม่มี</option></select></label>`:''}""")
rep("""  <td class="c-fav"><select""", """  ${F('favors')?`<td class="c-fav"><select""")
rep("""${g.favorGot?'✓ รับแล้ว':'ยังไม่รับ'}</button></td>
  <td class="c-lucky">""", """${g.favorGot?'✓ รับแล้ว':'ยังไม่รับ'}</button></td>`:''}
  ${F('lucky')?`<td class="c-lucky">""")
rep("""inputmode="numeric" maxlength="3"></td>
  <td class="c-band">""", """inputmode="numeric" maxlength="3"></td>`:''}
  ${F('bands')?`<td class="c-band">""")
rep("""(${b.en})">${b.v==='G'?'โสด':b.v==='P'?'มีคู่':'คุยๆ'}</button>`).join('')}</td>
  <td class="c-note">""", """(${b.en})">${b.v==='G'?'โสด':b.v==='P'?'มีคู่':'คุยๆ'}</button>`).join('')}</td>`:''}
  <td class="c-note">""")
rep("""<th>ลงทะเบียน</th><th>ชื่อ</th><th>โต๊ะ</th><th>ที่นั่ง</th><th>ของชำร่วย</th><th>เลขนำโชค</th><th>สายรัดข้อมือ</th><th>หมายเหตุ</th>""",
    """<th>ลงทะเบียน</th><th>ชื่อ</th><th>โต๊ะ</th><th>ที่นั่ง</th>${F('favors')?'<th>ของชำร่วย</th>':''}${F('lucky')?'<th>เลขนำโชค</th>':''}${F('bands')?'<th>สายรัดข้อมือ</th>':''}<th>หมายเหตุ</th>""")
# หน้าต่างลงทะเบียน
rep(""" <div class="ckrow"><span class="ckl">ของชำร่วย</span>${favChips}<label class="ckgot"><input type="checkbox" name="got"${cur.favorGot?' checked':''}> ยื่นของให้แล้ว</label></div>""",
    """ ${F('favors')?`<div class="ckrow"><span class="ckl">ของชำร่วย</span>${favChips}<label class="ckgot"><input type="checkbox" name="got"${cur.favorGot?' checked':''}> ยื่นของให้แล้ว</label></div>`:''}""")
rep(""" <div class="ckrow"><span class="ckl">เลขนำโชค</span>""", """ ${F('lucky')?`<div class="ckrow"><span class="ckl">เลขนำโชค</span>""")
rep("""'ยังไม่มีเลข · ใส่เลขจากคูปองเปล่าได้'}</small></div>
 <div class="ckrow"><span class="ckl">สายรัดข้อมือ</span>${bandChips}</div>""", """'ยังไม่มีเลข · ใส่เลขจากคูปองเปล่าได้'}</small></div>`:''}
 ${F('bands')?`<div class="ckrow"><span class="ckl">สายรัดข้อมือ</span>${bandChips}</div>`:''}""")
rep("favor:val('favor'),favorGot:!!val('favor')&&m.querySelector('[name=got]').checked,lucky,band:val('band'),",
    "favor:F('favors')?val('favor'):cur.favor||'',favorGot:F('favors')?!!val('favor')&&m.querySelector('[name=got]').checked:!!cur.favorGot,lucky:F('lucky')?lucky:cur.lucky||'',band:F('bands')?val('band'):cur.band||'',")
rep("let lucky=val('lucky').replace(/\\D/g,'');", "let lucky=F('lucky')?val('lucky').replace(/\\D/g,''):'';")
# ชีต: คอลัมน์ตามฟีเจอร์ · RSVP พิมพ์เอง
rep("""<th>ชื่อหน้าซอง (ชื่อจริง)</th><th>RSVP</th><th>ผู้ใหญ่</th><th>เด็ก</th><th>ของชำร่วย</th><th>Card</th><th>ห้องพัก</th><th>Wristband</th><th>หมายเหตุ</th>""",
    """<th>ชื่อหน้าซอง (ชื่อจริง)</th>${F('rsvp')?'<th>RSVP</th>':''}<th>ผู้ใหญ่</th><th>เด็ก</th>${F('favors')?'<th>ของชำร่วย</th>':''}${F('cardroom')?'<th>Card</th><th>ห้องพัก</th>':''}${F('bands')?'<th>Wristband</th>':''}<th>หมายเหตุ</th>""")
rep_re(r"""  <td class="rvc" title=.*?</td>\n  <td class="nc">\$\{inp\(g,'adults','','n'\)\}</td>""",
       """  ${F('rsvp')?`<td class="rvc"><select class="shc rvsel ${g.rsvp?(g.rsvp.y?'y':'n'):''}" data-chg="rsvpm" data-gid="${g.id}" data-col="rsvp" data-fk="s-${g.id}-rsvp"><option value=""${g.rsvp?'':' selected'}>—</option><option value="y"${g.rsvp&&g.rsvp.y?' selected':''}>มา</option><option value="n"${g.rsvp&&!g.rsvp.y?' selected':''}>ไม่มา</option></select></td>`:''}
  <td class="nc">${inp(g,'adults','','n')}</td>""")
rep("""  <td>${favSel(g)}</td><td class="cc"><input type="checkbox" class="shck" data-chg="cell" data-f="card" data-gid="${g.id}" data-fk="s-${g.id}-card"${g.card?' checked':''}></td>
  <td>${inp(g,'room')}</td><td>${bandSel(g)}</td>""",
    """  ${F('favors')?`<td>${favSel(g)}</td>`:''}${F('cardroom')?`<td class="cc"><input type="checkbox" class="shck" data-chg="cell" data-f="card" data-gid="${g.id}" data-fk="s-${g.id}-card"${g.card?' checked':''}></td>
  <td>${inp(g,'room')}</td>`:''}${F('bands')?`<td>${bandSel(g)}</td>`:''}""")
s = s.replace('colspan="14"', 'colspan="${shCols()}"').replace('<td colspan="13"><input data-shadd', '<td colspan="${shCols()-1}"><input data-shadd')
rep("function sheetHTML(D){", "const shCols=()=>9+(F('rsvp')?1:0)+(F('favors')?1:0)+(F('cardroom')?2:0)+(F('bands')?1:0);\nfunction sheetHTML(D){")
rep(" else if(c==='tcap'){", " else if(c==='rsvpm'){const g=getG(t.dataset.gid);if(!g)return;const v=t.value;const rs=v?{k:'manual',n:g.name,y:v==='y',a:adults(g),c:g.kids,t:Date.now(),d:'',o:''}:null;commit(withGuests(gs=>gs.map(x=>x.id===g.id?{...x,rsvp:rs}:x)),v?`«${g.name}» ${v==='y'?'ตอบว่ามา':'ตอบว่าไม่มา'}`:`ล้าง RSVP «${g.name}»`)}\n else if(c==='tcap'){")
# ไม่มีปุ่มดึง RSVP
rep_re(r"""<button class="btn" data-act="rsvp" title="ดึงคำตอบ RSVP แล้วจับคู่กับรายชื่อ">.*?</button>\$\{S\.view==='day'""", "${S.view==='day'")
rep('<button data-act="rsvp">🔗 จับคู่ RSVP<small>ดึงคำตอบจาก Google Sheet แล้วผูกกับรายชื่อ</small></button>', '')
# โต๊ะยาว: จัดที่นั่งรายตัว
rep("""${t.kind==='long'?`<button class="btn sm primary" data-act="longseat" data-tid="${t.id}">🪑 จัดที่นั่ง</button>`:''}""",
    """${t.kind==='long'&&F('longseat')?`<button class="btn sm primary" data-act="longseat" data-tid="${t.id}">🪑 จัดที่นั่ง</button>`:''}""")
rep("""${/long/.test(cls)?`<button class="lsbtn" """, """${/long/.test(cls)&&F('longseat')?`<button class="lsbtn" """)

# ---------- 6. ชื่องานในงานพิมพ์ ----------
rep_re(r"<p class=\"eyebrow\">WANIDA &amp; NATTAKORN · 16 JANUARY 2027</p><h1>รายชื่อตามโต๊ะ · บ้านเคียงส[^<]*</h1>",
       "<p class=\"eyebrow\">${esc(C().couple)} · ${esc(C().date)}</p><h1>รายชื่อตามโต๊ะ${C().venue?' · '+esc(C().venue):''}</h1>")
rep("<div class=\"cpf\">เก็บคูปองไว้ลุ้นรางวัลบนเวที · 16.01.2027</div>", "<div class=\"cpf\">เก็บคูปองไว้ลุ้นรางวัลบนเวที${C().date?' · '+esc(C().date):''}</div>")
rep('<img class="cpwn" src="/assets/img/wn-monogram.svg" alt="WN">', '<div class="cpwn cpini">${esc(initials(C().couple))}</div>')

# ---------- 7. หน้าต่างต้อนรับ + ตั้งค่า ----------
setup_js = r"""
/* ---------- เดโม: ตั้งค่างาน ---------- */
function initials(n){const p=String(n||'').split(/\s*(?:&|และ|\+|,|\/)\s*/).filter(Boolean).map(x=>x.trim());if(p.length>=2)return (p[0][0]||'')+'·'+(p[1][0]||'');return (p[0]||'?').slice(0,2)}
function applyCfg(nc,msg){CFG=normCfg(nc);try{localStorage.setItem(CFG_KEY,JSON.stringify(CFG))}catch{}buildTables();S.openTable=null;S.zoom=null;const st=parseState(S.st)||S.st;if(!commit(st,msg||'บันทึกการตั้งค่างานแล้ว')){toast(msg||'บันทึกการตั้งค่างานแล้ว');schedule()}document.title=`ผังที่นั่ง ${CFG.couple} · เดโม`}
function openSetup(first){
 const c=C(),num=(name,v,lo,hi)=>`<input type="number" name="${name}" value="${v}" min="${lo}" max="${hi}" inputmode="numeric">`;
 const m=openModal(`<div class="dlg setup">${first?`<h2>👋 ลองใช้ผังที่นั่งงานแต่ง</h2><p class="desc">เดโมนี้เก็บข้อมูลไว้ใน<b>เบราว์เซอร์เครื่องนี้เท่านั้น</b> ไม่มีใครเห็นรายชื่อของคุณ · เริ่มจากงานตัวอย่าง หรือใส่งานของคุณเองก็ได้ แก้การตั้งค่าได้ตลอดที่ «⚙ ตั้งค่างาน»</p>
  <div class="row2"><button class="btn primary big" data-sample>🎎 ลองกับงานตัวอย่าง</button><button class="btn big" data-own>✏️ เริ่มงานของฉัน (ว่างเปล่า)</button></div><hr>`:'<h2>⚙ ตั้งค่างาน</h2>'}
 <h3>งาน</h3><div class="row2"><label class="fld"><span>ชื่อบ่าวสาว</span><input name="couple" value="${esc(c.couple)}" placeholder="เช่น บีม & ฟ้า"></label><label class="fld"><span>วันที่</span><input name="date" value="${esc(c.date)}" placeholder="เช่น 14 ก.พ. 2027"></label></div>
 <label class="fld"><span>สถานที่</span><input name="venue" value="${esc(c.venue)}"></label>
 <h3>โต๊ะ</h3><div class="setgrid">
  <span>โต๊ะ VIP</span><label>${num('vipn',c.vip.n,0,12)} โต๊ะ</label><label>${num('vipc',c.vip.cap,2,20)} ที่/โต๊ะ</label><small>แบ่งครึ่ง ซ้ายเจ้าบ่าว ขวาเจ้าสาว</small>
  <span>โต๊ะกลม ฝั่งเจ้าบ่าว</span><label>${num('rg',c.round.groom,0,40)} โต๊ะ</label><label rowspan="2">${num('rc',c.round.cap,2,20)} ที่/โต๊ะ</label><small>โต๊ะจีนหรือโต๊ะกลมทั่วไป</small>
  <span>โต๊ะกลม ฝั่งเจ้าสาว</span><label>${num('rb',c.round.bride,0,40)} โต๊ะ</label><span></span><small></small>
  <span>โต๊ะยาว ฝั่งเจ้าบ่าว</span><label>${num('lg',c.long.groom,0,3)} โต๊ะ</label><label>${num('lc',c.long.cap,4,120)} ที่/โต๊ะ</label><small>บุฟเฟ่ต์ / long table</small>
  <span>โต๊ะยาว ฝั่งเจ้าสาว</span><label>${num('lb',c.long.bride,0,3)} โต๊ะ</label><span></span><small></small></div>
 <p class="desc" style="margin:4px 0 0">ผังจัดเรียงให้อัตโนมัติ · แก้จำนวนที่นั่งรายโต๊ะได้ทีหลัง (แตะโต๊ะบนผัง) · ถ้าลดโต๊ะ แขกที่นั่งโต๊ะที่หายไปจะกลับไปอยู่ «ยังไม่จัดโต๊ะ»</p>
 <h3>ฟีเจอร์ที่ใช้</h3><div class="featlist">${FEAT.map(([k,t])=>`<label><input type="checkbox" name="f_${k}"${c.features[k]?' checked':''}> ${t}</label>`).join('')}</div>
 <div class="foot">${first?'':'<button class="btn" data-reset>ล้างข้อมูลทั้งหมด</button><button class="btn" data-loadsample>โหลดงานตัวอย่าง</button>'}<span class="sp"></span>${first?'':'<button class="btn" data-m="close">ยกเลิก</button>'}<button class="btn primary" data-ok>${first?'เริ่มด้วยค่านี้':'บันทึก'}</button></div></div>`);
 const read=()=>{const v=n=>m.querySelector(`[name=${n}]`).value;const f={};for(const [k] of FEAT)f[k]=m.querySelector(`[name=f_${k}]`).checked;
  return{couple:v('couple'),date:v('date'),venue:v('venue'),vip:{n:v('vipn'),cap:v('vipc')},round:{groom:v('rg'),bride:v('rb'),cap:v('rc')},long:{groom:v('lg'),bride:v('lb'),cap:v('lc')},features:f}};
 const sample=()=>{closeModal();CFG=normCfg(CFG_DEFAULT);try{localStorage.setItem(CFG_KEY,JSON.stringify(CFG))}catch{}buildTables();commit(parseState(JSON.parse(JSON.stringify(DATA.state))),'โหลดงานตัวอย่างแล้ว');
  setTimeout(()=>openFresh(false),120)};
 m.querySelector('[data-sample]')?.addEventListener('click',sample);
 m.querySelector('[data-loadsample]')?.addEventListener('click',()=>confirmBox('โหลดงานตัวอย่าง?','รายชื่อในเครื่องนี้จะถูกแทนด้วยงานตัวอย่าง · มีจุดสำรองให้ย้อนกลับ','โหลด',true,()=>{snapshot('ก่อนโหลดงานตัวอย่าง');sample()}));
 m.querySelector('[data-own]')?.addEventListener('click',()=>{const nc=read();nc.couple=nc.couple===CFG_DEFAULT.couple?'ชื่อบ่าวสาว':nc.couple;closeModal();CFG=normCfg(nc);try{localStorage.setItem(CFG_KEY,JSON.stringify(CFG))}catch{}buildTables();commit({...parseState({version:1,guests:[]}),guests:[]},'เริ่มงานใหม่ · เพิ่มแขกได้ที่ «＋ เพิ่มแขก» หรือแท็บ 📄 ชีต');setTimeout(()=>openSetup(false),80)});
 m.querySelector('[data-reset]')?.addEventListener('click',()=>confirmBox('ล้างข้อมูลทั้งหมด?','รายชื่อแขกในเครื่องนี้จะหายหมด · มีจุดสำรองให้ย้อนกลับ','ล้าง',true,()=>{snapshot('ก่อนล้างข้อมูล');commit({...parseState({version:1,guests:[]}),guests:[]},'ล้างรายชื่อแล้ว')}));
 m.querySelector('[data-ok]').onclick=()=>{const nc=read();closeModal();applyCfg(nc,first?'พร้อมใช้งาน':'บันทึกการตั้งค่างานแล้ว')};
}
"""
rep("function openFavorTypes(){", setup_js + "function openFavorTypes(){")
rep("  case 'rsvp':openRsvp();break;", "  case 'rsvp':openRsvp();break;\n  case 'setup':openSetup(false);break;")
rep(" persist();render();\n window.__S=S;", " persist();render();\n window.__S=S;\n if(!CFG)setTimeout(()=>openSetup(true),300);")

css = """.demotag{display:inline-block;vertical-align:middle;font-size:11px;font-weight:600;background:#FFE7B3;color:#7A4B00;border-radius:99px;padding:2px 8px;margin-left:6px}
.setup{max-width:640px}.setup h3{margin:12px 0 6px;font-size:14px;color:var(--plum)}.setup hr{border:0;border-top:1px solid var(--border);margin:12px 0}
.setgrid{display:grid;grid-template-columns:auto auto auto 1fr;gap:6px 10px;align-items:center;font-size:14px}
.setgrid input{width:64px;font:inherit;border:1px solid var(--border);border-radius:9px;padding:5px 6px;text-align:center}
.setgrid small{color:var(--mfg);font-size:12px}
.featlist{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;font-size:14px}
.capin{width:64px;font:inherit;border:1px solid var(--border);border-radius:9px;padding:4px 6px;text-align:center}
.sheet select.rvsel.y{color:var(--forest);font-weight:600}.sheet select.rvsel.n{color:#A08A80}
#print .cpini{display:flex;align-items:center;justify-content:center;width:10mm;height:10mm;border:.25mm solid #7E3B52;border-radius:50%;font-size:7pt;color:#7E3B52;font-weight:600}
@media (max-width:760px){.setgrid{grid-template-columns:1fr auto auto}.setgrid small{display:none}.featlist{grid-template-columns:1fr}}
"""
rep("/* print */\n#print{display:none}", css + "/* print */\n#print{display:none}")

# ห้ามมีรายชื่อแขกจริงหลุดมา
for bad in ['Wanida', 'Nattakorn', 'บ้านเคียงสะหวัน', 'AKfycb', 'สสจ.นครพนม', 'RxKKU']:
    if bad in s:
        sys.exit(f'leftover real-event string: {bad}')

os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf8').write(s)
print('wrote', OUT, len(s))
