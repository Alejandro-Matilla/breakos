import {useState} from 'react';
import {ArrowRight, ChevronLeft, ChevronRight, ListFilter, Pencil, Trash2} from 'lucide-react';
import {categories, day, dateKey, fmt, monday, shift, templates, type Category, type Data, type Row, type Table} from './data';
import {accent, Add, CheckButton, Empty, Panel, Tag} from './ui';

export type Route='day'|'calendar'|'rl'|'internships'|'fitness';
export type Controls={data:Data; edit:(table:Table,row?:Row,defaults?:Row)=>void; remove:(table:Table,row:Row)=>void; patch:(table:Table,row:Row)=>void};
type Planning=Controls & {date:string;setDate:(date:string)=>void;go:(route:Route,tab?:string)=>void;apply:(date:string,name:string)=>void};
export const sortedEvents=(rows:Row[])=>[...rows].sort((a,b)=>a.time.localeCompare(b.time));
const logTables:Partial<Record<Category,Table>>={rl:'work',running:'runs',basketball:'basketball',strength:'strength'};
const routineTitles=new Set(['Wake up & breakfast','Lunch','Free time / family','Free time','Dinner','Relaxation & recovery']);
const availability = [
  {label:'Normal',detail:'Follow the regular schedule.'},
  {label:'Busy AM',detail:'Move RL and applications to the afternoon and training to the evening.'},
  {label:'Busy PM',detail:'Move training, RL, and applications to the morning.'},
  {label:'Short day',detail:'Keep a short RL block, a short applications block, and optional movement.'},
  {label:'Rest',detail:'Keep the day open for rest and personal time.'},
];

function Availability({date,applied,apply}:{date:string;applied:string;apply:Planning['apply']}) {
  const active=Math.max(0,templates.indexOf(applied));
  const [position,setPosition]=useState(active);
  return <div className="availability">
    <div className="availability-title"><label htmlFor="availability">Availability</label><span className="muted">{availability[active].label} plan</span></div>
    <input id="availability" type="range" min={0} max={availability.length-1} step={1} value={position} aria-valuetext={availability[position].label} onChange={e=>setPosition(Number(e.target.value))}/>
    <div className="availability-labels">{availability.map(({label},i)=><button key={label} type="button" aria-pressed={position===i} onClick={()=>setPosition(i)}>{label}</button>)}</div>
    {position!==active&&<div className="availability-preview"><p>{availability[position].detail}</p><button className="button" onClick={()=>apply(date,templates[position])}>Apply plan</button></div>}
  </div>;
}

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
    function openActivity() {
      if(row.category==='internship'){go('internships');return;}
      if(table){
        go(row.category==='rl'?'rl':'fitness',row.category==='rl'?'Work log':row.category);
        edit(table,linked,{eventId:row.id,date:row.date,title:row.title,distance:row.distance||'',session:row.title});
        return;
      }
      edit('events',row);
    }
    return <div className={'agenda-row '+(row.done==='yes'?'finished':'')} key={row.id}>
      <CheckButton checked={row.done==='yes'} label={'Complete '+row.title} onClick={()=>patch('events',{...row,done:row.done==='yes'?'no':'yes'})}/>
      <button className="activity-link" onClick={openActivity} aria-label={(row.category==='internship'?'Open ':table?'Log ':'Edit ')+row.title}>
        <span className="time"><strong>{row.time}</strong>{row.finish&&<span>{row.finish}</span>}</span>
        <span className="activity"><strong>{row.title}</strong><Tag category={row.category}/></span>
        <ArrowRight size={15} aria-hidden="true"/>
      </button>
      <details className="agenda-menu"><summary aria-label={'Options for '+row.title}>⋯</summary><div className="agenda-menu-items">
        {row.notes&&<p>{row.notes}</p>}
        <button className="text-button" onClick={()=>edit('events',row)}><Pencil size={14}/> Edit activity</button>
        <button className="text-button danger" onClick={()=>remove('events',row)}><Trash2 size={14}/> Delete</button>
      </div></details>
    </div>;
  })}</div>;
}

export function DayPlan(props:Planning) {
  const {data,date,setDate,edit}=props;
  const [showRoutine,setShowRoutine]=useState(false);
  const today=dateKey();
  const rows=sortedEvents(data.events.filter(row=>row.date===date));
  const focus=rows.filter(row=>row.template!=='yes'||!routineTitles.has(row.title));
  const done=focus.filter(row=>row.done==='yes').length;
  const upcoming=data.events.filter(row=>row.date>date&&row.done!=='yes').map(row=>row.date).sort()[0];
  const mode=data.settings['availability:'+date]||templates[0];
  return <div className="day-plan">
    <header className="day-heading">
      <div><h1>{date===today?'Today':fmt(date,{weekday:'long'})}</h1><p>{fmt(date,{month:'long',day:'numeric',year:'numeric'})}</p></div>
      <div className="date-control"><button className="icon" aria-label="Previous day" onClick={()=>setDate(shift(date,-1))}><ChevronLeft size={18}/></button><input aria-label="Planning date" type="date" value={date} onChange={e=>e.target.value&&setDate(e.target.value)}/><button className="icon" aria-label="Next day" onClick={()=>setDate(shift(date,1))}><ChevronRight size={18}/></button></div>
    </header>
    {date!==today&&<button className="text-button back-today" onClick={()=>setDate(today)}>Back to today</button>}
    <Availability key={date+mode} date={date} applied={mode} apply={props.apply}/>
    <Panel title="Schedule" action={<Add onClick={()=>edit('events',undefined,{date})}>Add</Add>}>
      {focus.length>0&&<p className="muted day-progress">{done} of {focus.length} complete</p>}
      {!showRoutine&&rows.length>0&&!focus.length?<Empty>Only routine blocks on this day.</Empty>:<Agenda {...props} rows={showRoutine?rows:focus}/>}
      {rows.length>focus.length&&<button className="text-button routine-toggle" onClick={()=>setShowRoutine(value=>!value)}>{showRoutine?'Hide routine blocks':'Show routine blocks'}</button>}
      {!rows.length&&upcoming&&<button className="text-button" onClick={()=>setDate(upcoming)}>Next planned day · {fmt(upcoming)} <ArrowRight size={15}/></button>}
    </Panel>
  </div>;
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
