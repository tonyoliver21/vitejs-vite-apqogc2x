import { useState, useMemo, useEffect, useRef } from "react";
import { loadState, saveState, subscribeToChanges } from './db';
import {
  Plus, Trash2, AlertTriangle, Edit2, X, Users, TrendingUp,
  Save, Calendar, ChevronLeft, ChevronRight, ChevronDown, Settings,
  Briefcase, Clock, Tag, Search, UserCheck, Plane, Sun, BookOpen
} from "lucide-react";
import {
  format, parseISO, addDays, addWeeks, addMonths,
  startOfWeek, startOfMonth, endOfMonth,
  eachDayOfInterval, isWeekend, isWithinInterval
} from "date-fns";

const LOCATIONS=["London","Madrid","Kuala Lumpur","Mumbai","Johannesburg","Nearshore","Offshore","Other"];
const P_ST=["Active","Pending Start","On Leave","Offboarding"];
const J_ST=["Active","Pipeline","On Hold","Complete"];
const L_TYPES=["Holiday","Sick","Training","Other"];
const M_ST=["Upcoming","On Track","At Risk","Complete","Missed"];
const initBrands=["Lancôme","YSL Beauty","Giorgio Armani Beauty","Kiehl's","Valentino Beauty","Prada Beauty","Mugler","Cross-Brand / Luxe Central"];
const initRoles=["Design — Senior","Design — Mid","Design — Junior","Art Direction","Motion / Video","Copywriting","Project Management","Production / Artworking","Strategy","Development"];

function buildSampleData(){
  const now=new Date();const d=off=>format(addDays(now,off),"yyyy-MM-dd");
  return{
    people:[
      {id:1,name:"Alex M.",role:"Design — Senior",location:"London",status:"Active",capacity:40,notes:"",leave:[{id:1,start:d(14),end:d(24),type:"Holiday",notes:"Summer break"}]},
      {id:2,name:"Sarah K.",role:"Design — Mid",location:"London",status:"Active",capacity:40,notes:"",leave:[{id:1,start:d(35),end:d(39),type:"Holiday",notes:"Family trip"}]},
      {id:3,name:"Jordan P.",role:"Art Direction",location:"London",status:"Active",capacity:40,notes:"",leave:[]},
      {id:4,name:"Priya R.",role:"Design — Mid",location:"Mumbai",status:"Active",capacity:40,notes:"",leave:[]},
      {id:5,name:"Marc D.",role:"Motion / Video",location:"Madrid",status:"Active",capacity:40,notes:"",leave:[{id:1,start:d(28),end:d(46),type:"Holiday",notes:"August break"}]},
      {id:6,name:"Laura T.",role:"Project Management",location:"London",status:"Active",capacity:40,notes:"",leave:[]},
      {id:7,name:"Nina F.",role:"Project Management",location:"Madrid",status:"Active",capacity:40,notes:"",leave:[{id:1,start:d(7),end:d(11),type:"Holiday",notes:""}]},
    ],
    jobs:[
      {id:1,jobNumber:"LLD-001",jobName:"Lancôme Holiday Campaign 2025",brand:"Lancôme",status:"Active",startDate:d(-21),endDate:d(98),pmId:6,pmEffortType:"percent",pmEffortValue:30,milestones:[{id:1,name:"Creative Brief Sign-off",date:d(-7),status:"Complete"},{id:2,name:"Design Concepts",date:d(21),status:"On Track"},{id:3,name:"Final Assets",date:d(63),status:"Upcoming"},{id:4,name:"Go-Live",date:d(84),status:"Upcoming"}],notes:""},
      {id:2,jobNumber:"LLD-002",jobName:"YSL Libre Campaign Refresh",brand:"YSL Beauty",status:"Active",startDate:d(-14),endDate:d(56),pmId:6,pmEffortType:"percent",pmEffortValue:25,milestones:[{id:1,name:"Mood Board Approval",date:d(-5),status:"Complete"},{id:2,name:"Final Delivery",date:d(42),status:"On Track"}],notes:""},
      {id:3,jobNumber:"LLD-003",jobName:"Armani Beauty FW25 Launch",brand:"Giorgio Armani Beauty",status:"Active",startDate:d(-7),endDate:d(112),pmId:7,pmEffortType:"hours",pmEffortValue:16,milestones:[{id:1,name:"Kick-off",date:d(-7),status:"Complete"},{id:2,name:"Go-Live",date:d(98),status:"Upcoming"}],notes:""},
      {id:4,jobNumber:"LLD-004",jobName:"Kiehl's Always-On Social",brand:"Kiehl's",status:"Active",startDate:d(-28),endDate:d(154),pmId:6,pmEffortType:"percent",pmEffortValue:20,milestones:[],notes:""},
      {id:5,jobNumber:"LLD-005",jobName:"Prada Paradoxe Digital Assets",brand:"Prada Beauty",status:"Pipeline",startDate:d(7),endDate:d(49),pmId:7,pmEffortType:"hours",pmEffortValue:8,milestones:[],notes:""},
    ],
    allocs:[
      {id:1,personId:1,jobId:1,effortType:"percent",effortValue:60,startDate:d(-21),endDate:d(63)},
      {id:2,personId:1,jobId:2,effortType:"percent",effortValue:30,startDate:d(-14),endDate:d(42)},
      {id:3,personId:2,jobId:4,effortType:"hours",effortValue:32,startDate:d(-28),endDate:d(154)},
      {id:4,personId:3,jobId:2,effortType:"percent",effortValue:50,startDate:d(-14),endDate:d(56)},
      {id:5,personId:3,jobId:5,effortType:"hours",effortValue:16,startDate:d(7),endDate:d(49)},
      {id:6,personId:4,jobId:3,effortType:"percent",effortValue:100,startDate:d(-7),endDate:d(112)},
      {id:7,personId:5,jobId:1,effortType:"percent",effortValue:40,startDate:d(-14),endDate:d(84)},
      {id:8,personId:5,jobId:3,effortType:"hours",effortValue:8,startDate:d(-7),endDate:d(63)},
    ],
  };
}
const sample=buildSampleData();

const defaultPubHols={
  London:[{date:"2025-01-01",name:"New Year's Day"},{date:"2025-04-18",name:"Good Friday"},{date:"2025-04-21",name:"Easter Monday"},{date:"2025-05-05",name:"Early May Bank Holiday"},{date:"2025-05-26",name:"Spring Bank Holiday"},{date:"2025-08-25",name:"Summer Bank Holiday"},{date:"2025-12-25",name:"Christmas Day"},{date:"2025-12-26",name:"Boxing Day"}],
  Madrid:[{date:"2025-01-01",name:"Año Nuevo"},{date:"2025-01-06",name:"Epifanía"},{date:"2025-04-18",name:"Viernes Santo"},{date:"2025-05-01",name:"Fiesta del Trabajo"},{date:"2025-08-15",name:"Asunción"},{date:"2025-10-12",name:"Fiesta Nacional"},{date:"2025-11-01",name:"Todos los Santos"},{date:"2025-12-06",name:"Día de la Constitución"},{date:"2025-12-08",name:"Inmaculada Concepción"},{date:"2025-12-25",name:"Navidad"}],
  "Kuala Lumpur":[{date:"2025-01-01",name:"New Year"},{date:"2025-01-11",name:"Thaipusam"},{date:"2025-01-29",name:"Chinese New Year"},{date:"2025-01-30",name:"Chinese New Year"},{date:"2025-03-27",name:"Nuzul Al-Quran"},{date:"2025-03-31",name:"Hari Raya Aidilfitri"},{date:"2025-04-01",name:"Hari Raya Aidilfitri"},{date:"2025-05-01",name:"Labour Day"},{date:"2025-05-12",name:"Vesak Day"},{date:"2025-06-02",name:"Agong Birthday"},{date:"2025-06-07",name:"Hari Raya Haji"},{date:"2025-06-27",name:"Awal Muharram"},{date:"2025-09-05",name:"Mawlid"},{date:"2025-09-16",name:"Malaysia Day"},{date:"2025-10-20",name:"Deepavali"},{date:"2025-12-25",name:"Christmas"}],
  Mumbai:[{date:"2025-01-26",name:"Republic Day"},{date:"2025-03-14",name:"Holi"},{date:"2025-03-31",name:"Eid ul-Fitr"},{date:"2025-04-18",name:"Good Friday"},{date:"2025-05-12",name:"Buddha Purnima"},{date:"2025-06-07",name:"Eid ul-Adha"},{date:"2025-08-15",name:"Independence Day"},{date:"2025-08-16",name:"Janmashtami"},{date:"2025-10-02",name:"Gandhi Jayanti"},{date:"2025-10-02",name:"Dussehra"},{date:"2025-10-20",name:"Diwali"},{date:"2025-11-05",name:"Guru Nanak Jayanti"},{date:"2025-12-25",name:"Christmas"}],
  Johannesburg:[{date:"2025-01-01",name:"New Year's Day"},{date:"2025-03-21",name:"Human Rights Day"},{date:"2025-04-18",name:"Good Friday"},{date:"2025-04-21",name:"Family Day"},{date:"2025-04-27",name:"Freedom Day"},{date:"2025-05-01",name:"Workers' Day"},{date:"2025-06-16",name:"Youth Day"},{date:"2025-08-09",name:"National Women's Day"},{date:"2025-09-24",name:"Heritage Day"},{date:"2025-12-16",name:"Day of Reconciliation"},{date:"2025-12-25",name:"Christmas Day"},{date:"2025-12-26",name:"Day of Goodwill"}],
};

/* ── Date Utilities ── */
function safeDate(s){if(!s)return null;try{return typeof s==="string"?parseISO(s):s;}catch{return null;}}
function getWD(sS,eS){const s=safeDate(sS),e=safeDate(eS);if(!s||!e||s>e)return[];try{return eachDayOfInterval({start:s,end:e}).filter(d=>!isWeekend(d));}catch{return[];}}
function inLeave(d,leave){if(!leave?.length)return false;return leave.some(l=>{const ls=safeDate(l.start),le=safeDate(l.end);if(!ls||!le)return false;try{return isWithinInterval(d,{start:ls,end:le});}catch{return false;}});}
function overlapDays(aS,aE,pS,pE){const as=safeDate(aS),ae=safeDate(aE),ps=safeDate(pS),pe=safeDate(pE);if(!ps||!pe)return 0;if(!as||!ae)return getWD(pS,pE).length;const os=as>ps?as:ps;const oe=ae<pe?ae:pe;if(os>oe)return 0;return getWD(os,oe).length;}

function calcUtil(person,pS,pE,allocsList,jobsList,holidays){
  const wd=getWD(pS,pE);const total=wd.length;
  if(!total)return{util:0,avail:0,leave:0,hol:0,total:0,allocH:0,availH:0,full:false};
  const lv=wd.filter(d=>inLeave(d,person.leave)).length;
  const noLv=wd.filter(d=>!inLeave(d,person.leave));
  const lh=holidays[person.location]||[];
  const hd=noLv.filter(d=>{const ds=format(d,"yyyy-MM-dd");return lh.some(h=>h.date===ds);}).length;
  const av=total-lv-hd;
  if(av<=0)return{util:0,avail:0,leave:lv,hol:hd,total,allocH:0,availH:0,full:true};
  const hpd=person.capacity/5;const availH=Math.round(av*hpd*10)/10;let allocH=0;
  allocsList.filter(a=>a.personId===person.id).forEach(a=>{const od=overlapDays(a.startDate,a.endDate,pS,pE);if(od>0){const wh=a.effortType==="percent"?(a.effortValue/100)*person.capacity:a.effortValue;allocH+=(wh/5)*od;}});
  jobsList.filter(j=>j.pmId===person.id&&j.pmEffortValue>0).forEach(j=>{const od=overlapDays(j.startDate,j.endDate,pS,pE);if(od>0){const wh=j.pmEffortType==="percent"?(j.pmEffortValue/100)*person.capacity:j.pmEffortValue;allocH+=(wh/5)*od;}});
  allocH=Math.round(allocH*10)/10;
  return{util:availH>0?Math.round((allocH/availH)*100):0,avail:av,leave:lv,hol:hd,total,allocH,availH,full:false};
}

/* ── Design System ── */
const uc=v=>{if(v>100)return{bg:"bg-red-100",tx:"text-red-600"};if(v>=80)return{bg:"bg-emerald-100",tx:"text-emerald-700"};if(v>=50)return{bg:"bg-amber-100",tx:"text-amber-700"};return{bg:"bg-orange-50",tx:"text-orange-500"};};
function UBadge({v}){const c=uc(v);return<span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold tracking-tight ${c.bg} ${c.tx}`}>{v}%</span>;}
function SBadge({s}){const m={Active:"bg-emerald-50 text-emerald-600","Pending Start":"bg-sky-50 text-sky-600","On Leave":"bg-violet-50 text-violet-600",Offboarding:"bg-red-50 text-red-500",Pipeline:"bg-sky-50 text-sky-600","On Hold":"bg-amber-50 text-amber-600",Complete:"bg-gray-100 text-gray-500"};return<span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium tracking-tight ${m[s]||"bg-gray-100 text-gray-500"}`}>{s}</span>;}
function MBadge({s}){const m={Complete:"bg-emerald-50 text-emerald-600","On Track":"bg-emerald-50 text-emerald-600",Upcoming:"bg-gray-100 text-gray-500","At Risk":"bg-amber-50 text-amber-600",Missed:"bg-red-50 text-red-500"};return<span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${m[s]||"bg-gray-100 text-gray-500"}`}>{s}</span>;}
function Pill({children,active,onClick}){return<button onClick={onClick} className={`px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 ${active?"bg-gray-900 text-white shadow-sm":"text-gray-500 hover:text-gray-700 hover:bg-gray-100"}`}>{children}</button>;}
function MiniPill({children,active,onClick}){return<button onClick={onClick} className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all duration-200 ${active?"bg-gray-900 text-white":"text-gray-500 hover:text-gray-700 hover:bg-gray-100"}`}>{children}</button>;}
function Card({children,className="",onClick}){return<div className={`bg-white rounded-2xl shadow-sm border border-gray-100 ${className}`} onClick={onClick}>{children}</div>;}
function Modal({title,onClose,children,wide}){return(<div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}><div className="absolute inset-0 bg-black/30 backdrop-blur-sm"/><div className={`relative bg-white rounded-2xl shadow-2xl ${wide?"max-w-2xl":"max-w-lg"} w-full max-h-screen overflow-y-auto`} onClick={e=>e.stopPropagation()}><div className="sticky top-0 bg-white/80 backdrop-blur-xl z-10 px-6 pt-6 pb-4 border-b border-gray-100"><div className="flex justify-between items-center"><h3 className="text-lg font-semibold text-gray-900 tracking-tight">{title}</h3><button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 transition"><X size={16} className="text-gray-500"/></button></div></div><div className="px-6 py-5">{children}</div></div></div>);}
const inp="w-full bg-gray-50 border-0 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition text-gray-900";
function FI({label,children}){return<div><label className="block text-xs font-medium text-gray-500 mb-1.5 tracking-wide uppercase">{label}</label>{children}</div>;}

function genPeriods(g,offset){
  const ps=[],today=new Date();
  if(g==="day"){let c=addWeeks(startOfWeek(today,{weekStartsOn:1}),offset);for(let i=0;i<14;i++){const dd=addDays(c,i);if(!isWeekend(dd)){const ds=format(dd,"yyyy-MM-dd");ps.push({key:ds,start:ds,end:ds,label:format(dd,"EEE"),sub:format(dd,"d MMM")});}}}
  else if(g==="week"){let c=addWeeks(startOfWeek(today,{weekStartsOn:1}),offset*8);for(let i=0;i<8;i++){const ws=addWeeks(c,i);const we=addDays(ws,4);ps.push({key:format(ws,"yyyy-MM-dd"),start:format(ws,"yyyy-MM-dd"),end:format(we,"yyyy-MM-dd"),label:`W${i+1+offset*8}`,sub:`${format(ws,"d MMM")}–${format(we,"d MMM")}`});}}
  else{let c=addMonths(startOfMonth(today),offset*6);for(let i=0;i<6;i++){const m=addMonths(c,i);const me=endOfMonth(m);ps.push({key:format(m,"yyyy-MM-dd"),start:format(m,"yyyy-MM-dd"),end:format(me,"yyyy-MM-dd"),label:format(m,"MMM"),sub:format(m,"yyyy")});}}
  return ps;
}

function getCurrentWeekRange(){const now=new Date();const ws=startOfWeek(now,{weekStartsOn:1});const we=addDays(ws,4);return{start:format(ws,"yyyy-MM-dd"),end:format(we,"yyyy-MM-dd")};}

/* ── List Manager ── */
function ListManager({title,icon,items,setItems,inUseCheck,inUseLabel,onClose}){
  const[nv,setNv]=useState("");const[ei,setEi]=useState(-1);const[ev,setEv]=useState("");
  return(<Modal title={title} onClose={onClose}><div className="space-y-1 mb-5 max-h-80 overflow-y-auto">{items.length===0&&<p className="text-sm text-gray-400 text-center py-6">No items.</p>}{items.map((item,i)=>{const used=inUseCheck(item);return(<div key={i} className="flex items-center gap-3 group p-3 rounded-xl hover:bg-gray-50 transition">{ei===i?(<><input className="flex-1 bg-gray-50 border-0 rounded-xl px-4 py-2.5 text-sm ring-2 ring-blue-500 outline-none" value={ev} autoFocus onChange={e=>setEv(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&ev.trim()){const nr=[...items];nr[i]=ev.trim();setItems(nr);setEi(-1);}if(e.key==="Escape")setEi(-1);}}/><button onClick={()=>{if(ev.trim()){const nr=[...items];nr[i]=ev.trim();setItems(nr);}setEi(-1);}} className="text-emerald-500"><Save size={16}/></button><button onClick={()=>setEi(-1)} className="text-gray-400"><X size={16}/></button></>):(<><span className="text-gray-300">{icon}</span><span className="flex-1 text-sm font-medium text-gray-800">{item}</span>{used>0&&<span className="text-xs text-gray-400 font-medium">{used}</span>}<button onClick={()=>{setEi(i);setEv(item);}} className="text-gray-300 hover:text-blue-500 opacity-0 group-hover:opacity-100 transition"><Edit2 size={15}/></button><button onClick={()=>{if(used===0)setItems(items.filter((_,j)=>j!==i));}} className={`opacity-0 group-hover:opacity-100 transition ${used>0?"text-gray-200 cursor-not-allowed":"text-gray-300 hover:text-red-500"}`}><Trash2 size={15}/></button></>)}</div>);})}</div><div className="flex gap-2"><input className="flex-1 bg-gray-50 border-0 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 transition" placeholder="Add new..." value={nv} onChange={e=>setNv(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&nv.trim()&&!items.includes(nv.trim())){setItems([...items,nv.trim()]);setNv("");}}}/><button onClick={()=>{if(nv.trim()&&!items.includes(nv.trim())){setItems([...items,nv.trim()]);setNv("");}}} className="px-5 py-2.5 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition flex items-center gap-1.5"><Plus size={15}/>Add</button></div></Modal>);
}

/* ── Leave Manager ── */
function LeaveManager({person,onSave,onClose}){
  const[items,setItems]=useState(person.leave||[]);const nid=()=>Math.max(0,...items.map(x=>x.id),0)+1;
  const[adding,setAdding]=useState(false);const[form,setForm]=useState({start:"",end:"",type:"Holiday",notes:""});
  const add=()=>{if(form.start&&form.end){setItems(p=>[...p,{id:nid(),...form}]);setForm({start:"",end:"",type:"Holiday",notes:""});setAdding(false);}};
  const colors={Holiday:"bg-sky-50 border-sky-100 text-sky-700",Sick:"bg-red-50 border-red-100 text-red-600",Training:"bg-violet-50 border-violet-100 text-violet-700",Other:"bg-gray-50 border-gray-100 text-gray-600"};
  const icons={Holiday:<Sun size={14}/>,Sick:<Plus size={14}/>,Training:<BookOpen size={14}/>,Other:<Calendar size={14}/>};
  return(
    <Modal title={`Leave — ${person.name}`} onClose={onClose}>
      <div className="space-y-2.5 mb-5 max-h-64 overflow-y-auto">{items.length===0&&!adding&&<p className="text-sm text-gray-400 text-center py-6">No leave booked</p>}{items.map(l=>(<div key={l.id} className={`flex items-center gap-3 p-4 rounded-xl border ${colors[l.type]||colors.Other}`}><span className="opacity-60">{icons[l.type]||icons.Other}</span><div className="flex-1 min-w-0"><div className="text-xs font-semibold">{l.type}</div><div className="text-xs opacity-80 mt-0.5">{l.start} → {l.end}{l.notes&&` · ${l.notes}`}</div><div className="text-xs opacity-50 mt-0.5">{getWD(l.start,l.end).length} working days</div></div><button onClick={()=>setItems(p=>p.filter(x=>x.id!==l.id))} className="opacity-30 hover:opacity-100 transition"><Trash2 size={15}/></button></div>))}</div>
      {adding?(<div className="p-4 bg-gray-50 rounded-2xl space-y-3"><div className="grid grid-cols-2 gap-3"><div><label className="block text-xs font-medium text-gray-500 mb-1.5">Start</label><input type="date" className={inp} value={form.start} onChange={e=>setForm(p=>({...p,start:e.target.value}))}/></div><div><label className="block text-xs font-medium text-gray-500 mb-1.5">End</label><input type="date" className={inp} value={form.end} onChange={e=>setForm(p=>({...p,end:e.target.value}))}/></div></div><div className="grid grid-cols-2 gap-3"><div><label className="block text-xs font-medium text-gray-500 mb-1.5">Type</label><select className={inp} value={form.type} onChange={e=>setForm(p=>({...p,type:e.target.value}))}>{L_TYPES.map(t=><option key={t}>{t}</option>)}</select></div><div><label className="block text-xs font-medium text-gray-500 mb-1.5">Notes</label><input className={inp} value={form.notes} onChange={e=>setForm(p=>({...p,notes:e.target.value}))}/></div></div>{form.start&&form.end&&<div className="text-xs text-gray-500">{getWD(form.start,form.end).length} working days</div>}<div className="flex gap-2 pt-1"><button onClick={add} className="px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition">Add</button><button onClick={()=>setAdding(false)} className="px-4 py-2 text-sm text-gray-500">Cancel</button></div></div>):(<button onClick={()=>setAdding(true)} className="flex items-center gap-2 text-sm font-medium text-blue-500 hover:text-blue-600 transition"><Plus size={16}/>Add Leave</button>)}
      <div className="flex justify-end mt-5 pt-4 border-t border-gray-100"><button onClick={()=>{onSave(items);onClose();}} className="px-6 py-2.5 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition">Save</button></div>
    </Modal>
  );
}

/* ── Public Holidays Manager ── */
function HolidayManager({holidays,setHolidays,onClose}){
  const vl=LOCATIONS.filter(l=>l!=="Nearshore"&&l!=="Offshore"&&l!=="Other");
  const[loc,setLoc]=useState(vl[0]);const[nd,setNd]=useState("");const[nn,setNn]=useState("");const list=holidays[loc]||[];
  return(<Modal title="Public Holidays" onClose={onClose}><div className="flex gap-1.5 mb-5 flex-wrap">{vl.map(l=><MiniPill key={l} active={loc===l} onClick={()=>setLoc(l)}>{l}</MiniPill>)}</div><div className="space-y-1 mb-5 max-h-56 overflow-y-auto">{list.length===0&&<p className="text-sm text-gray-400 text-center py-4">No holidays</p>}{list.map(h=>(<div key={h.date} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 group transition"><Sun size={13} className="text-amber-400"/><span className="text-xs font-mono text-gray-400 w-24">{h.date}</span><span className="flex-1 text-sm text-gray-700">{h.name}</span><button onClick={()=>setHolidays({...holidays,[loc]:list.filter(x=>x.date!==h.date)})} className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"><Trash2 size={14}/></button></div>))}</div><div className="flex gap-2 items-end"><div><label className="block text-xs font-medium text-gray-500 mb-1.5">Date</label><input type="date" className="bg-gray-50 border-0 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500" value={nd} onChange={e=>setNd(e.target.value)}/></div><div className="flex-1"><label className="block text-xs font-medium text-gray-500 mb-1.5">Name</label><input className="w-full bg-gray-50 border-0 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500" value={nn} onChange={e=>setNn(e.target.value)} placeholder="Holiday name"/></div><button onClick={()=>{if(nd&&nn.trim()){setHolidays({...holidays,[loc]:[...(holidays[loc]||[]),{date:nd,name:nn.trim()}].sort((a,b)=>a.date.localeCompare(b.date))});setNd("");setNn("");}}} className="px-4 py-2.5 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition flex items-center gap-1.5 h-10"><Plus size={15}/>Add</button></div></Modal>);
}

/* ── Person Form ── */
function PersonForm({title,initial,roles,onSave,onClose}){
  const def={name:"",role:roles[0]||"",location:LOCATIONS[0],status:P_ST[0],capacity:40,notes:"",leave:[]};
  const[f,setF]=useState(initial?{...initial}:def);const u=(k,v)=>setF(p=>({...p,[k]:v}));
  return(<Modal title={title} onClose={onClose}><div className="space-y-4"><FI label="Name"><input className={inp} value={f.name} onChange={e=>u("name",e.target.value)}/></FI><div className="grid grid-cols-2 gap-3"><FI label="Role"><select className={inp} value={f.role} onChange={e=>u("role",e.target.value)}>{roles.map(r=><option key={r}>{r}</option>)}</select></FI><FI label="Location"><select className={inp} value={f.location} onChange={e=>u("location",e.target.value)}>{LOCATIONS.map(l=><option key={l}>{l}</option>)}</select></FI></div><div className="grid grid-cols-2 gap-3"><FI label="Status"><select className={inp} value={f.status} onChange={e=>u("status",e.target.value)}>{P_ST.map(s=><option key={s}>{s}</option>)}</select></FI><FI label="Weekly Capacity (hrs)"><input type="number" className={inp} value={f.capacity} onChange={e=>u("capacity",Number(e.target.value)||0)}/></FI></div><FI label="Notes"><textarea className={`${inp} resize-none`} rows={2} value={f.notes} onChange={e=>u("notes",e.target.value)}/></FI></div><div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100"><button onClick={onClose} className="px-5 py-2.5 text-sm text-gray-500 font-medium">Cancel</button><button onClick={()=>{if(f.name.trim()){onSave(f);onClose();}}} className="px-6 py-2.5 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition">{initial?"Save":"Add Person"}</button></div></Modal>);
}

/* ── Job Form ── */
function JobForm({title,initial,brands,people,onSave,onClose}){
  const def={jobNumber:"",jobName:"",brand:brands[0]||"",status:J_ST[0],startDate:"",endDate:"",pmId:"",pmEffortType:"percent",pmEffortValue:0,milestones:[],notes:""};
  const[f,setF]=useState(initial?{...initial,pmId:initial.pmId||"",milestones:[...(initial.milestones||[])]}:def);const u=(k,v)=>setF(p=>({...p,[k]:v}));
  const addMs=()=>{const id=Math.max(0,...f.milestones.map(m=>m.id),0)+1;u("milestones",[...f.milestones,{id,name:"",date:"",status:"Upcoming"}]);};
  const updMs=(id,k,v)=>u("milestones",f.milestones.map(m=>m.id===id?{...m,[k]:v}:m));
  return(
    <Modal title={title} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3"><FI label="Job Number"><input className={inp} value={f.jobNumber} onChange={e=>u("jobNumber",e.target.value)}/></FI><FI label="Brand"><select className={inp} value={f.brand} onChange={e=>u("brand",e.target.value)}>{brands.map(b=><option key={b}>{b}</option>)}</select></FI><FI label="Status"><select className={inp} value={f.status} onChange={e=>u("status",e.target.value)}>{J_ST.map(s=><option key={s}>{s}</option>)}</select></FI></div>
        <FI label="Job Name"><input className={inp} value={f.jobName} onChange={e=>u("jobName",e.target.value)}/></FI>
        <div className="grid grid-cols-2 gap-3"><FI label="Start Date"><input type="date" className={inp} value={f.startDate} onChange={e=>u("startDate",e.target.value)}/></FI><FI label="End Date"><input type="date" className={inp} value={f.endDate} onChange={e=>u("endDate",e.target.value)}/></FI></div>
        {f.startDate&&f.endDate&&<div className="text-xs text-gray-400 font-medium">{getWD(f.startDate,f.endDate).length} working days</div>}
        <div className="pt-3 border-t border-gray-100"><label className="block text-xs font-semibold text-gray-700 mb-3 tracking-wide uppercase flex items-center gap-2"><UserCheck size={14}/>Project Manager</label><select className={inp} value={f.pmId} onChange={e=>u("pmId",e.target.value)}><option value="">No PM assigned</option>{people.filter(p=>p.status==="Active").map(p=><option key={p.id} value={p.id}>{p.name} — {p.role}</option>)}</select>{f.pmId&&<div className="flex items-center gap-3 mt-3"><div className="flex bg-gray-100 rounded-full p-0.5"><MiniPill active={f.pmEffortType==="percent"} onClick={()=>u("pmEffortType","percent")}>%</MiniPill><MiniPill active={f.pmEffortType==="hours"} onClick={()=>u("pmEffortType","hours")}>Hrs/wk</MiniPill></div><input type="number" className="w-20 bg-gray-50 border-0 rounded-xl px-3 py-2 text-sm text-center outline-none focus:ring-2 focus:ring-blue-500" value={f.pmEffortValue} onChange={e=>u("pmEffortValue",Math.max(0,Number(e.target.value)||0))}/></div>}</div>
        <div className="pt-3 border-t border-gray-100"><label className="block text-xs font-semibold text-gray-700 mb-3 tracking-wide uppercase">Milestones</label><div className="space-y-2">{f.milestones.map(m=>(<div key={m.id} className="flex items-center gap-2 bg-gray-50 rounded-xl p-2.5"><input className="flex-1 bg-white border-0 rounded-lg px-3 py-2 text-sm shadow-sm ring-1 ring-gray-200 outline-none focus:ring-2 focus:ring-blue-500" placeholder="Name" value={m.name} onChange={e=>updMs(m.id,"name",e.target.value)}/><input type="date" className="bg-white border-0 rounded-lg px-3 py-2 text-sm shadow-sm ring-1 ring-gray-200 outline-none focus:ring-2 focus:ring-blue-500" value={m.date} onChange={e=>updMs(m.id,"date",e.target.value)}/><select className="bg-white border-0 rounded-lg px-2 py-2 text-xs shadow-sm ring-1 ring-gray-200 outline-none focus:ring-2 focus:ring-blue-500" value={m.status} onChange={e=>updMs(m.id,"status",e.target.value)}>{M_ST.map(s=><option key={s}>{s}</option>)}</select><button onClick={()=>u("milestones",f.milestones.filter(x=>x.id!==m.id))} className="text-gray-300 hover:text-red-500 transition"><Trash2 size={14}/></button></div>))}</div><button onClick={addMs} className="flex items-center gap-1.5 text-sm font-medium text-blue-500 hover:text-blue-600 mt-2 transition"><Plus size={15}/>Add Milestone</button></div>
        <FI label="Notes"><textarea className={`${inp} resize-none`} rows={2} value={f.notes} onChange={e=>u("notes",e.target.value)}/></FI>
      </div>
      <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100"><button onClick={onClose} className="px-5 py-2.5 text-sm text-gray-500 font-medium">Cancel</button><button onClick={()=>{if(f.jobNumber.trim()&&f.jobName.trim()){onSave({...f,pmId:f.pmId?Number(f.pmId):null});onClose();}}} className="px-6 py-2.5 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition">{initial?"Save":"Add Job"}</button></div>
    </Modal>
  );
}

/* ── Allocation Form ── */
function AllocForm({jobId,initial,people,allocs,jobs,getPersonUtil,onSave,onClose}){
  const job=jobs.find(j=>j.id===jobId);
  const def={personId:"",effortType:"percent",effortValue:0,startDate:job?.startDate||"",endDate:job?.endDate||""};
  const[f,setF]=useState(initial?{personId:initial.personId,effortType:initial.effortType,effortValue:initial.effortValue,startDate:initial.startDate||"",endDate:initial.endDate||""}:def);
  const assigned=allocs.filter(a=>a.jobId===jobId&&(!initial||a.id!==initial.id)).map(a=>a.personId);
  const available=people.filter(p=>p.status==="Active"&&!assigned.includes(p.id)&&p.id!==(job?.pmId||null));
  const person=people.find(p=>p.id===Number(f.personId));
  return(
    <Modal title={initial?"Edit Assignment":"Assign Resource"} onClose={onClose}>
      <div className="space-y-4">
        <FI label="Person">{initial?<div className="px-4 py-2.5 bg-gray-50 rounded-xl text-sm text-gray-700 font-medium">{person?.name} — {person?.role}</div>:<select className={inp} value={f.personId} onChange={e=>setF(p=>({...p,personId:e.target.value}))}><option value="">Select person...</option>{available.map(p=><option key={p.id} value={p.id}>{p.name} — {p.role} ({getPersonUtil(p.id)}%)</option>)}</select>}</FI>
        <div className="grid grid-cols-2 gap-3"><FI label="Start Date"><input type="date" className={inp} value={f.startDate} onChange={e=>setF(p=>({...p,startDate:e.target.value}))}/></FI><FI label="End Date"><input type="date" className={inp} value={f.endDate} onChange={e=>setF(p=>({...p,endDate:e.target.value}))}/></FI></div>
        <FI label="Effort"><div className="flex items-center gap-3"><div className="flex bg-gray-100 rounded-full p-0.5"><MiniPill active={f.effortType==="percent"} onClick={()=>setF(p=>({...p,effortType:"percent"}))}>%</MiniPill><MiniPill active={f.effortType==="hours"} onClick={()=>setF(p=>({...p,effortType:"hours"}))}>Hrs/wk</MiniPill></div><input type="number" className="w-24 bg-gray-50 border-0 rounded-xl px-3 py-2.5 text-sm text-center outline-none focus:ring-2 focus:ring-blue-500" value={f.effortValue} onChange={e=>setF(p=>({...p,effortValue:Math.max(0,Number(e.target.value)||0)}))}/><span className="text-xs text-gray-400">{f.effortType==="percent"?"of capacity":"hrs/week"}</span></div></FI>
      </div>
      <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100"><button onClick={onClose} className="px-5 py-2.5 text-sm text-gray-500 font-medium">Cancel</button><button onClick={()=>{if(f.personId&&f.effortValue>0){onSave({personId:Number(f.personId),jobId,effortType:f.effortType,effortValue:f.effortValue,startDate:f.startDate,endDate:f.endDate});onClose();}}} className="px-6 py-2.5 bg-blue-500 text-white text-sm font-medium rounded-xl hover:bg-blue-600 transition">{initial?"Save":"Assign"}</button></div>
    </Modal>
  );
}

/* ══════════ MAIN ══════════ */
export default function App(){
  const[brands,setBrands]=useState(initBrands);const[roles,setRoles]=useState(initRoles);
  const[people,setPeople]=useState(sample.people);const[jobs,setJobs]=useState(sample.jobs);
  const[allocs,setAllocs]=useState(sample.allocs);const[pubHols,setPubHols]=useState(defaultPubHols);
  const[view,setView]=useState("people");const[showRoles,setShowRoles]=useState(false);
  const[showBrands,setShowBrands]=useState(false);const[showHols,setShowHols]=useState(false);
  const[personModal,setPersonModal]=useState(null);const[leaveModal,setLeaveModal]=useState(null);
  const[jobModal,setJobModal]=useState(null);const[allocModal,setAllocModal]=useState(null);
  const[expanded,setExpanded]=useState({});const[utilG,setUtilG]=useState("week");const[pOff,setPOff]=useState(0);
  const[utilFR,setUtilFR]=useState("All");const[utilFS,setUtilFS]=useState("");
  
// ══ DATABASE PERSISTENCE ══
const [loaded, setLoaded] = useState(false);
const saveTimeout = useRef<any>(null);

useEffect(() => {
  loadState().then(saved => {
    if (saved) {
      if (saved.people) setPeople(saved.people);
      if (saved.jobs) setJobs(saved.jobs);
      if (saved.allocs) setAllocs(saved.allocs);
      if (saved.brands) setBrands(saved.brands);
      if (saved.roles) setRoles(saved.roles);
      if (saved.pubHols) setPubHols(saved.pubHols);
    }
    setLoaded(true);
  });
  const channel = subscribeToChanges((data) => {
    if (data.people) setPeople(data.people);
    if (data.jobs) setJobs(data.jobs);
    if (data.allocs) setAllocs(data.allocs);
    if (data.brands) setBrands(data.brands);
    if (data.roles) setRoles(data.roles);
    if (data.pubHols) setPubHols(data.pubHols);
  });
  return () => { channel.unsubscribe(); };
}, []);

useEffect(() => {
  if (!loaded) return;
  if (saveTimeout.current) clearTimeout(saveTimeout.current);
  saveTimeout.current = setTimeout(() => {
    saveState({ people, jobs, allocs, brands, roles, pubHols });
  }, 1000);
}, [people, jobs, allocs, brands, roles, pubHols, loaded]);

// ══ END PERSISTENCE ══
  const nid=(a)=>Math.max(0,...a.map(x=>x.id))+1;const togExp=(id)=>setExpanded(p=>({...p,[id]:!p[id]}));

  // Time-aware utilisation for current week — used by stat cards AND people table
  const currentWeek = useMemo(() => getCurrentWeekRange(), []);

  const getPersonUtilNow = useMemo(() => {
    const cache = {};
    people.forEach(pe => {
      const r = calcUtil(pe, currentWeek.start, currentWeek.end, allocs, jobs, pubHols);
      cache[pe.id] = r.full ? 0 : r.util;
    });
    return (pid) => cache[pid] ?? 0;
  }, [people, allocs, jobs, pubHols, currentWeek]);

  const getPersonJobs = (pid) => {
    const aj = allocs.filter(al => al.personId === pid).map(al => ({ jobId: al.jobId, type: "resource", effortType: al.effortType, effortValue: al.effortValue, start: al.startDate, end: al.endDate }));
    const pj = jobs.filter(j => j.pmId === pid).map(j => ({ jobId: j.id, type: "pm", effortType: j.pmEffortType, effortValue: j.pmEffortValue, start: j.startDate, end: j.endDate }));
    return [...aj, ...pj];
  };

  const handleBrandsUpdate = nb => { const rn = {}; brands.forEach((o, i) => { if (nb[i] && nb[i] !== o) rn[o] = nb[i]; }); if (Object.keys(rn).length) setJobs(p => p.map(j => rn[j.brand] ? { ...j, brand: rn[j.brand] } : j)); setBrands(nb); };
  const handleRolesUpdate = nr => { const rn = {}; roles.forEach((o, i) => { if (nr[i] && nr[i] !== o) rn[o] = nr[i]; }); if (Object.keys(rn).length) setPeople(p => p.map(x => rn[x.role] ? { ...x, role: rn[x.role] } : x)); setRoles(nr); };
  const savePerson = f => { if (personModal?.id) setPeople(p => p.map(x => x.id === personModal.id ? { ...x, ...f, id: personModal.id } : x)); else setPeople(p => [...p, { ...f, id: nid(people), leave: [] }]); };
  const saveLeave = (pid, leave) => setPeople(p => p.map(x => x.id === pid ? { ...x, leave } : x));
  const delPerson = id => { setPeople(p => p.filter(x => x.id !== id)); setAllocs(a => a.filter(x => x.personId !== id)); setJobs(j => j.map(x => x.pmId === id ? { ...x, pmId: null, pmEffortValue: 0 } : x)); };
  const saveJob = f => { if (jobModal?.id) setJobs(p => p.map(x => x.id === jobModal.id ? { ...f, id: jobModal.id } : x)); else setJobs(p => [...p, { ...f, id: nid(jobs) }]); };
  const delJob = id => { setJobs(p => p.filter(x => x.id !== id)); setAllocs(a => a.filter(x => x.jobId !== id)); };
  const saveAlloc = f => { if (allocModal?.allocId) setAllocs(p => p.map(x => x.id === allocModal.allocId ? { ...f, id: allocModal.allocId } : x)); else setAllocs(p => [...p, { ...f, id: nid(allocs) }]); };
  const delAlloc = id => setAllocs(p => p.filter(x => x.id !== id));

  const periods = useMemo(() => genPeriods(utilG, pOff), [utilG, pOff]);
  const filteredPeople = useMemo(() => people.filter(p => { if (utilFR !== "All" && p.role !== utilFR) return false; if (utilFS && !p.name.toLowerCase().includes(utilFS.toLowerCase())) return false; return true; }), [people, utilFR, utilFS]);
  const utilData = useMemo(() => { const r = {}; filteredPeople.forEach(pe => { r[pe.id] = {}; periods.forEach(p => { r[pe.id][p.key] = calcUtil(pe, p.start, p.end, allocs, jobs, pubHols); }); }); return r; }, [filteredPeople, periods, allocs, jobs, pubHols, people]);

  // Stats — now fully time-aware using current week
  const stats = useMemo(() => {
    const activePeople = people.filter(p => p.status === "Active");
    const ap = activePeople.length;
    const aj = jobs.filter(j => j.status === "Active").length;
    const utils = activePeople.map(p => getPersonUtilNow(p.id));
    const over = utils.filter(u => u > 100).length;
    const under = utils.filter(u => u < 50).length;
    const avg = utils.length > 0 ? Math.round(utils.reduce((s, u) => s + u, 0) / utils.length) : 0;
    const tl = people.reduce((s, p) => s + (p.leave?.length || 0), 0);
    return { total: people.length, ap, aj, totalJobs: jobs.length, over, under, avg, tl };
  }, [people, jobs, getPersonUtilNow]);

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8"><h1 className="text-3xl font-bold text-gray-900 tracking-tight">Resource Tracker</h1><p className="text-base text-gray-400 mt-1 font-medium">L'Oréal Luxe Division</p></div>

        {/* Stats — now time-aware */}
        <div className="grid grid-cols-2 gap-4 mb-8 sm:grid-cols-5">
          <Card className="p-5"><div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">People</div><div className="text-3xl font-bold text-gray-900 tracking-tight">{stats.ap}</div><div className="text-xs text-gray-400 mt-1">{stats.total} total</div></Card>
          <Card className="p-5"><div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Jobs</div><div className="text-3xl font-bold text-gray-900 tracking-tight">{stats.aj}</div><div className="text-xs text-gray-400 mt-1">{stats.totalJobs} total</div></Card>
          <Card className="p-5"><div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Utilisation</div><div className="text-3xl font-bold text-gray-900 tracking-tight">{stats.avg}<span className="text-lg text-gray-400">%</span></div><div className="text-xs text-gray-400 mt-1">this week</div></Card>
          {stats.over > 0 ? <Card className="p-5 bg-red-50 border-red-100"><div className="text-xs font-semibold text-red-400 uppercase tracking-wider mb-2">Over-allocated</div><div className="text-3xl font-bold text-red-600 tracking-tight">{stats.over}</div><div className="text-xs text-red-400 mt-1">this week</div></Card> : <Card className="p-5"><div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Alerts</div><div className="text-3xl font-bold text-emerald-600 tracking-tight">0</div><div className="text-xs text-gray-400 mt-1">all clear</div></Card>}
          <Card className="p-5"><div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Leave</div><div className="text-3xl font-bold text-gray-900 tracking-tight">{stats.tl}</div><div className="text-xs text-gray-400 mt-1">periods booked</div></Card>
        </div>

        {/* Navigation */}
        <div className="flex flex-wrap items-center gap-4 mb-6">
          <div className="flex bg-gray-100 rounded-full p-1 gap-0.5">{["people","jobs","utilisation","brands"].map(v=><Pill key={v} active={view===v} onClick={()=>setView(v)}>{v.charAt(0).toUpperCase()+v.slice(1)}</Pill>)}</div>
          {view==="people"&&<div className="flex items-center gap-2"><button onClick={()=>setShowRoles(true)} className="flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full bg-white shadow-sm border border-gray-100 text-gray-600 hover:shadow transition"><Settings size={14}/>Roles</button><button onClick={()=>setShowBrands(true)} className="flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full bg-white shadow-sm border border-gray-100 text-gray-600 hover:shadow transition"><Tag size={14}/>Brands</button><button onClick={()=>setShowHols(true)} className="flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full bg-white shadow-sm border border-gray-100 text-gray-600 hover:shadow transition"><Sun size={14}/>Holidays</button></div>}
          {view==="jobs"&&<button onClick={()=>setShowBrands(true)} className="flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full bg-white shadow-sm border border-gray-100 text-gray-600 hover:shadow transition"><Tag size={14}/>Brands</button>}
          {view==="brands"&&<button onClick={()=>setShowBrands(true)} className="flex items-center gap-1.5 text-sm font-medium px-4 py-2 rounded-full bg-white shadow-sm border border-gray-100 text-gray-600 hover:shadow transition"><Settings size={14}/>Manage</button>}
          {view==="utilisation"&&<div className="flex items-center gap-3 flex-1 flex-wrap"><div className="flex bg-gray-100 rounded-full p-0.5 gap-0.5">{["day","week","month"].map(g=><MiniPill key={g} active={utilG===g} onClick={()=>{setUtilG(g);setPOff(0);}}>{g.charAt(0).toUpperCase()+g.slice(1)}</MiniPill>)}</div><div className="flex items-center gap-1"><button onClick={()=>setPOff(o=>o-1)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition"><ChevronLeft size={16} className="text-gray-400"/></button><button onClick={()=>setPOff(0)} className="px-3 py-1.5 text-xs font-medium text-blue-500">Today</button><button onClick={()=>setPOff(o=>o+1)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition"><ChevronRight size={16} className="text-gray-400"/></button></div></div>}
          <div className="ml-auto">{view==="people"&&<button onClick={()=>setPersonModal({mode:"add"})} className="flex items-center gap-2 bg-blue-500 text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-blue-600 shadow-sm transition"><Plus size={16}/>Add Person</button>}{view==="jobs"&&<button onClick={()=>setJobModal({mode:"add"})} className="flex items-center gap-2 bg-blue-500 text-white text-sm font-medium px-5 py-2.5 rounded-full hover:bg-blue-600 shadow-sm transition"><Plus size={16}/>Add Job</button>}</div>
        </div>

        {/* Util filter bar */}
        {view==="utilisation"&&<Card className="flex flex-wrap items-center gap-3 mb-6 px-5 py-3.5"><Search size={15} className="text-gray-300"/><input className="bg-transparent border-0 outline-none text-sm w-44 placeholder-gray-300" placeholder="Search by name..." value={utilFS} onChange={e=>setUtilFS(e.target.value)}/>{utilFS&&<button onClick={()=>setUtilFS("")} className="text-gray-300 hover:text-gray-500 transition"><X size={14}/></button>}<div className="w-px h-5 bg-gray-200"/><select className="bg-transparent border-0 text-sm text-gray-600 outline-none cursor-pointer" value={utilFR} onChange={e=>setUtilFR(e.target.value)}><option value="All">All Roles</option>{roles.map(r=><option key={r}>{r}</option>)}</select><span className="text-xs text-gray-400 font-medium">{filteredPeople.length} of {people.length}</span>{(utilFR!=="All"||utilFS)&&<button onClick={()=>{setUtilFR("All");setUtilFS("");}} className="text-xs text-blue-500 font-medium">Clear</button>}<div className="flex items-center gap-4 ml-auto text-xs text-gray-400"><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-300"/>Over</span><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-300"/>80–100%</span><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-300"/>50–79%</span><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-orange-200"/>&lt;50%</span><span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-violet-300"/>OOO</span></div></Card>}

        {/* ── PEOPLE ── */}
        {view==="people"&&<Card><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-gray-100"><th className="text-left px-5 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Name</th><th className="text-left px-4 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Role</th><th className="text-left px-4 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Location</th><th className="text-left px-4 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th><th className="text-left px-4 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Jobs</th><th className="text-center px-3 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Leave</th><th className="text-center px-3 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Util.</th><th className="px-3 py-4"/></tr></thead><tbody>{people.map(p=>{const pj=getPersonJobs(p.id);const util=getPersonUtilNow(p.id);const lc=p.leave?.length||0;return(<tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition group"><td className="px-5 py-4 font-semibold text-gray-900">{p.name}</td><td className="px-4 py-4 text-gray-500 text-xs">{p.role}</td><td className="px-4 py-4 text-gray-500 text-xs">{p.location}</td><td className="px-4 py-4"><SBadge s={p.status}/></td><td className="px-4 py-4"><div className="flex flex-wrap gap-1.5">{pj.length===0&&<span className="text-xs text-gray-300">—</span>}{pj.map((a,i)=>{const j=jobs.find(x=>x.id===a.jobId);const eff=a.effortType==="percent"?`${a.effortValue}%`:`${a.effortValue}h`;return j?<span key={`${a.type}-${a.jobId}-${i}`} className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${a.type==="pm"?"bg-violet-50 text-violet-600":"bg-gray-100 text-gray-600"}`}>{a.type==="pm"&&<UserCheck size={9} className="mr-1"/>}{j.jobNumber} {eff}</span>:null;})}</div></td><td className="px-3 py-4 text-center">{lc>0?<button onClick={()=>setLeaveModal(p.id)} className="inline-flex items-center gap-1 text-xs text-violet-500 bg-violet-50 px-2.5 py-1 rounded-full hover:bg-violet-100 transition font-medium"><Plane size={10}/>{lc}</button>:<button onClick={()=>setLeaveModal(p.id)} className="text-gray-200 hover:text-violet-400 transition"><Calendar size={15}/></button>}</td><td className="px-3 py-4 text-center"><UBadge v={util}/></td><td className="px-3 py-4"><div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition"><button onClick={()=>setPersonModal({mode:"edit",id:p.id})} className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-200 transition text-gray-400"><Edit2 size={14}/></button><button onClick={()=>delPerson(p.id)} className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-red-50 transition text-gray-400 hover:text-red-500"><Trash2 size={14}/></button></div></td></tr>);})}</tbody></table></div></Card>}

        {/* ── JOBS ── */}
        {view==="jobs"&&<div className="space-y-3">{jobs.map(j=>{const ja=allocs.filter(a=>a.jobId===j.id);const pm=j.pmId?people.find(p=>p.id===j.pmId):null;const isExp=expanded[j.id];return(<Card key={j.id} className="overflow-hidden"><div className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50/50 transition" onClick={()=>togExp(j.id)}><ChevronDown size={16} className={`text-gray-300 transition-transform duration-200 ${isExp?"rotate-0":"-rotate-90"}`}/><span className="text-xs font-mono text-blue-500 bg-blue-50 px-2 py-1 rounded-lg font-semibold">{j.jobNumber}</span><div className="flex-1 min-w-0"><span className="font-semibold text-gray-900">{j.jobName}</span><span className="ml-2 text-xs text-gray-400">{j.brand}</span></div>{j.startDate&&<span className="text-xs text-gray-400 font-mono">{j.startDate} → {j.endDate}</span>}{pm&&<span className="flex items-center gap-1.5 text-xs text-violet-600 bg-violet-50 px-2.5 py-1 rounded-full font-medium"><UserCheck size={11}/>{pm.name}</span>}<SBadge s={j.status}/><button onClick={e=>{e.stopPropagation();setJobModal({mode:"edit",id:j.id});}} className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-200 transition text-gray-300"><Edit2 size={14}/></button><button onClick={e=>{e.stopPropagation();delJob(j.id);}} className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-red-50 transition text-gray-300 hover:text-red-500"><Trash2 size={14}/></button></div>{isExp&&(<div className="border-t border-gray-100 bg-gray-50/30 px-5 py-4">{j.milestones?.length>0&&<div className="mb-5"><div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Milestones</div><div className="flex flex-wrap gap-2">{j.milestones.sort((a,b)=>(a.date||"").localeCompare(b.date||"")).map(m=><div key={m.id} className="flex items-center gap-2 bg-white rounded-xl px-4 py-2.5 shadow-sm border border-gray-100"><span className="text-sm font-medium text-gray-800">{m.name}</span><span className="text-xs text-gray-400 font-mono">{m.date}</span><MBadge s={m.status}/></div>)}</div></div>}<div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Resources</div><div className="bg-white rounded-xl overflow-hidden shadow-sm border border-gray-100"><table className="w-full text-sm"><thead><tr className="border-b border-gray-100"><th className="text-left px-4 py-3 text-xs font-semibold text-gray-400">Person</th><th className="text-left px-3 py-3 text-xs font-semibold text-gray-400">Role</th><th className="text-center px-3 py-3 text-xs font-semibold text-gray-400">Type</th><th className="text-center px-3 py-3 text-xs font-semibold text-gray-400">Effort</th><th className="text-left px-3 py-3 text-xs font-semibold text-gray-400">Dates</th><th className="text-center px-3 py-3 text-xs font-semibold text-gray-400">Util.</th><th className="px-3 py-3 w-16"/></tr></thead><tbody>{pm&&<tr className="bg-violet-50/30 border-b border-gray-50"><td className="px-4 py-3 font-semibold text-gray-900">{pm.name}</td><td className="px-3 py-3 text-gray-500 text-xs">{pm.role}</td><td className="px-3 py-3 text-center"><span className="text-xs bg-violet-100 text-violet-600 px-2 py-0.5 rounded-full font-medium">PM</span></td><td className="px-3 py-3 text-center text-xs font-semibold">{j.pmEffortType==="percent"?`${j.pmEffortValue}%`:`${j.pmEffortValue}h/wk`}</td><td className="px-3 py-3 text-xs text-gray-400 font-mono">{j.startDate} → {j.endDate}</td><td className="px-3 py-3 text-center"><UBadge v={getPersonUtilNow(pm.id)}/></td><td/></tr>}{ja.map(a=>{const pe=people.find(x=>x.id===a.personId);if(!pe)return null;return(<tr key={a.id} className="border-b border-gray-50 last:border-b-0"><td className="px-4 py-3 font-semibold text-gray-900">{pe.name}</td><td className="px-3 py-3 text-gray-500 text-xs">{pe.role}</td><td className="px-3 py-3 text-center"><span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">Resource</span></td><td className="px-3 py-3 text-center text-xs font-semibold">{a.effortType==="percent"?`${a.effortValue}%`:`${a.effortValue}h/wk`}</td><td className="px-3 py-3 text-xs text-gray-400 font-mono">{a.startDate||"–"} → {a.endDate||"–"}</td><td className="px-3 py-3 text-center"><UBadge v={getPersonUtilNow(pe.id)}/></td><td className="px-3 py-3 text-right"><div className="flex items-center gap-1 justify-end"><button onClick={()=>setAllocModal({mode:"edit",allocId:a.id,jobId:j.id})} className="text-gray-300 hover:text-blue-500 transition"><Edit2 size={13}/></button><button onClick={()=>delAlloc(a.id)} className="text-gray-300 hover:text-red-500 transition"><Trash2 size={13}/></button></div></td></tr>);})}{ja.length===0&&!pm&&<tr><td colSpan={7} className="py-6 text-center text-sm text-gray-400">No resources</td></tr>}</tbody></table></div><button onClick={()=>setAllocModal({mode:"add",jobId:j.id})} className="flex items-center gap-2 text-sm font-medium text-blue-500 hover:text-blue-600 mt-4 transition"><Plus size={16}/>Assign Resource</button></div>)}</Card>);})}</div>}

        {/* ── UTILISATION ── */}
        {view==="utilisation"&&<Card className="overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm border-collapse"><thead><tr className="border-b border-gray-100"><th className="text-left px-5 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider sticky left-0 bg-white z-10 min-w-48">Resource</th><th className="text-left px-3 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider min-w-28">Role</th>{periods.map(p=><th key={p.key} className="text-center px-1 py-4 min-w-16"><div className="text-xs font-semibold text-gray-500">{p.label}</div><div className="text-xs font-normal text-gray-300 mt-0.5">{p.sub}</div></th>)}<th className="text-center px-4 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider min-w-16">Avg</th></tr></thead><tbody>
          {filteredPeople.length===0&&<tr><td colSpan={periods.length+3} className="text-center py-12 text-gray-400">No people match filters</td></tr>}
          {filteredPeople.map(pe=>{const pD=periods.map(p=>(utilData[pe.id]&&utilData[pe.id][p.key])?utilData[pe.id][p.key]:{util:0,full:false,leave:0,hol:0,allocH:0,availH:0});const valid=pD.filter(d=>!d.full);const avg=valid.length>0?Math.round(valid.reduce((s,d)=>s+d.util,0)/valid.length):0;const ac=uc(avg);return(
            <tr key={pe.id} className="border-b border-gray-50 hover:bg-gray-50/30 transition">
              <td className="px-5 py-3 sticky left-0 bg-white z-10"><div className="font-semibold text-gray-900 text-xs">{pe.name}</div><div className="text-xs text-gray-400 mt-0.5">{pe.location} · {pe.capacity}h/wk</div></td>
              <td className="px-3 py-3 text-xs text-gray-400">{pe.role}</td>
              {periods.map((p,pi)=>{const d=pD[pi];if(d.full)return<td key={p.key} className="p-0.5"><div className="text-center text-xs font-semibold py-2.5 px-1 rounded-lg bg-violet-100 text-violet-500" title="On leave">OOO</div></td>;const c=uc(d.util);return(<td key={p.key} className="p-0.5"><div className={`text-center text-xs font-semibold py-2.5 px-1 rounded-lg ${c.bg} ${c.tx} relative`} title={`${d.util}% · ${d.allocH}h / ${d.availH}h${d.leave>0?` · ${d.leave} leave`:""}`}>{d.util}%{(d.leave>0||d.hol>0)&&<span className="absolute top-0.5 right-1 w-1.5 h-1.5 bg-violet-400 rounded-full"/>}</div></td>);})}
              <td className="px-2 py-3 text-center"><div className={`text-xs font-bold py-2 px-2 rounded-lg ${ac.bg} ${ac.tx}`}>{avg}%</div></td>
            </tr>);})}
          {filteredPeople.length>0&&<tr className="bg-gray-50 border-t-2 border-gray-200"><td className="px-5 py-3 sticky left-0 bg-gray-50 z-10 text-xs font-bold text-gray-500 uppercase tracking-wider" colSpan={2}>{utilFR!=="All"||utilFS?`Filtered (${filteredPeople.length})`:"Team Average"}</td>{periods.map(p=>{const vals=filteredPeople.map(pe=>(utilData[pe.id]&&utilData[pe.id][p.key])?utilData[pe.id][p.key]:null).filter(d=>d&&!d.full);const ca=vals.length>0?Math.round(vals.reduce((s,d)=>s+d.util,0)/vals.length):0;const c=uc(ca);return<td key={p.key} className="px-1 py-3 text-center"><div className={`text-xs font-bold py-2 px-1 rounded-lg ${c.bg} ${c.tx}`}>{ca}%</div></td>;})}<td className="px-2 py-3 text-center">{(()=>{const vals=filteredPeople.flatMap(pe=>periods.map(p=>(utilData[pe.id]&&utilData[pe.id][p.key])?utilData[pe.id][p.key]:null).filter(d=>d&&!d.full));const ta=vals.length>0?Math.round(vals.reduce((s,d)=>s+d.util,0)/vals.length):0;const c=uc(ta);return<div className={`text-xs font-bold py-2 px-2 rounded-lg ${c.bg} ${c.tx}`}>{ta}%</div>;})()}</td></tr>}
        </tbody></table></div><div className="px-5 py-3 border-t border-gray-100 text-xs text-gray-400 flex items-center gap-2">Utilisation = allocated hours ÷ true available hours (after leave & public holidays). <span className="flex items-center gap-1 ml-1"><span className="w-1.5 h-1.5 bg-violet-400 rounded-full"/>partial leave</span></div></Card>}

        {/* ── BRANDS ── */}
        {view==="brands"&&<div className="space-y-3">{brands.map(brand=>{const bJ=jobs.filter(j=>j.brand===brand);const bA=allocs.filter(a=>bJ.some(j=>j.id===a.jobId));const bPm=bJ.filter(j=>j.pmId).map(j=>j.pmId);const uniq=[...new Set([...bA.map(a=>a.personId),...bPm])];const ds=uniq.filter(pid=>{const p=people.find(x=>x.id===pid);return p?.role.startsWith("Design");}).length;return(<Card key={brand} className="overflow-hidden"><div className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50/50 transition" onClick={()=>togExp(`b-${brand}`)}><ChevronDown size={16} className={`text-gray-300 transition-transform duration-200 ${expanded[`b-${brand}`]?"rotate-0":"-rotate-90"}`}/><h3 className="font-semibold text-gray-900 flex-1">{brand}</h3><span className="text-xs text-gray-400"><strong className="text-gray-600">{bJ.length}</strong> jobs · <strong className="text-blue-500">{uniq.length}</strong> people · <strong className="text-emerald-500">{ds}</strong> designers</span></div>{expanded[`b-${brand}`]&&<div className="border-t border-gray-100 px-5 py-4 bg-gray-50/30">{bJ.length===0&&<p className="text-sm text-gray-400">No jobs.</p>}{bJ.map(j=>{const ja=allocs.filter(a=>a.jobId===j.id);const pm=j.pmId?people.find(p=>p.id===j.pmId):null;return(<div key={j.id} className="mb-4 last:mb-0"><div className="flex items-center gap-2 text-xs mb-2"><span className="font-mono text-blue-500 bg-blue-50 px-2 py-0.5 rounded-lg font-semibold">{j.jobNumber}</span><span className="text-gray-800 font-medium">{j.jobName}</span><SBadge s={j.status}/>{j.startDate&&<span className="text-gray-400 font-mono">{j.startDate} → {j.endDate}</span>}{pm&&<span className="flex items-center gap-1 text-violet-600 bg-violet-50 px-2 py-0.5 rounded-full font-medium"><UserCheck size={10}/>{pm.name}</span>}</div><div className="ml-6 space-y-1">{ja.map(a=>{const pe=people.find(x=>x.id===a.personId);if(!pe)return null;return<div key={a.id} className="text-xs text-gray-500 flex items-center gap-2"><span className="text-gray-700 font-medium">{pe.name}</span><span>{pe.role}</span><span className="font-semibold">{a.effortType==="percent"?`${a.effortValue}%`:`${a.effortValue}h`}</span><span className="text-gray-400 font-mono">{a.startDate} → {a.endDate}</span></div>;})}{ja.length===0&&!pm&&<div className="text-xs text-gray-300">No resources</div>}</div></div>);})}</div>}</Card>);})}</div>}

        {/* ── MODALS ── */}
        {showRoles&&<ListManager title="Manage Roles" icon={<Settings size={14}/>} items={roles} setItems={handleRolesUpdate} inUseCheck={r=>people.filter(p=>p.role===r).length} inUseLabel="people" onClose={()=>setShowRoles(false)}/>}
        {showBrands&&<ListManager title="Manage Brands" icon={<Tag size={14}/>} items={brands} setItems={handleBrandsUpdate} inUseCheck={b=>jobs.filter(j=>j.brand===b).length} inUseLabel="jobs" onClose={()=>setShowBrands(false)}/>}
        {showHols&&<HolidayManager holidays={pubHols} setHolidays={setPubHols} onClose={()=>setShowHols(false)}/>}
        {personModal&&<PersonForm title={personModal.id?"Edit Person":"Add Person"} initial={personModal.id?people.find(p=>p.id===personModal.id):null} roles={roles} onSave={savePerson} onClose={()=>setPersonModal(null)}/>}
        {leaveModal&&<LeaveManager person={people.find(p=>p.id===leaveModal)} onSave={leave=>saveLeave(leaveModal,leave)} onClose={()=>setLeaveModal(null)}/>}
        {jobModal&&<JobForm title={jobModal.id?"Edit Job":"Add Job"} initial={jobModal.id?jobs.find(j=>j.id===jobModal.id):null} brands={brands} people={people} onSave={saveJob} onClose={()=>setJobModal(null)}/>}
        {allocModal&&<AllocForm jobId={allocModal.jobId} initial={allocModal.allocId?allocs.find(a=>a.id===allocModal.allocId):null} people={people} allocs={allocs} jobs={jobs} getPersonUtil={getPersonUtilNow} onSave={saveAlloc} onClose={()=>setAllocModal(null)}/>}
      </div>
    </div>
  );
}
