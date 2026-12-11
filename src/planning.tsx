import {useState} from 'react';
import {ArrowDownRight, ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, CodeXml, BriefcaseBusiness, Dribbble, Footprints, Dumbbell, Snowflake, ListFilter, Pencil, Trash2, NotebookPen} from 'lucide-react';
import {categories, day, dateKey, fmt, metrics, monday, number, shift, templates, type Category, type Data, type Row, type Table} from './data';
import {accent, Add, CheckButton, Empty, Panel, Progress, Tag} from './ui';

export const goals = [
  {key:'rl',label:'RL development',icon:CodeXml,unit:'h',route:'rl'},
  {key:'internship',label:'Internship applications',icon:BriefcaseBusiness,unit:'',route:'internships'},
  {key:'basketball',label:'Basketball',icon:Dribbble,unit:'',route:'fitness'},
  {key:'running',label:'Running',icon:Footprints,unit:'',route:'fitness'},
  {key:'strength',label:'Strength training',icon:Dumbbell,unit:'',route:'fitness'},
] as const;
export type Route='dashboard'|'calendar'|'rl'|'internships'|'fitness'|'analytics';
export type Controls={data:Data; edit:(table:Table,row?:Row,defaults?:Row)=>void; remove:(table:Table,row:Row)=>void; patch:(table:Table,row:Row)=>void};
type Planning=Controls & {date:string;setDate:(date:string)=>void;go:(route:Route,tab?:string)=>void;apply:(date:string,name:string)=>void};
export const sortedEvents=(rows:Row[])=>[...rows].sort((a,b)=>a.time.localeCompare(b.time));
const logTables:Partial<Record<Category,Table>>={rl:'work',running:'runs',basketball:'basketball',strength:'strength'};
const round=(value:number)=>Number(value.toFixed(1));

function DayControls({date,setDate,apply}:Pick<Planning,'date'|'setDate'|'apply'>) {
  return <div className="day-controls">
    <div className="date-control"><button className="icon" aria-label="Previous day" onClick={()=>setDate(shift(date,-1))}><ChevronLeft size={16}/></button><input aria-label="Planning date" type="date" value={date} onChange={e=>e.target.value&&setDate(e.target.value)}/><button className="icon" aria-label="Next day" onClick={()=>setDate(shift(date,1))}><ChevronRight size={16}/></button></div>
    <select aria-label="Apply schedule template" value="" onChange={e=>e.target.value&&apply(date,e.target.value)}><option value="">Schedule templates</option>{templates.map(name=><option key={name}>{name}</option>)}</select>
  </div>;
}
function Agenda({rows,edit,remove,patch,go,data}:{rows:Row[];go:Planning['go']} & Controls) {
  if(!rows.length) return <Empty>Nothing scheduled for this day.</Empty>;
  return <div className="agenda">{sortedEvents(rows).map(row=>{
    const table=logTables[row.category as Category];
    const linked=table&&data[table].find(item=>item.eventId===row.id);
    return <div className={'agenda-row '+(row.done==='yes'?'finished':'')} key={row.id}>
      <CheckButton checked={row.done==='yes'} label={'Complete '+row.title} onClick={()=>patch('events',{...row,done:row.done==='yes'?'no':'yes'})}/>
      <div className="time"><strong>{row.time}</strong>{row.finish&&<span>{row.finish}</span>}</div>
      <div className="activity"><strong>{row.title}</strong><Tag category={row.category}/>{row.notes&&<span className="muted activity-note">{row.notes}</span>}</div>
      <div className="actions">
        {table&&<button className="icon" aria-label={'Log '+row.title} title="Log actual activity" onClick={()=>edit(table,linked,{eventId:row.id,date:row.date,title:row.title,distance:row.distance||'',session:row.title})}><NotebookPen size={15}/></button>}
        {row.category==='internship'&&row.done==='yes'&&<button className="icon" title="Open applications" aria-label="Open applications" onClick={()=>go('internships')}><ArrowRight size={15}/></button>}
        <button className="icon" aria-label={'Edit '+row.title} title="Edit or reschedule" onClick={()=>edit('events',row)}><Pencil size={15}/></button>
        <button className="icon danger" aria-label={'Delete '+row.title} title="Delete activity" onClick={()=>remove('events',row)}><Trash2 size={15}/></button>
      </div>
    </div>;
  })}</div>;
}

export function Dashboard(props:Planning) {
  const {data,date,setDate,edit,go}=props;
  const today=dateKey();
  const rows=sortedEvents(data.events.filter(row=>row.date===date));
  const done=rows.filter(row=>row.done==='yes').length;
  const next=rows.find(row=>row.done!=='yes');
  const upcoming=data.events.filter(row=>row.date>date&&row.done!=='yes').map(row=>row.date).sort()[0];
  const week=monday(date);
  const totals=metrics(data,week);
  const inBreak=today>=data.settings.start&&today<=data.settings.end;
  const planningWeek=Math.max(1,Math.round((day(week).getTime()-day(monday(day(data.settings.start).getDay()===0?shift(data.settings.start,1):data.settings.start)).getTime())/604800000)+1);
  return <>
    <section className="hero">
      <div className="hero-copy"><div className="hero-date"><CalendarDays size={15}/>{fmt(today,{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</div><h1>Your break, planned.</h1><p>{inBreak?'See what’s on today and log your progress as you go.':today<data.settings.start?'Your Christmas break plan is ready to review.':'Review your break or extend the plan in settings.'}</p><div className="hero-range"><Snowflake size={14}/>{fmt(data.settings.start)} – {fmt(data.settings.end,{month:'short',day:'numeric',year:'numeric'})}</div></div>
      <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/><Snowflake className="hero-flake" size={162} strokeWidth={0.7}/><i/><b/></div>
    </section>
    <div className="section-title"><div><h2>Weekly goals</h2><p>{fmt(week)} – {fmt(shift(week,6))} <span>·</span> Week {planningWeek}</p></div><button className="text-button" onClick={()=>go('analytics')}>View analytics <ArrowRight size={15}/></button></div>
    <div className="goal-grid">{goals.map(({key,label,icon:Icon,unit,route})=>{
      const color=categories[key].color;
      const target=number(data.settings[key]);
      return <button key={key} className="goal-card" style={accent(color)} onClick={()=>go(route,key)}><span className="goal-icon"><Icon size={19}/></span><ArrowDownRight size={16} className="goal-arrow"/><span className="goal-name">{label}</span><div className="goal-value">{round(totals[key])}{unit&&<small> {unit}</small>} <span>/ {target}{key==='internship'&&number(data.settings.applicationMax)>target?'–'+data.settings.applicationMax:''}{unit?' '+unit:''}</span></div><Progress value={totals[key]/(target||1)*100} color={color}/></button>;
    })}</div>
    <div className="dashboard-grid">
      <Panel title={date===today?'Today’s schedule':'Daily schedule'} action={<Add onClick={()=>edit('events',undefined,{date})}>Add activity</Add>}>
        <DayControls {...props}/><div className="agenda-date">{fmt(date,{weekday:'long',month:'long',day:'numeric'})}{date!==today&&<button className="text-button" onClick={()=>setDate(today)}>Go to today</button>}</div>
        <Agenda {...props} rows={rows}/>{!rows.length&&upcoming&&<button className="text-button" onClick={()=>setDate(upcoming)}>View next planned day · {fmt(upcoming)} <ArrowRight size={15}/></button>}
      </Panel>
      <div className="stack">
        <Panel title="Daily progress" action={<span className="muted">{done}/{rows.length} complete</span>}>
          <div className="daily-value">{rows.length?Math.round(done/rows.length*100):0}<span>%</span></div><Progress value={rows.length?done/rows.length*100:0}/><p className="muted next-label"><Clock3 size={15}/> Next on your plan</p><strong>{next?.title || (rows.length?'All activities complete':'No activities scheduled')}</strong>{next&&<div className="muted next-time">{next.time} {next.finish&&'– '+next.finish}</div>}
        </Panel>
        <Panel title="Week at a glance">
          <div className="summary-list">{goals.map(({key,label,icon:Icon,unit})=><div key={key} style={accent(categories[key].color)}><Icon size={16}/><span>{label}</span><strong>{round(totals[key])}{unit?' '+unit:''}</strong></div>)}<div style={accent(categories.running.color)}><Footprints size={16}/><span>Running distance</span><strong>{round(totals.distance)} km</strong></div></div>
        </Panel>
      </div>
    </div>
  </>;
}

export function Calendar(props:Planning) {
  const {data,date,setDate,edit,patch}=props;
  const [view,setView]=useState('Week');
  const [actual,setActual]=useState(false);
  const [category,setCategory]=useState('');
  const dateObject=day(date);
  const first=view==='Month'?monday(date.slice(0,7)+'-01'):monday(date);
  const days=Array.from({length:view==='Month'?42:7},(_,i)=>shift(first,i));
  const actualLogs=(['work','runs','basketball','strength','applications'] as const).flatMap(table=>data[table].filter(row=>table!=='applications'||row.applied).map(row=>({...row,id:row.id,eventId:row.eventId,date:table==='applications'?row.applied:row.date,title:row.title || (row.distance?row.distance+' km run':'Activity'),category:{work:'rl',runs:'running',basketball:'basketball',strength:'strength',applications:'internship'}[table],table})));
  const events=sortedEvents(data.events.filter(row=>(!actual||row.done==='yes'&&!actualLogs.some(log=>log.eventId===row.id))&&(!category||row.category===category)));
  const logs=actual?actualLogs.filter(row=>!category||row.category===category):[];
  function move(amount:number) {
    if(view!=='Month'){setDate(shift(date,amount*(view==='Week'?7:1)));return;}
    dateObject.setDate(1);
    dateObject.setMonth(dateObject.getMonth()+amount);
    setDate(dateKey(dateObject));
  }
  return <>
    <div className="page-intro"><div><h1>Calendar</h1><p>Plan your days and review what you completed.</p></div><Add onClick={()=>edit('events',undefined,{date})}>Add activity</Add></div>
    <Panel title={view==='Month'?fmt(date,{month:'long',year:'numeric'}):view==='Day'?fmt(date,{weekday:'long',month:'long',day:'numeric'}):fmt(first)+' – '+fmt(shift(first,6))} action={<div className="actions"><button className="icon" aria-label="Previous period" onClick={()=>move(-1)}><ChevronLeft size={18}/></button><button className="button secondary small" onClick={()=>setDate(dateKey())}>Today</button><button className="icon" aria-label="Next period" onClick={()=>move(1)}><ChevronRight size={18}/></button></div>}>
      <div className="calendar-toolbar"><div className="segments">{['Week','Month','Day'].map(value=><button key={value} className={view===value?'selected':''} onClick={()=>setView(value)}>{value}</button>)}</div><div className="segments">{['Planned','Actual'].map((value,i)=><button key={value} className={actual===Boolean(i)?'selected':''} onClick={()=>setActual(Boolean(i))}>{value}</button>)}</div><label className="filter"><ListFilter size={16}/><select aria-label="Filter activity category" value={category} onChange={e=>setCategory(e.target.value)}><option value="">All activities</option>{Object.entries(categories).map(([key,item])=><option key={key} value={key}>{item.name}</option>)}</select></label></div>
      {view==='Day'?<><DayControls {...props}/><Agenda {...props} rows={events.filter(row=>row.date===date)}/>{logs.filter(row=>row.date===date).map(row=><button className="calendar-item" style={accent(categories[row.category as Category].color)} key={row.table+row.id} onClick={()=>edit(row.table,row)}>{row.title}</button>)}</>:<div className="calendar-scroll"><div className={'calendar-grid '+(view==='Month'?'month':'week')}>
        {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(name=><div className="weekday" key={name}>{name}</div>)}
        {days.map(value=>{
          const items=events.filter(row=>row.date===value);
          const entries=logs.filter(row=>row.date===value);
          const visible=view==='Month'?3:Infinity;
          return <div key={value} className={'calendar-day '+(value===date?'active-day':'')+(view==='Month'&&value.slice(0,7)!==date.slice(0,7)?' other-month':'')} onDragOver={e=>{if(!actual)e.preventDefault();}} onDrop={e=>{e.preventDefault();const row=data.events.find(item=>item.id===e.dataTransfer.getData('text/plain'));if(row&&!actual)patch('events',{...row,date:value});}}>
            <button className="calendar-date" onClick={()=>{setDate(value);setView('Day');}}>{view==='Week'?fmt(value):day(value).getDate()}</button>
            {items.slice(0,visible).map(row=><button draggable={!actual} onDragStart={e=>e.dataTransfer.setData('text/plain',row.id)} className="calendar-item" style={accent(categories[row.category as Category].color)} key={row.id} onClick={()=>edit('events',row)}><span>{row.time}</span> {row.title}</button>)}
            {entries.slice(0,Math.max(0,visible-items.length)).map(row=><button className="calendar-item" style={accent(categories[row.category as Category].color)} key={row.table+row.id} onClick={()=>edit(row.table,row)}>{row.title}</button>)}
            {items.length+entries.length>visible&&<button className="text-button more" onClick={()=>{setDate(value);setView('Day');}}>+{items.length+entries.length-visible} more</button>}
          </div>;
        })}
      </div></div>}
    </Panel>
  </>;
}
