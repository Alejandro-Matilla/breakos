import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity, BriefcaseBusiness, CalendarDays, CodeXml, Dumbbell, ListTodo, Moon, Plus, Settings2, Snowflake, Sun, Upload, Download, RotateCcw, X} from 'lucide-react';
import {dateKey, id, minutes, number, parse, schedule, seed, shift, templates, type Data, type Row, type Table} from './data';
import {fields,names,settingsFields,shotFields} from './fields';
import {DayPlan,Calendar,type Route,type Controls} from './planning';
import {Fitness,Internships,RL} from './trackers';
import {recordSets,shootingSets} from './shooting';
import {Editor,type Edit} from './ui';
import './styles.css';

const storageKey='breakos-v1';
const nav=[
  {route:'day',label:'Day',icon:ListTodo},
  {route:'calendar',label:'Calendar',icon:CalendarDays},
  {route:'rl',label:'RL',icon:CodeXml},
  {route:'internships',label:'Internships',icon:BriefcaseBusiness},
  {route:'fitness',label:'Fitness',icon:Dumbbell},
] as const;
function routeFromHash():Route {
  return nav.find(item=>item.route===location.hash.slice(1))?.route || 'day';
}
function load() {
  try {
    const raw=localStorage.getItem(storageKey);
    return {data:raw?parse(raw):seed(),error:''};
  } catch {
    return {data:seed(),error:'The saved workspace could not be read. Export this workspace or import a valid backup.'};
  }
}
function App() {
  const [initial]=useState(load);
  const [data,setData]=useState(initial.data);
  const [route,setRoute]=useState(routeFromHash);
  const [rlTab,setRlTab]=useState('Work log');
  const [fitnessTab,setFitnessTab]=useState('running');
  const [date,setDate]=useState(dateKey);
  const [editing,setEditing]=useState<Edit>();
  const [settings,setSettings]=useState(false);
  const settingsDialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{if(settings)settingsDialog.current?.showModal();},[settings]);
  const [message,setMessage]=useState(initial.error);
  const [saveError,setSaveError]=useState('');
  useEffect(()=>{
    try {
      localStorage.setItem(storageKey,JSON.stringify(data));
      setSaveError('');
    } catch {
      setSaveError('Local storage is unavailable or full. Export a JSON backup to keep your changes.');
    }
    document.documentElement.dataset.theme=data.settings.theme;
  },[data]);
  useEffect(()=>{
    const listener=()=>setRoute(routeFromHash());
    window.addEventListener('hashchange',listener);
    return ()=>window.removeEventListener('hashchange',listener);
  },[]);
  function go(next:Route,tab?:string) {
    if(next==='fitness'&&tab)setFitnessTab(tab);
    if(next==='rl'&&tab)setRlTab(tab);
    if(next!==route)window.scrollTo(0,0);
    location.hash=next;
    setRoute(next);
  }
  function patch(table:Table,row:Row) {
    setData(value=>{
      const existing=value[table].some(item=>item.id===row.id);
      const updated={...value,[table]:existing?value[table].map(item=>item.id===row.id?row:item):[...value[table],row]};
      if(table!=='events'&&row.eventId){
        updated.events=value.events.map(event=>event.id===row.eventId?{...event,done:'yes'}:event);
      }
      return updated;
    });
  }
  function remove(table:Table,row:Row) {
    if(!confirm('Delete this '+names[table]+(table==='milestones'?' and its tasks':'')+'?'))return;
    setData(value=>{
      const updated={...value,[table]:value[table].filter(item=>item.id!==row.id)};
      if(table==='milestones')updated.tasks=value.tasks.filter(item=>item.milestone!==row.id);
      if(table==='events')for(const log of ['work','runs','basketball','strength'] as const)updated[log]=value[log].map(item=>item.eventId===row.id?{...item,eventId:''}:item);
      return updated;
    });
  }
  function edit(table:Table,row?:Row,defaults:Row={}) {
    const scheduled=defaults.eventId&&data.events.find(item=>item.id===defaults.eventId);
    const initial:Row={id:id(),date:dateKey(),priority:'Medium',...defaults};
    if(table==='events')Object.assign(initial,{date,time:'09:30',category:'personal',done:'no',...defaults});
    if(table==='tasks')initial.status='To do';
    if(table==='applications')Object.assign(initial,{date:'',status:'Interested'});
    if(table==='milestones')initial.end=shift(initial.date,6);
    if(scheduled&&['work','basketball'].includes(table))initial.duration=String(minutes(scheduled)||'');
    setEditing({title:(row?'Edit ':'Add ')+names[table],row:row||initial,fields:fields[table],shooting:table==='basketball',save:input=>{
      const next=Object.fromEntries(Object.entries(input).map(([key,value])=>[key,value.trim()]));
      if(fields[table].some(field=>field.required&&!next[field.key]))throw Error('Complete all required fields.');
      if(table==='events'&&next.finish&&next.finish<=next.time)throw Error('End time must be after start time.');
      if(table==='milestones'&&next.end<next.date)throw Error('End date must be on or after the start date.');
      if(table==='applications'&&!next.applied&&statusesAfterSubmit.includes(next.status))next.applied=dateKey();
      if(table==='applications'&&next.url&&!/^https?:\/\//i.test(next.url))throw Error('Use an http or https job URL.');
      patch(table,next);
    }});
  }
  function addShootingSet(session:Row) {
    setEditing({title:'Add shooting set',row:{},fields:shotFields,shotZone:true,save:({makes,attempts,zone})=>{
      patch('basketball',recordSets(session,[...shootingSets(session),{makes,attempts,zone}]));
    }});
  }
  function apply(value:string,name:string) {
    const workouts=data.events.filter(row=>row.date===value&&row.template==='yes'&&row.done!=='yes'&&['basketball','running','strength'].includes(row.category)).sort((a,b)=>a.time.localeCompare(b.time));
    const alreadyDone=data.events.filter(row=>row.date===value&&row.template==='yes'&&row.done==='yes');
    if(data.events.some(row=>row.date===value&&row.template==='yes'&&row.done!=='yes')&&!confirm('Replace the unfinished template blocks for this day? Your custom activities and completed blocks will stay.'))return;
    const replacement=schedule(value,name,(name===templates[1]||name===templates[2])&&workouts.length?workouts:undefined).filter(row=>!alreadyDone.some(done=>done.title===row.title));
    setData(current=>({...current,settings:{...current.settings,['availability:'+value]:name},events:[...current.events.filter(row=>row.date!==value||row.template!=='yes'||row.done==='yes'),...replacement]}));
    setMessage(name+' applied.');
  }
  function editSettings() {
    setSettings(false);
    setEditing({title:'Break settings and targets',row:data.settings,fields:settingsFields,save:row=>{
      if(row.end<row.start)throw Error('Break end must be on or after the start.');
      if(number(row.applicationMax)<number(row.internship))throw Error('The stretch target must be at least the minimum.');
      if(Boolean(row.weightMin)!==Boolean(row.weightMax)||number(row.weightMin)>number(row.weightMax))throw Error('Enter both maintenance bounds in ascending order.');
      setData(current=>({...current,settings:row}));
    }});
  }
  function fillSchedule() {
    const {start,end}=data.settings;
    if(!confirm('Add normal schedule blocks to empty days in your break?'))return;
    if((new Date(end).getTime()-new Date(start).getTime())/86400000>366){setMessage('Choose a break range of 367 days or fewer to fill the schedule.');return;}
    const occupied=new Set(data.events.map(row=>row.date));
    const events:Row[]=[];
    for(let date=start;date<=end;date=shift(date,1))if(!occupied.has(date))events.push(...schedule(date));
    setData(current=>({...current,events:[...current.events,...events]}));
    setMessage(events.length?'Schedule added to empty break days.':'All break days already have activities.');
  }
  function exportData() {
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a=document.createElement('a');
    a.href=url;
    a.download='breakos-backup-'+dateKey()+'.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function importData(file?:File) {
    if(!file)return;
    try {
      const replacement=parse(await file.text());
      if(!confirm('Replace the current workspace with this backup?'))return;
      setData(replacement);
      setMessage('Backup imported.');
    } catch (error) {
      setMessage('Import failed. '+(error instanceof SyntaxError?'Choose a valid JSON backup.':(error as Error).message));
    }
  }
  const controls:Controls={data,edit,remove,patch};
  const planning={...controls,date,setDate,go,apply};
  const active=nav.find(item=>item.route===route)!;
  const dark=data.settings.theme!=='light';
  return <div className="app">
    <aside className="sidebar">
      <button className="brand" onClick={()=>go('day')}><span><Snowflake size={22}/></span><div>BreakOS<small>WINTER 2026–27</small></div></button>
      <div className="sidebar-label">WORKSPACE</div>
      <nav aria-label="Main navigation">{nav.map(({route:item,label,icon:Icon})=><button key={item} aria-current={route===item?'page':undefined} className={route===item?'current':''} onClick={()=>go(item)}><Icon size={18}/>{label}</button>)}</nav>
      <div className="sidebar-foot"><button className="settings-link" onClick={()=>setSettings(true)}><Settings2 size={18}/> Settings & data</button><div className="local"><i/> Local workspace</div></div>
    </aside>
    <div className="shell"><header className="topbar"><div className="crumb"><active.icon size={17}/><span>{active.label}</span></div><div className="top-actions"><button className="icon mobile-settings" aria-label="Settings and data" onClick={()=>setSettings(true)}><Settings2 size={18}/></button><button className="icon theme" aria-label={dark?'Switch to light theme':'Switch to dark theme'} onClick={()=>setData(value=>({...value,settings:{...value.settings,theme:dark?'light':'dark'}}))}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button>{route!=='day'&&<button className="button quick" onClick={()=>edit('events',undefined,{date})}><Plus size={17}/> Quick add</button>}</div></header>
    <main>
      {saveError&&<p className="notice" role="alert">{saveError}</p>}
      {message&&<div className="notice" role="status">{message}<button className="icon" aria-label="Dismiss message" onClick={()=>setMessage('')}><X size={16}/></button></div>}
      {route==='day'&&<DayPlan {...planning}/>}
      {route==='calendar'&&<Calendar {...planning}/>}
      {route==='rl'&&<RL {...controls} tab={rlTab} setTab={setRlTab}/>}
      {route==='internships'&&<Internships {...controls}/>}
      {route==='fitness'&&<Fitness {...controls} addShootingSet={addShootingSet} tab={fitnessTab} setTab={setFitnessTab} settings={editSettings} planningDate={date}/>}
    </main></div>
    {editing&&<div className="overlay"><Editor edit={editing} close={()=>setEditing(undefined)}/></div>}
    {settings&&<div className="overlay"><dialog ref={settingsDialog} aria-modal="true" aria-label="Settings and data" className="dialog settings" onKeyDown={e=>{if(e.key==='Escape')setSettings(false);}}><header><h2>Settings & data</h2><button className="icon" aria-label="Close settings" onClick={()=>setSettings(false)}><X size={20}/></button></header><div className="settings-list">
      <button className="button secondary" autoFocus onClick={editSettings}><Settings2 size={17}/> Edit break dates and targets</button>
      <button className="button secondary" onClick={()=>{fillSchedule();setSettings(false);}}><Activity size={17}/> Fill empty break days</button>
      <button className="button secondary" onClick={exportData}><Download size={17}/> Export JSON backup</button>
      <label className="button secondary file"><Upload size={17}/> Import JSON backup<input type="file" aria-label="Import JSON backup" accept=".json,application/json" onChange={e=>{void importData(e.target.files?.[0]);e.target.value='';setSettings(false);}}/></label>
      <button className="button secondary danger" onClick={()=>{if(confirm('Reset BreakOS and replace all your records with the original break plan?')){setData(seed());setSettings(false);setDate(dateKey());setMessage('Workspace reset.');}}}><RotateCcw size={17}/> Reset workspace</button>
    </div></dialog></div>}
  </div>;
}
const statusesAfterSubmit=['Submitted','Interview','Rejected','Offer'];
createRoot(document.getElementById('root')!).render(<App/>);
