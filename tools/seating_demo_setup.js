
/* ---------- เดโม/เบต้า: ตั้งค่างาน · วิธีใช้ ---------- */
const IS_PLAN=__PLAN__;
function initials(n){const p=String(n||'').split(/\s*(?:&|และ|\+|,|\/)\s*/).filter(Boolean).map(x=>x.trim());if(p.length>=2)return (p[0][0]||'')+'·'+(p[1][0]||'');return (p[0]||'?').slice(0,2)}
function parseFavs(text){const old=new Map(S.st.favorTypes.map(f=>[f.name,f.id]));const used=new Set(S.st.favorTypes.map(f=>f.id));const out=[];
 for(const line of String(text||'').split('\n')){const m=/^\s*(.+?)\s*(?:[=:,]\s*(\d+))?\s*$/.exec(line);if(!m||!m[1].trim())continue;const name=m[1].trim().slice(0,40);
  let id=old.get(name);if(!id){for(const c of 'abcdefghijklmnopqrstuvwxyz'){if(!used.has(c)){id=c;break}}}if(!id)continue;used.add(id);out.push({id,name,stock:clamp(m[2]||0,0,5000,0)})}
 return out}
function applyCfg(nc,extra,msg){const cfg=normCfg(nc);try{localStorage.setItem(CFG_KEY,JSON.stringify(cfg))}catch{}
 S.openTable=null;S.zoom=null;const st=parseState({...S.st,...(extra||{}),cfg})||S.st;document.title=`ผังที่นั่ง ${cfg.couple} · ${IS_PLAN?'เบต้า':'เดโม'}`;
 if(!commit(st,msg||'บันทึกการตั้งค่างานแล้ว')){toast(msg||'บันทึกการตั้งค่างานแล้ว');schedule()}}
function openSetup(first){
 const c=C(),num=(name,v,lo,hi)=>`<input type="number" name="${name}" value="${v}" min="${lo}" max="${hi}" inputmode="numeric">`;
 const intro=!first?'<h2>⚙ ตั้งค่างาน</h2>':IS_PLAN
  ?`<h2>👋 ยินดีต้อนรับ · ตั้งค่างานของคุณ</h2><p class="desc">รายชื่อในหน้านี้<b>บันทึกออนไลน์</b> · ส่งลิงก์นี้ให้คู่ของคุณ แก้ด้วยกันได้ทั้งสองเครื่อง · ใครมีลิงก์ก็แก้ได้ อย่าแชร์ในกลุ่มใหญ่ · อยากเห็นตัวอย่างก่อน <a href="/seating-demo/" target="_blank">เปิดงานตัวอย่าง</a></p><hr>`
  :`<h2>👋 ลองใช้ผังที่นั่งงานแต่ง</h2><p class="desc">เดโมนี้เก็บข้อมูลไว้ใน<b>เบราว์เซอร์เครื่องนี้เท่านั้น</b> ไม่มีใครเห็นรายชื่อของคุณ · เริ่มจากงานตัวอย่าง หรือใส่งานของคุณเองก็ได้ แก้การตั้งค่าได้ตลอดที่ «⚙ ตั้งค่างาน»</p>
  <div class="row2"><button class="btn primary big" data-sample>🎎 ลองกับงานตัวอย่าง</button><button class="btn big" data-own>✏️ เริ่มงานของฉัน (ว่างเปล่า)</button></div><hr>`;
 const favText=S.st.favorTypes.map(f=>`${f.name} = ${f.stock}`).join('\n');
 const m=openModal(`<div class="dlg setup">${intro}
 <h3>งาน</h3><div class="row2"><label class="fld"><span>ชื่อบ่าวสาว</span><input name="couple" value="${esc(first&&IS_PLAN&&c.couple===CFG_DEFAULT.couple?'':c.couple)}" placeholder="เช่น บีม & ฟ้า"></label><label class="fld"><span>วันที่</span><input name="date" value="${esc(first&&IS_PLAN&&c.date===CFG_DEFAULT.date?'':c.date)}" placeholder="เช่น 14 ก.พ. 2027"></label></div>
 <label class="fld"><span>สถานที่</span><input name="venue" value="${esc(first&&IS_PLAN&&c.venue===CFG_DEFAULT.venue?'':c.venue)}"></label>
 <h3>โต๊ะ</h3><div class="setgrid">
  <span>โต๊ะ VIP</span><label>${num('vipn',c.vip.n,0,12)} โต๊ะ</label><label>${num('vipc',c.vip.cap,2,20)} ที่/โต๊ะ</label><small>แบ่งครึ่ง ซ้ายเจ้าบ่าว ขวาเจ้าสาว</small>
  <span>โต๊ะกลม ฝั่งเจ้าบ่าว</span><label>${num('rg',c.round.groom,0,40)} โต๊ะ</label><label>${num('rc',c.round.cap,2,20)} ที่/โต๊ะ</label><small>โต๊ะจีนหรือโต๊ะกลมทั่วไป</small>
  <span>โต๊ะกลม ฝั่งเจ้าสาว</span><label>${num('rb',c.round.bride,0,40)} โต๊ะ</label><span></span><small></small>
  <span>โต๊ะยาว ฝั่งเจ้าบ่าว</span><label>${num('lg',c.long.groom,0,3)} โต๊ะ</label><label>${num('lc',c.long.cap,4,120)} ที่/โต๊ะ</label><small>บุฟเฟ่ต์ / long table</small>
  <span>โต๊ะยาว ฝั่งเจ้าสาว</span><label>${num('lb',c.long.bride,0,3)} โต๊ะ</label><span></span><small></small></div>
 <p class="desc" style="margin:4px 0 0">ผังจัดเรียงให้อัตโนมัติ · แก้จำนวนที่นั่งรายโต๊ะได้ทีหลัง (แตะโต๊ะบนผัง) · ถ้าลดโต๊ะ แขกที่นั่งโต๊ะที่หายไปจะกลับไปอยู่ «ยังไม่จัดโต๊ะ»</p>
 <h3>ฟีเจอร์ที่ใช้</h3><div class="featlist">${FEAT.map(([k,t])=>`<label><input type="checkbox" name="f_${k}"${c.features[k]?' checked':''}> ${t}</label>`).join('')}</div>
 <label class="fld favbox"${c.features.favors?'':' hidden'}><span>ของชำร่วยของงานคุณ · บรรทัดละแบบ «ชื่อ = จำนวน»</span><textarea name="favs" rows="3" placeholder="เช่น&#10;พวงกุญแจ = 150&#10;ถุงขนม = 100">${esc(favText)}</textarea></label>
 <div class="foot">${first?'':'<button class="btn" data-reset>ล้างรายชื่อทั้งหมด</button>'+(IS_PLAN?'':'<button class="btn" data-loadsample>โหลดงานตัวอย่าง</button>')}<span class="sp"></span>${first?'':'<button class="btn" data-m="close">ยกเลิก</button>'}<button class="btn primary" data-ok>${first?'เริ่มด้วยค่านี้':'บันทึก'}</button></div></div>`);
 m.querySelector('[name=f_favors]').addEventListener('change',e=>{m.querySelector('.favbox').hidden=!e.target.checked});
 const read=()=>{const v=n=>m.querySelector(`[name=${n}]`).value;const f={};for(const [k] of FEAT)f[k]=m.querySelector(`[name=f_${k}]`).checked;
  return{couple:v('couple')||'ชื่อบ่าวสาว',date:v('date'),venue:v('venue'),vip:{n:v('vipn'),cap:v('vipc')},round:{groom:v('rg'),bride:v('rb'),cap:v('rc')},long:{groom:v('lg'),bride:v('lb'),cap:v('lc')},features:f}};
 const sample=()=>{closeModal();const st=JSON.parse(JSON.stringify(DATA.state));try{localStorage.setItem(CFG_KEY,JSON.stringify(CFG_DEFAULT))}catch{}
  commit(parseState({...st,cfg:CFG_DEFAULT}),'โหลดงานตัวอย่างแล้ว');setTimeout(()=>openFresh(false),120)};
 m.querySelector('[data-sample]')?.addEventListener('click',sample);
 m.querySelector('[data-loadsample]')?.addEventListener('click',()=>confirmBox('โหลดงานตัวอย่าง?','รายชื่อในเครื่องนี้จะถูกแทนด้วยงานตัวอย่าง · มีจุดสำรองให้ย้อนกลับ','โหลด',true,()=>{snapshot('ก่อนโหลดงานตัวอย่าง');sample()}));
 m.querySelector('[data-own]')?.addEventListener('click',()=>{const nc=read();if(nc.couple===CFG_DEFAULT.couple)nc.couple='ชื่อบ่าวสาว';closeModal();
  applyCfg(nc,{guests:[],favorTypes:[],luckySpare:[]},'เริ่มงานใหม่ · เพิ่มแขกได้ที่ «＋ เพิ่มแขก» หรือแท็บ 📄 ชีต');setTimeout(()=>openSetup(false),80)});
 m.querySelector('[data-reset]')?.addEventListener('click',()=>confirmBox('ล้างรายชื่อทั้งหมด?','รายชื่อแขกทั้งหมดจะหาย (การตั้งค่าโต๊ะยังอยู่) · มีจุดสำรองให้ย้อนกลับ','ล้าง',true,()=>{snapshot('ก่อนล้างรายชื่อ');closeModal();commit(parseState({...S.st,guests:[],luckySpare:[]}),'ล้างรายชื่อแล้ว')}));
 m.querySelector('[data-ok]').onclick=()=>{const nc=read();const favs=nc.features.favors?parseFavs(m.querySelector('[name=favs]').value):S.st.favorTypes;closeModal();
  applyCfg(nc,{favorTypes:favs},first?'พร้อมใช้งาน':'บันทึกการตั้งค่างานแล้ว');if(first)setTimeout(openGuide,250)};
}
function firstRun(){
 const go=()=>{if(S.st.cfg)return;if(CFG_LEGACY&&!IS_PLAN){applyCfg(CFG_LEGACY,null,'เปิดงานเดิม');return}openSetup(true)};
 if(!IS_PLAN){setTimeout(go,300);return}
 let n=0;const t=setInterval(()=>{n++;if(SHARED.ready||SHARED.err||n>40){clearInterval(t);if(!SHARED.err||SHARED.ready)go()}},250)}
function shareLink(){const u=location.href;const done=()=>toast('คัดลอกลิงก์แล้ว · ส่งให้คู่ของคุณทางแชต (ใครมีลิงก์ก็แก้ได้)');
 if(navigator.share){navigator.share({title:`ผังที่นั่ง ${C().couple}`,url:u}).catch(()=>{})}else if(navigator.clipboard){navigator.clipboard.writeText(u).then(done,()=>prompt('คัดลอกลิงก์นี้',u))}else prompt('คัดลอกลิงก์นี้',u)}
function openGuide(){
 const f=C().features;
 openModal(`<div class="dlg help"><h2>❓ วิธีใช้ผังที่นั่ง</h2><p class="desc">5 ขั้น จากเพิ่มรายชื่อ ถึงวันงาน</p>
 <div class="hstep"><div class="hnum">1</div><div><h4>⚙ ตั้งค่างานก่อน</h4><p>ใส่ชื่อบ่าวสาว จำนวนโต๊ะ VIP / โต๊ะกลม / โต๊ะยาว และเลือกฟีเจอร์ที่จะใช้ · กดที่ «⚙ ตั้งค่างาน» ใต้ชื่องานได้ตลอด</p></div></div>
 <div class="hstep"><div class="hnum">2</div><div><h4>เพิ่มรายชื่อแขก</h4><p><b>＋ เพิ่มแขก</b> ทีละคน · <b>☰ เพิ่มหลายคน</b> วางรายชื่อหลายบรรทัดทีเดียว · หรือพิมพ์ในแท็บ <b>📄 ชีต</b> เหมือน Excel<br>พิมพ์ <b>+1</b> ต่อท้ายชื่อ = มีผู้ติดตาม 1 คน เช่น «พี่ต้น +1» · ใส่ <b>กลุ่ม</b> ให้ทุกคน (เช่น เพื่อนมหาลัย) เพราะระบบจัดโต๊ะตามกลุ่ม</p></div></div>
 <div class="hstep"><div class="hnum">3</div><div><h4>แถบด้านบน: เลือก «มุมมอง» กับ «ฝั่ง»</h4><p>สองกล่องนี้ไม่ได้เปลี่ยนข้อมูล แค่เปลี่ยนวิธีดู</p>
  <div class="hmock"><div class="segcap"><small>มุมมอง</small><div class="seg light"><button class="on">🗺 ผังโต๊ะ</button><button>▦ ตาราง</button><button>◎ ตามกลุ่ม</button><button>📄 ชีต</button>${f.checkin?'<button>🎉 วันงาน</button>':''}</div></div><div class="segcap"><small>แสดงฝั่ง</small><div class="seg"><button class="on">ทั้งสองฝั่ง</button><button>เจ้าสาว</button><button>เจ้าบ่าว</button></div></div></div>
  <div class="hviews"><div class="hv"><b>🗺 ผังโต๊ะ</b>เห็นโต๊ะจริง · ลากชื่อจากรายการขวาไปวางบนโต๊ะ · แตะโต๊ะเพื่อดูว่าใครนั่ง</div><div class="hv"><b>▦ ตาราง</b>รายชื่อทั้งหมด แก้ทีละช่อง · ติ๊กหลายคนแล้วย้ายโต๊ะพร้อมกัน</div><div class="hv"><b>◎ ตามกลุ่ม</b>ดูทีละกลุ่ม · ย้ายทั้งกลุ่มไปโต๊ะเดียว</div><div class="hv"><b>📄 ชีต</b>แบบ Excel เรียงตามโต๊ะ · กรอกชื่อเล่น ชื่อจริง${f.rsvp?' RSVP':''} · Enter ลงแถวถัดไป</div>${f.checkin?'<div class="hv"><b>🎉 วันงาน</b>ใช้ตอนรับแขก · ค้นชื่อ แตะ «มาถึง»</div>':''}</div>
  <p style="margin-top:6px"><b>ทั้งสองฝั่ง / เจ้าสาว / เจ้าบ่าว</b> = กรองให้เห็นแขกเฉพาะฝั่ง (ผังซ้าย = เจ้าบ่าว · ขวา = เจ้าสาว)</p></div></div>
 <div class="hstep"><div class="hnum">4</div><div><h4>จัดโต๊ะ</h4><p>กด <b>✨ จัดตามกลุ่ม</b> ให้ระบบร่างให้ แล้วค่อยย้ายเอง · ในผังโต๊ะ <b>ลากชื่อ</b> หรือ <b>แตะชื่อแล้วแตะโต๊ะ</b> · ลากป้ายกลุ่มเพื่อย้ายทั้งกลุ่ม · ตัวเลขบนโต๊ะ เช่น 7/10 = นั่งแล้ว 7 จาก 10 ที่${f.longseat?' · โต๊ะยาวกด <b>🪑 จัดที่นั่ง</b> เพื่อเลือกว่าใครนั่งข้าง/ตรงข้ามใคร':''} · ทำพลาดกด <b>↶ ย้อนกลับ</b></p></div></div>
 <div class="hstep"><div class="hnum">5</div><div><h4>${f.checkin?'วันงาน':'พิมพ์ / ส่งออก'}</h4><p>${f.checkin?`แท็บ <b>🎉 วันงาน</b>: พิมพ์ชื่อในช่องค้น → แตะ <b>มาถึง</b> → เลือกโต๊ะ${f.favors?' ของชำร่วย':''}${f.lucky?' เลขนำโชค':''}${f.bands?' สายรัด':''} → ยืนยัน · แขกไม่มีชื่อกด «＋ แขกหน้างาน» · `:''}เมนู <b>☰ ไฟล์ / พิมพ์</b> พิมพ์รายชื่อตามโต๊ะ หรือส่งออก Excel (CSV)</p></div></div>
 <div class="htip">💡 ${IS_PLAN?'บันทึกออนไลน์อัตโนมัติ · กด «🔗 ส่งลิงก์ให้คู่ของคุณ» แล้วแก้ด้วยกันได้ทั้งสองเครื่อง':'เดโมเก็บข้อมูลในเบราว์เซอร์นี้เท่านั้น · ล้างเบราว์เซอร์หรือเปลี่ยนเครื่อง ข้อมูลจะหาย'}</div>
 <div class="foot"><span class="sp"></span><button class="btn primary" data-m="close">เข้าใจแล้ว</button></div></div>`)}
