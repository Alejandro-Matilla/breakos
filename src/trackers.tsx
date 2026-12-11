import {useState, type ReactNode} from 'react';
import {ArrowUpRight, Search, CalendarClock} from 'lucide-react';
import {dateKey, fmt, metrics, monday, number, pace, priorities, shift, statuses, sum, type Data, type Row, type Table} from './data';
import {Actions, Add, Chart, CheckButton, Empty, Panel, Progress} from './ui';
import {type Controls, sortedEvents} from './planning';

const descending=(rows:Row[])=>[...rows].sort((a,b)=>b.date.localeCompare(a.date));
const details=(...items:(string|undefined|false)[])=>items.filter(Boolean).join(' · ');
const safeUrl=(url:string)=>/^https?:\/\//i.test(url||'')?url:undefined;
const byDate=(rows:Row[],value:(row:Row)=>number)=>[...rows].sort((a,b)=>a.date.localeCompare(b.date)).map(row=>({label:fmt(row.date),value:value(row)}));
const shot=(r:Row)=>number(r.attempts)?Math.round(number(r.makes)/number(r.attempts)*1000)/10:0;
const complete=(data:Data,id:string)=>{
  const tasks=data.tasks.filter(row=>row.milestone===id);
  return tasks.length?tasks.filter(row=>row.status==='Done').length/tasks.length*100:0;
};

function Ledger({title,table,rows,describe,controls,empty,add,extra}:{title:string;table:Table;rows:Row[];describe:(row:Row)=>{title:string;detail?:string;notes?:string;extra?:ReactNode};controls:Controls;empty:string;add?:string;extra?:ReactNode}) {
  return <Panel title={title} action={add&&<Add onClick={()=>controls.edit(table)}>{add}</Add>}>
    {extra}
    {rows.length ? <div className="ledger">{rows.map(row=>{
      const item=describe(row);
      return <div key={row.id} className="ledger-row"><div><strong>{item.title}</strong>{item.detail&&<div className="muted">{item.detail}</div>}{item.notes&&<div className="record-notes">{item.notes}</div>}{item.extra}</div><Actions edit={()=>controls.edit(table,row)} remove={()=>controls.remove(table,row)}/></div>;
    })}</div>:<Empty>{empty}</Empty>}
  </Panel>;
}
export function RL(props:Controls) {
  const {data,edit,remove,patch}=props;
  const [tab,setTab]=useState('Roadmap');
  const weeks=weekStats(data);
  return <>
    <div className="page-intro"><div><h1>RL Development</h1><p>NVIDIA Isaac Lab / Isaac Sim robotics project</p></div><Add onClick={()=>edit('work')}>Log work</Add></div>
    <div className="segments page-tabs">{['Roadmap','Work log','Experiments'].map(value=><button key={value} className={tab===value?'selected':''} onClick={()=>setTab(value)}>{value}</button>)}</div>
    {tab==='Roadmap'&&<><Panel title="Four-week roadmap" action={<Add onClick={()=>edit('milestones')}>Add milestone</Add>}>
      <div className="roadmap">{[...data.milestones].sort((a,b)=>a.date.localeCompare(b.date)).map(m=>{
        const tasks=data.tasks.filter(row=>row.milestone===m.id);
        return <article key={m.id} className="milestone"><div className="milestone-head"><div><div className="muted">{fmt(m.date)} – {fmt(m.end)}</div><h3>{m.title}</h3></div><Actions edit={()=>edit('milestones',m)} remove={()=>remove('milestones',m)}/></div><p className="muted">{m.notes}</p><Progress value={complete(data,m.id)}/><p className="muted">{tasks.filter(row=>row.status==='Done').length} of {tasks.length} tasks complete</p>
        {tasks.map(row=><div className="task" key={row.id}><CheckButton checked={row.status==='Done'} label={'Complete '+row.title} onClick={()=>patch('tasks',{...row,status:row.status==='Done'?'To do':'Done'})}/><div><strong>{row.title}</strong><div className="muted">{row.priority} priority · {row.status}</div>{row.subtasks&&<div className="subtasks">{row.subtasks.split('\n').map((value,i)=>value&&<label key={i}><input type="checkbox" checked={value.startsWith('[x] ')} onChange={()=>patch('tasks',{...row,subtasks:row.subtasks.split('\n').map((item,index)=>index===i?value.startsWith('[x] ')?value.slice(4):'[x] '+value:item).join('\n')})}/>{value.replace(/^\[x\] /,'')}</label>)}</div>}{row.notes&&<div className="record-notes">{row.notes}</div>}</div><Actions edit={()=>edit('tasks',row)} remove={()=>remove('tasks',row)}/></div>)}
        <Add onClick={()=>edit('tasks',undefined,{milestone:m.id})}>Add task</Add></article>;
      })}</div>{!data.milestones.length&&<Empty>Add a milestone to begin planning.</Empty>}
    </Panel><div className="chart-grid spaced"><Chart title="RL hours per week" points={weeks.map(row=>({label:row.label,value:row.rl}))} unit=" h"/><Chart title="Milestone completion" points={data.milestones.map((row,i)=>({label:'M'+(i+1),value:complete(data,row.id)}))} unit="%"/></div></>}
    {tab==='Work log'&&<Ledger title="Work log" table="work" rows={descending(data.work)} describe={row=>({title:row.title,detail:details(fmt(row.date),row.duration+' min'),notes:row.notes})} controls={props} empty="Log a session to start recording hours and technical observations."/>}
    {tab==='Experiments'&&<Ledger title="Experiments" table="experiments" rows={descending(data.experiments)} describe={row=>({title:row.title,detail:details(fmt(row.date),row.algorithm,row.duration&&row.duration+' min',row.iterations&&row.iterations+' iterations',row.reward&&'Reward '+row.reward),notes:details(row.parameters,row.notes)})} controls={props} add="Add experiment" empty="Record a training run to compare results."/>}
  </>;
}

export function Internships(props:Controls) {
  const {data,edit,remove}=props;
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState('');
  const [sort,setSort]=useState('deadline');
  const today=dateKey();
  const list=data.applications.filter(row=>(!status||row.status===status)&&[row.company,row.title,row.location,row.notes].join(' ').toLowerCase().includes(query.toLowerCase().trim())).sort((a,b)=>{
    if(sort==='priority')return priorities.indexOf(a.priority)-priorities.indexOf(b.priority);
    if(sort==='status')return statuses.indexOf(a.status)-statuses.indexOf(b.status);
    return (a[sort]||'\uffff').localeCompare(b[sort]||'\uffff');
  });
  const weekly=metrics(data,monday(today)).internship;
  const total=data.applications.filter(row=>row.applied).length;
  const upcoming=data.applications.filter(row=>!row.applied&&!['Rejected','Offer'].includes(row.status)&&row.deadline&&row.deadline>=today).sort((a,b)=>a.deadline.localeCompare(b.deadline)).slice(0,5);
  const follow=data.applications.filter(row=>row.follow&&!['Rejected','Offer'].includes(row.status)).sort((a,b)=>a.follow.localeCompare(b.follow)).slice(0,5);
  return <>
    <div className="page-intro"><div><h1>Internships</h1><p>Summer 2027 opportunities in robotics and mechanical engineering.</p></div><Add onClick={()=>edit('applications')}>Add application</Add></div>
    <div className="chart-grid three reminders">
      <Panel title="Applications submitted"><div className="daily-value">{weekly}<span> this week</span></div><Progress value={weekly/(number(data.settings.internship)||1)*100}/><p className="muted">Target {data.settings.internship}–{data.settings.applicationMax} per week · {total} total</p></Panel>
      {[{title:'Upcoming deadlines',rows:upcoming,key:'deadline'},{title:'Follow-up reminders',rows:follow,key:'follow'}].map(group=><Panel key={group.key} title={group.title} action={<CalendarClock size={17}/>}>{group.rows.length?group.rows.map(row=><button key={row.id} className="reminder" onClick={()=>edit('applications',row)}><span>{row.company}</span><strong>{fmt(row[group.key])}{row[group.key]<today?' · overdue':''}</strong></button>):<Empty>No upcoming items.</Empty>}</Panel>)}
    </div>
    <Panel title="Application pipeline"><div className="calendar-toolbar tools"><label className="filter"><Search size={17}/><input aria-label="Search applications" placeholder="Search applications" value={query} onChange={e=>setQuery(e.target.value)}/></label><select aria-label="Filter by status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map(value=><option key={value}>{value}</option>)}</select><select aria-label="Sort applications" value={sort} onChange={e=>setSort(e.target.value)}>{['deadline','company','priority','status'].map(value=><option key={value} value={value}>Sort by {value}</option>)}</select></div>
      {list.length?<div className="table-wrap"><table><thead><tr>{['Company / position','Status','Priority','Deadline','Applied','Follow-up','Actions'].map(value=><th key={value}>{value}</th>)}</tr></thead><tbody>{list.map(row=><tr key={row.id}><td><strong>{row.company}</strong><div>{row.title} {safeUrl(row.url)&&<a href={row.url} target="_blank" rel="noreferrer" aria-label="Open job posting"><ArrowUpRight size={14}/></a>}</div><div className="muted">{row.location}</div>{row.notes&&<div className="record-notes">{row.notes}</div>}</td><td><span className="pill">{row.status}</span></td><td>{row.priority}</td>{['deadline','applied','follow'].map(key=><td key={key}>{row[key]?fmt(row[key]):'—'}</td>)}<td><Actions edit={()=>edit('applications',row)} remove={()=>remove('applications',row)}/></td></tr>)}</tbody></table></div>:<Empty>{data.applications.length?'No applications match your filters.':'Add an opportunity to start building your pipeline.'}</Empty>}
    </Panel>
  </>;
}

function weekStats(data:Data) {
  const dates=[data.settings.start,data.settings.end,dateKey(),...data.events.map(r=>r.date),...(['work','runs','basketball','strength'] as const).flatMap(table=>data[table].map(r=>r.date)),...data.applications.map(r=>r.applied)].filter(Boolean).sort();
  const first=monday(dates[0]);
  const last=monday(dates[dates.length-1]);
  const rows=[];
  const firstVisible=first<shift(last,-7*51)?shift(last,-7*51):first;
  for(let week=firstVisible;week<=last;week=shift(week,7)) rows.push({label:fmt(week),...metrics(data,week)});
  return rows;
}
export function Analytics({data}:{data:Data}) {
  let hours=0;
  const weeks=weekStats(data);
  const series=(key:'rl'|'distance'|'internship'|'basketball'|'strength')=>weeks.map(row=>({label:row.label,value:row[key]}));
  return <>
    <div className="page-intro"><div><h1>Analytics</h1><p>Weekly activity and recorded performance trends.</p></div></div>
    <div className="chart-grid">
      <Chart title="RL hours per week" points={series('rl')} unit=" h"/>
      <Chart title="Cumulative RL hours" points={weeks.map(row=>({label:row.label,value:hours+=row.rl}))} unit=" h" line/>
      <Chart title="RL milestone completion" points={data.milestones.map(row=>({label:fmt(row.date),value:complete(data,row.id)}))} unit="%"/>
      <Chart title="Applications submitted" points={series('internship')} color="#68bded"/>
      <Chart title="Running distance per week" points={series('distance')} color="#57d7ae" unit=" km"/>
      <Chart title="Running pace" points={byDate(data.runs.filter(row=>number(row.distance)>0),row=>Number((number(row.duration)/number(row.distance)).toFixed(2)))} color="#57d7ae" unit=" min/km" line/>
      <Chart title="Basketball sessions per week" points={series('basketball')} color="#f5a56d"/>
      <Chart title="Shooting percentage" points={byDate(data.basketball.filter(r=>number(r.attempts)>0),shot)} color="#f5a56d" unit="%" line/>
      <Chart title="Strength sessions per week" points={series('strength')} color="#f28cb4"/>
      <Chart title="Body weight trend" points={byDate(data.weight,row=>number(row.weight))} unit=" kg" line/>
    </div>
  </>;
}

const fitnessTabs=[['running','Running'],['basketball','Basketball'],['strength','Strength'],['weight','Body weight']];
export function Fitness(props:Controls & {tab:string;setTab:(tab:string)=>void;settings:()=>void;planningDate:string}) {
  const {data,tab,setTab,edit,settings,planningDate}=props;
  const weekly=metrics(data,monday(planningDate));
  const category=tab==='weight'?'':tab;
  const planned=sortedEvents(data.events.filter(row=>row.category===category)).sort((a,b)=>a.date.localeCompare(b.date));
  const longest=Math.max(0,...data.runs.map(row=>number(row.distance)),...planned.filter(row=>tab==='running'&&row.done==='yes'&&!data.runs.some(log=>log.eventId===row.id)).map(row=>number(row.distance)));
  return <>
    <div className="page-intro"><div><h1>Fitness</h1><p>Training plans, session logs, and progress.</p></div><button className="button secondary" onClick={settings}>Edit targets</button></div>
    <div className="segments page-tabs">{fitnessTabs.map(([value,label])=><button key={value} className={tab===value?'selected':''} onClick={()=>setTab(value)}>{label}</button>)}</div>
    {tab==='running'&&<>
      <div className="chart-grid reminders"><Panel title="Comfortable run goal"><div className="daily-value">{longest}<span> / {data.settings.distance} km</span></div><Progress value={longest/(number(data.settings.distance)||1)*100} color="#57d7ae"/><p className="muted">{weekly.running} runs · {Number(weekly.distance.toFixed(2))} km in the week of {fmt(monday(planningDate))}</p><p className="muted">Starting baseline 5 km · Easy pace 5:30–6:00 min/km</p></Panel><Chart title="Run distance progression" points={byDate(data.runs,row=>number(row.distance))} unit=" km" color="#57d7ae" line/></div>
      <Ledger title="Running history" table="runs" rows={descending(data.runs)} describe={row=>({title:row.distance+' km',detail:details(fmt(row.date),row.duration+' min',pace(row)+' min/km'),notes:row.notes})} controls={props} add="Log run" empty="Your logged runs and pace will appear here."/>
    </>}
    {tab==='basketball'&&<>
      <div className="chart-grid reminders"><Panel title="Weekly practice"><div className="daily-value">{weekly.basketball}<span> / {data.settings.basketball} sessions</span></div><Progress value={weekly.basketball/(number(data.settings.basketball)||1)*100} color="#f5a56d"/><p className="muted">{sum(data.basketball,'makes')} makes across {sum(data.basketball,'attempts')} recorded attempts</p></Panel><Chart title="Shooting percentage" points={byDate(data.basketball.filter(r=>number(r.attempts)>0),shot)} unit="%" color="#f5a56d" line/></div>
      <Ledger title="Basketball history" table="basketball" rows={descending(data.basketball)} describe={row=>({title:row.title,detail:details(fmt(row.date),row.duration+' min',number(row.attempts)>0&&row.makes+'/'+row.attempts+' shots · '+shot(row)+'%'),notes:row.notes})} controls={props} add="Log session" empty="Log your first basketball session to start tracking practice."/>
    </>}
    {tab==='strength'&&<>
      <div className="chart-grid reminders"><Panel title="Weekly strength"><div className="daily-value">{weekly.strength}<span> / {data.settings.strength} sessions</span></div><Progress value={weekly.strength/(number(data.settings.strength)||1)*100} color="#f28cb4"/><p className="muted">Exercises on the same day with the same session name count as one workout.</p></Panel><Ledger title="Routines" table="routines" rows={data.routines} describe={row=>({title:row.title,extra:<div className="exercise-list">{row.exercises?.split('\n').map((title,i)=>title.trim()&&<button className="text-button" key={i} onClick={()=>edit('strength',undefined,{title,session:row.title,date:planningDate})}>{title} +</button>)}</div>})} controls={props} add="Add routine" empty="Add a routine and list its exercises." /></div>
      <Ledger title="Strength history" table="strength" rows={descending(data.strength)} describe={row=>({title:row.title,detail:details(fmt(row.date),row.session,row.weight&&row.weight+' kg',row.sets+' × '+row.reps),notes:row.notes})} controls={props} add="Log exercise" empty="Log an exercise from a routine or add one here."/>
    </>}
    {tab==='weight'&&<>
      <div className="chart-grid reminders"><Panel title="Maintenance range"><div className="daily-value">{data.settings.weightMin&&data.settings.weightMax?<>{data.settings.weightMin}–{data.settings.weightMax}<span> kg</span></>:<span>No range set</span>}</div><button className="text-button" onClick={settings}>Edit maintenance range</button></Panel><Chart title="Body weight trend" points={byDate(data.weight,row=>number(row.weight))} unit=" kg" line/></div>
      <Ledger title="Weight history" table="weight" rows={descending(data.weight)} describe={row=>({title:row.weight+' kg',detail:fmt(row.date),notes:row.notes})} controls={props} add="Log weigh-in" empty="Add a weigh-in whenever you want to track your maintenance trend."/>
    </>}
    {tab!=='weight'&&<div className="spaced"><Ledger title={tab==='running'?'Four-week running plan':'Planned training'} table="events" rows={planned} controls={props} describe={row=>({title:row.title,detail:details(fmt(row.date),row.time,row.done==='yes'?'Complete':'Planned'),notes:row.notes})} empty="Schedule training on the calendar." extra={tab==='running'&&<div className="inline-action"><button className="button secondary" onClick={()=>edit('events',undefined,{category:'running',date:planningDate,title:'Optional recovery run',notes:'Easy, conversational effort. Schedule only if recovered.'})}>Add optional recovery run</button></div>}/></div>}
  </>;
}
