/* eslint-disable */
// @ts-nocheck
/**
 * Behaviour for the interactive homepage (D-054): department-filtering portal demo with
 * approve/edit/decline, auto-playing department workflows, savings calculator, timeline,
 * starting-point quiz and FAQ. Everything is scoped to `root`, and every timer and observer
 * is tracked so unmount (client-side navigation) leaves nothing running.
 */
export function mountNavyHome(root: HTMLElement): () => void {
  const timers = new Set<number>();
  const intervals = new Set<number>();
  const observers: IntersectionObserver[] = [];
  const frames = new Set<number>();
  const setTimeout = (f, ms) => { const id = window.setTimeout(() => { timers.delete(id); f(); }, ms); timers.add(id); return id; };
  const clearTimeout = (id) => { window.clearTimeout(id); timers.delete(id); };
  const setInterval = (f, ms) => { const id = window.setInterval(f, ms); intervals.add(id); return id; };
  const clearInterval = (id) => { window.clearInterval(id); intervals.delete(id); };
  const requestAnimationFrame = (f) => { const id = window.requestAnimationFrame(f); frames.add(id); return id; };
  const cancelAnimationFrame = (id) => { window.cancelAnimationFrame(id); frames.delete(id); };
  class IntersectionObserver extends window.IntersectionObserver { constructor(cb, o) { super(cb, o); observers.push(this); } }
  const $ = (s) => root.querySelector(s);

const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),2600)};
// rotating word
const words=['finance','operations','HR','procurement','sales','compliance','IT','reporting'];let wi=0;
function typeWord(){const w=words[wi%words.length];let i=0;const el=$('#rot');el.textContent='';const t=setInterval(()=>{el.textContent=w.slice(0,++i);if(i>=w.length){clearInterval(t);setTimeout(()=>{let j=w.length;const d=setInterval(()=>{el.textContent=w.slice(0,--j);if(j<=0){clearInterval(d);wi++;typeWord()}},40)},1600)}},70)}typeWord();
// flatten app on scroll
const app=$('#demo');new IntersectionObserver(e=>e.forEach(x=>x.isIntersecting&&x.intersectionRatio>.35&&app.classList.add('flat')),{threshold:[.35]}).observe(app);
// portal data
const D={all:{n:'All departments',c:42},fin:{n:'Finance',c:9},sal:{n:'Sales & service',c:11},ops:{n:'Operations',c:8},hr:{n:'People & HR',c:5},pro:{n:'Procurement',c:4},com:{n:'Compliance',c:3},it:{n:'IT & systems',c:2}};
let rows=[
['fin','Month-end close checklist','14 / 18','w','In progress'],['fin','Supplier invoices coded & matched','86','ok','Done'],['fin','Bank & M-Pesa reconciliation','412 of 431','ok','Matched'],
['sal','Leads answered within a minute','38','ok','Live'],['sal','Quotation drafted for Kilimani Builders','QT-311','a','Needs approval'],['sal','Customer messages answered','186','ok','Live'],
['ops','Stock below reorder point','12 SKUs','w','Suggested'],['ops','Delivery notes captured','64','ok','Done'],
['hr','New-hire onboarding pack sent','3 hires','ok','Done'],['hr','Leave requests routed to managers','9','ok','Done'],['hr','Payroll statutory check (PAYE, NSSF, SHIF)','June','w','Review'],
['pro','Purchase order drafted from request','PO-0832','a','Needs approval'],['pro','Three-way match: PO, delivery, invoice','22','ok','Matched'],
['com','Statutory deadline calendar','4 due','w','This month'],['com','Data subject request logged','DSR-014','ok','On track'],
['it','Support tickets triaged & routed','27','ok','Done'],['it','Access request for new hire','3','a','Needs approval']];
const queue=[
{d:'pro',who:'Procurement agent',txt:'PO-0832 · 40 bags of cement from Mombasa Steel, KES 31,600. Three quotes compared; this is the lowest that meets the delivery date.',chk:['Within budget (KES 212,400 left)','Approved supplier','3 quotes on file']},
{d:'sal',who:'Sales agent',txt:'Quotation QT-311 for Kilimani Builders: 120 site hours and materials, KES 486,000 excl. VAT, valid 14 days. Drafted from your price list.',chk:['Prices from current list','Discount within limit (5%)','Customer credit status: good']},
{d:'it',who:'IT agent',txt:'Create accounts for 3 new hires (email, shared drive, finance system read-only), as listed in the HR onboarding form.',chk:['Roles match job titles','Manager approval on file','No admin rights requested']}];
let cur='all';
function side(){$('#side').innerHTML=Object.entries(D).map(([k,v])=>`<button class="${k==cur?'on':''}" data-k="${k}">${v.n}<small>${k=='all'?rows.length:rows.filter(r=>r[0]==k).length}</small></button>`).join('');root.querySelectorAll('#side button').forEach(b=>b.onclick=()=>{cur=b.dataset.k;render()})}
function table(){const r=rows.filter(x=>cur=='all'||x[0]==cur).slice(0,cur=='all'?7:6);$('#rows').innerHTML=r.map((x,i)=>`<tr style="animation-delay:${i*40}ms"><td>${x[1]}</td><td class="hide-m" style="color:var(--muted)">${D[x[0]].n}</td><td class="mono hide-m" style="font-size:12.5px">${x[2]}</td><td><span class="tag t-${x[3]}">${x[4]}</span></td></tr>`).join('')}
function right(){const q=queue.filter(x=>cur=='all'||x.d==cur);const el=$('#right');
 if(!q.length){el.innerHTML=`<div class="h5">Waiting for you <span>0</span></div><div class="empty"><div>✓</div>Nothing waiting in ${D[cur].n}.<br>Everything else ran by the rules.</div>`;return}
 const m=q[0];el.innerHTML=`<div class="h5">Waiting for you <span>${q.length}</span></div><div class="msg" id="qm"><div class="who"><span>${m.who}</span><span>${D[m.d].n}</span></div><div id="qt">${m.txt}</div></div><div class="approve"><button class="ap1" id="ok">Approve</button><button class="ap2" id="ed">Edit</button><button class="ap2" id="no">Decline</button></div><div class="checks">${m.chk.map(c=>`<div><b>✓</b>${c}</div>`).join('')}</div>`;
 const done=(label,status,cls)=>{const qm=$('#qm');qm.classList.add('out');const row=rows.find(r=>r[4]=='Needs approval'&&r[0]==m.d);if(row){row[3]=cls;row[4]=status}queue.splice(queue.indexOf(m),1);toast(label);bump(1);setTimeout(render,320)};
 $('#ok').onclick=()=>done('Approved. The agent has carried it out and logged it.','Approved','ok');
 $('#no').onclick=()=>done('Declined. The agent will not act, and the requester was told.','Declined','w');
 $('#ed').onclick=()=>{const t=$('#qt');if(t.querySelector('textarea'))return;const v=t.textContent;t.innerHTML=`<textarea>${v}</textarea>`;$('#ed').textContent='Save';$('#ed').onclick=()=>{m.txt=t.querySelector('textarea').value;toast('Edit saved. The policy check ran again and passed.');right()}}}
function kpis(){const n=cur=='all'?42:D[cur].c;$('#k1').textContent=n;$('#k1s').textContent=cur=='all'?'across 7 departments':'in '+D[cur].n}
let tasks=3180;function bump(k){tasks+=k;$('#k2').textContent=tasks.toLocaleString('en')}
const pts=[8,12,9,14,13,17,15,19,18,22,21,24];function spark(){const max=Math.max(...pts);const d=pts.map((p,i)=>`${i?'L':'M'}${(i/(pts.length-1)*100).toFixed(1)},${(26-p/max*22).toFixed(1)}`).join(' ');$('#spark').innerHTML=`<defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2DD4BF" stop-opacity=".45"/><stop offset="1" stop-color="#2DD4BF" stop-opacity="0"/></linearGradient></defs><path d="${d} L100,26 L0,26Z" fill="url(#sg)"/><path d="${d}" fill="none" stroke="#5EEAD4" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`}
function render(){side();table();right();kpis()}render();spark();
setInterval(()=>{bump(Math.ceil(Math.random()*3));pts.push(Math.max(6,pts[pts.length-1]+Math.round(Math.random()*6-2.5)));pts.shift();spark()},2200);
// explorer
const EX=[
{k:'Finance',t:'Finance & accounting',p:'Invoices, reconciliations, month-end close, expenses, cash-flow forecasts and statutory filings, with approvals wherever money moves.',w:['CFO','Finance manager','Accountants'],l:[['AP invoice capture & coding','3–5 wks'],['Month-end close assistant','4–6 wks'],['Cash-flow forecasting','3–5 wks'],['eTIMS compliance','3–5 wks']],f:['Supplier invoice arrives by email','AI reads supplier, amounts and VAT','Matched to purchase order and delivery note','Over KES 250,000? Sent to the CFO','Posted to your accounting system'],tg:['input','AI','rule','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'Sales & service',t:'Sales & customer service',p:'Every enquiry answered in minutes on WhatsApp, web, email or phone; quotes drafted from your price list; follow-ups that never slip.',w:['Sales lead','Customer service','Owner'],l:[['Instant lead response','2–4 wks'],['Quote & proforma generator','3–4 wks'],['AI receptionist + follow-up','3–5 wks'],['Pipeline follow-up reminders','2–3 wks']],f:['Customer asks for a price on WhatsApp','AI answers from your catalogue','Quote drafted from the current price list','Discount above limit? Manager approves','Quote sent; follow-up booked in 3 days'],tg:['input','AI','rule','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'Operations',t:'Operations & supply chain',p:'Stock watched daily, reorders suggested, deliveries captured from a phone photo, suppliers chased automatically.',w:['COO','Store keeper','Logistics'],l:[['Stock monitoring & reorder','3–4 wks'],['Delivery note & GRN capture','2–3 wks'],['Supplier follow-ups','2–3 wks'],['Stock-take assistant','2–3 wks']],f:['Daily stock levels read from your system','Items below reorder point found','Purchase requisition drafted','Store manager approves','Supplier receives the order'],tg:['input','rule','AI','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'People & HR',t:'People & HR',p:'Recruitment admin, onboarding, leave and statutory payroll checks, and answers to the questions staff ask every week.',w:['HR manager','Line managers','Payroll'],l:[['Payroll statutory calculations','3–4 wks'],['New-hire onboarding','2–3 wks'],['Leave & HR requests','2–3 wks'],['Staff policy assistant','2–3 wks']],f:['Offer accepted in the HR system','Contract and welcome pack prepared','Accounts requested from IT','HR checks the pack','Day-one schedule sent to the new hire'],tg:['input','AI','rule','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'Leadership',t:'Leadership & reporting',p:'KPI packs, management accounts and board reports that assemble themselves from your systems, with plain-language commentary.',w:['CEO','Board','Department heads'],l:[['Automated management reporting','3–5 wks'],['Morning KPI pack','2–3 wks'],['Budget variance alerts','2–3 wks'],['Board pack drafting','3–4 wks']],f:['Data pulled from finance, sales and ops','Figures checked against last month','Commentary drafted in plain English','Finance lead reviews','Pack lands in your inbox at 07:00'],tg:['input','rule','AI','you approve','done'],pr:'KES 120,000 / 20,000'},
{k:'Compliance & IT',t:'Compliance, risk & IT',p:'Statutory calendars, data protection requests, audit trails, ticket triage and access requests, run as tracked workflows.',w:['Compliance officer','IT lead','DPO'],l:[['Statutory deadline guardian','2–3 wks'],['Data protection operations','3–5 wks'],['IT ticket triage','2–3 wks'],['Access request workflow','2–3 wks']],f:['Ticket or request arrives','AI classifies urgency and type','Routed by your rules','Sensitive access? Owner approves','Closed with a full audit record'],tg:['input','AI','rule','you approve','done'],pr:'KES 120,000 / 20,000'}];
let exi=0,exT;
function tabs(){$('#tabs').innerHTML=EX.map((e,i)=>`<button class="tab ${i==exi?'on':''}" data-i="${i}">${e.k}</button>`).join('');root.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{exi=+b.dataset.i;showEx()})}
function showEx(){tabs();const e=EX[exi];$('#exl').innerHTML=`<h3>${e.t}</h3><p>${e.p}</p><div class="who">${e.w.map(x=>`<span>${x}</span>`).join('')}</div><ul>${e.l.map(x=>`<li>${x[0]}<span>${x[1]}</span></li>`).join('')}</ul>`;$('#exname').textContent='Example: '+e.l[0][0];$('#exprice').textContent=e.pr;
 $('#flow').innerHTML=e.f.map((s,i)=>`<div class="step" id="st${i}"><i>${i+1}</i>${s}<span class="r tag ${e.tg[i]=='you approve'?'t-a':e.tg[i]=='done'?'t-ok':'t-w'}">${e.tg[i]}</span></div>`).join('');play()}
function play(){clearInterval(exT);let i=0;const n=EX[exi].f.length;const step=()=>{for(let j=0;j<n;j++){const s=$('#st'+j);s.className='step'+(j<i?' done':j==i?' act':'')}i++;if(i>n){clearInterval(exT);setTimeout(()=>{exi=(exi+1)%EX.length;if(inView)showEx()},2200)}};step();exT=setInterval(step,1100)}
let inView=false;new IntersectionObserver(e=>e.forEach(x=>{inView=x.isIntersecting;if(inView&&!exT)showEx()}),{threshold:.3}).observe($('#departments'));
$('#replay').onclick=play;showEx();
// calculator
const fmt=n=>Math.round(n).toLocaleString('en');
function calc(){const a=+s1.value,b=+s2.value,c=+s3.value,d=+s4.value;v1.textContent=a;v2.textContent=b;v3.textContent=fmt(c);v4.textContent=d;
 const base=a*b*4.33*(1+(d-1)*.04);const L=base*.25,M=base*.4,H=base*.55;
 animateNo($('#hrs'),M);lo.textContent=fmt(L)+' h';mid.textContent=fmt(M)+' h';hi.textContent=fmt(H)+' h';
 lo.innerHTML+=`<br><small style="color:var(--muted);font-size:12px">KES ${fmt(L*c)}</small>`;mid.innerHTML+=`<br><small style="color:var(--teal3);font-size:12px">KES ${fmt(M*c)}</small>`;hi.innerHTML+=`<br><small style="color:var(--muted);font-size:12px">KES ${fmt(H*c)}</small>`;
 const bars=[];for(let m=1;m<=12;m++)bars.push(Math.min(1,(m<3?.15*m:.3+(m-2)*.07)));$('#bars').innerHTML=bars.map((x,i)=>`<span title="Month ${i+1}" style="height:${x*100}%"></span>`).join('')}
let shown=0;function animateNo(el,to){const from=shown;const t0=performance.now();cancelAnimationFrame(el._r);const f=t=>{const p=Math.min(1,(t-t0)/500);shown=from+(to-from)*(1-Math.pow(1-p,3));el.innerHTML=fmt(shown)+' <small>hours</small>';if(p<1)el._r=requestAnimationFrame(f)};el._r=requestAnimationFrame(f)}
['s1','s2','s3','s4'].forEach(id=>$('#'+id).oninput=calc);calc();
// timeline
const TL=[['Discover','Free · 10 min','A ten-minute assessment ranks where automation would pay back first across your departments.',['Self-serve assessment','Preliminary report','Optional 20-minute call']],['Diagnose','1–2 weeks','We measure today’s baseline: volumes, time, errors, data quality and systems. Credited against your build.',['Process walk-through with your staff','Baseline for one agreed number','Fixed-scope quote']],['Design','1 week','We agree the workflow, who approves what, and the number we will report before anything is built.',['Before/after workflow maps','Approval matrix','Test set from your real examples']],['Build','2–6 weeks','Rules for money and compliance, AI for reading and language, every output checked and logged.',['Integrations, sandbox first','Tested against your examples','Staff training']],['Prove','4–8 weeks','The automation runs on real work with closer human review, measured against the baseline.',['Daily review of exceptions','Thresholds tuned with you','Go / no-go on the agreed number']],['Run','Ongoing','We monitor, maintain and improve it, and report monthly. A named engineer is accountable.',['Monitoring and incident response','Monthly report','Kill switch in your portal']]];
let tli=0;function tl(){$('#tl').innerHTML='<div class="tlfill" id="tlfill"></div>'+TL.map((t,i)=>`<button class="tls ${i==tli?'on':i<tli?'past':''}" data-i="${i}"><div class="n">0${i+1}</div><h3>${t[0]}</h3><p>${t[1]}</p></button>`).join('');$('#tlfill').style.width=(tli/(TL.length-1)*100*(5/6)+2)+'%';root.querySelectorAll('.tls').forEach(b=>b.onclick=()=>{tli=+b.dataset.i;tl()});const t=TL[tli];$('#tldet').innerHTML=`<div><p class="eyb">Stage ${tli+1} of 6 · ${t[1]}</p><h3 style="margin-top:8px">${t[0]}</h3><p>${t[2]}</p></div><ul>${t[3].map(x=>`<li>${x}</li>`).join('')}</ul>`}tl();
// quiz
const QZ=[{q:'How big is your organisation?',o:['1–20','21–100','101–500','500+']},{q:'Where does time go most?',o:['Finance paperwork','Customer enquiries','Stock & suppliers','HR & payroll','Reports for management','IT requests'],multi:true},{q:'What runs your work today?',o:['Paper','Excel','An accounting system','An ERP','Many disconnected tools']}];
const ans=[null,new Set(),null];
function quiz(){$('#quiz').innerHTML=QZ.map((q,i)=>`<div><h3>${i+1}. ${q.q}${q.multi?' <span style="color:var(--dim);font-weight:400">(pick any)</span>':''}</h3><div class="opts">${q.o.map(o=>`<button class="opt ${(q.multi?ans[i].has(o):ans[i]==o)?'on':''}" data-q="${i}" data-o="${o}">${o}</button>`).join('')}</div></div>`).join('');
 root.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const i=+b.dataset.q,o=b.dataset.o;if(QZ[i].multi){ans[i].has(o)?ans[i].delete(o):ans[i].add(o)}else ans[i]=o;quiz();rec()})}
function rec(){const s={'Finance':1,'Sales & service':1,'Operations':1,'People & HR':1,'Leadership & reporting':1,'IT & compliance':1,'Digital transformation':0};
 const map={'Finance paperwork':'Finance','Customer enquiries':'Sales & service','Stock & suppliers':'Operations','HR & payroll':'People & HR','Reports for management':'Leadership & reporting','IT requests':'IT & compliance'};
 ans[1].forEach(o=>s[map[o]]+=3);if(ans[2]=='Paper'||ans[2]=='Excel'||ans[2]=='Many disconnected tools')s['Digital transformation']+=4;if(ans[0]=='101–500'||ans[0]=='500+'){s['Leadership & reporting']+=1;s['IT & compliance']+=1}
 const why={'Finance':'Invoice capture, reconciliation and close','Sales & service':'Instant replies and quotes on every channel','Operations':'Stock alerts, POs and delivery capture','People & HR':'Onboarding, leave and payroll checks','Leadership & reporting':'KPI packs that build themselves','IT & compliance':'Ticket triage and statutory calendar','Digital transformation':'Move off paper or spreadsheets first'};
 const top=Object.entries(s).sort((a,b)=>b[1]-a[1]).slice(0,3);const answered=(ans[0]?1:0)+(ans[1].size?1:0)+(ans[2]?1:0);
 const FN={'Finance':['finance','payments'],'Sales & service':['sales','service'],'Operations':['inventory','procurement','operations'],'People & HR':['hr'],'Leadership & reporting':['reporting','admin'],'IT & compliance':['it','compliance'],'Digital transformation':['transformation']};
 const fns=[...new Set(top.flatMap(([k])=>FN[k]))].slice(0,8);const qs=new URLSearchParams();if(answered)qs.set('functions',fns.join(','));const go=$('#qgo');if(go)go.href='/assessment'+(answered?'?'+qs.toString():'');
 $('#rec').innerHTML=top.map(([k])=>`<li><div><b>${k}</b><small>${why[k]}</small></div></li>`).join('');$('#meter').style.width=(answered/3*100)+'%';$('#mtxt').textContent=answered<3?`${answered} of 3 answered. The ranking sharpens as you answer.`:'Ranking ready. The full assessment adds scoring, savings ranges and a plan.'}
quiz();rec();
// faq
const FQ=[['Do you only automate payments?','No. Elans covers 29 business functions: finance, sales and service, operations and supply chain, procurement, HR, reporting, compliance and IT. Payments are one of many.'],['Will AI make decisions about money on its own?','No. Money, tax and approvals run as fixed rules. Anything financial, irreversible or customer-facing waits for a person unless you choose otherwise for that action type.'],['Do we have to replace our systems?','Usually not. We connect to what you use: Microsoft 365, Google Workspace, accounting systems, ERPs, spreadsheets and messaging. Where a system is the real problem, we say so and quote that separately.'],['How long until something is running?','Most single workflows take 2–6 weeks to build, then a supervised Prove period of 4–8 weeks on real work.'],['What does it cost?','Single workflows start from KES 120,000 setup plus a monthly run fee from KES 20,000. Prices are indicative until confirmed in your written quote and exclude VAT.']];
$('#faqs').innerHTML=FQ.map(f=>`<div class="fq"><button aria-expanded="false">${f[0]}<span>+</span></button><div class="fa"><p>${f[1]}</p></div></div>`).join('');
root.querySelectorAll('.fq button').forEach(b=>b.onclick=()=>{const q=b.parentElement,a=q.querySelector('.fa');const o=q.classList.toggle('open');b.setAttribute('aria-expanded',o);a.style.maxHeight=o?a.scrollHeight+'px':0});
// reveal
const io=new IntersectionObserver(e=>e.forEach(x=>x.isIntersecting&&x.target.classList.add('in')),{threshold:.12});root.querySelectorAll('.reveal').forEach(r=>io.observe(r));

  return () => {
    timers.forEach((id) => window.clearTimeout(id));
    intervals.forEach((id) => window.clearInterval(id));
    frames.forEach((id) => window.cancelAnimationFrame(id));
    observers.forEach((o) => o.disconnect());
  };
}
