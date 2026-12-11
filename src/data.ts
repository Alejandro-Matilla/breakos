export const start = '2026-12-13';
export const end = '2027-01-10';
export const id = () => crypto.randomUUID();
export function dateKey(d = new Date()) {
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
export const day = (value: string) => new Date(value+'T12:00:00');
export function shift(value: string, count: number) {
  const d = day(value);
  d.setDate(d.getDate()+count);
  return dateKey(d);
}
export const monday = (date: string) => shift(date, -(day(date).getDay()+6)%7);
export const fmt = (date: string, options: Intl.DateTimeFormatOptions = {month:'short',day:'numeric'}) => day(date).toLocaleDateString('en-US', options);
export const categories = {
  rl: {name:'RL development',color:'#aa98fd'},
  internship: {name:'Internships',color:'#68bded'},
  basketball: {name:'Basketball',color:'#f5a56d'},
  running: {name:'Running',color:'#57d7ae'},
  strength: {name:'Strength',color:'#f28cb4'},
  personal: {name:'Personal / family',color:'#a8b3c8'},
  rest: {name:'Rest',color:'#a1a9c7'},
} as const;
export type Category = keyof typeof categories;
export type Row = Record<string,string>;
export const tables = ['events','milestones','tasks','work','experiments','applications','runs','basketball','strength','routines','weight'] as const;
export type Table = typeof tables[number];
export type Data = Record<Table,Row[]> & {settings:Row};
export const statuses = ['Interested','Researching','Drafting','Ready to submit','Submitted','Interview','Rejected','Offer'];
export const priorities = ['High','Medium','Low'];
export const templates = ['Normal day','Busy morning','Busy afternoon','Extremely busy day','Rest / unavailable'];
export const drills = ['Stationary and moving dribbling, crossovers, between-the-legs, behind-the-back, change of pace and direction, finishing and free throws.', 'Form shooting, close range, mid-range, three-pointers and free throws.', 'Defensive slides, footwork, dribble combinations into shots, finishing, conditioning and free throws.'];
const runs = [[3,4,5],[4,4,6],[4,5,7],[5,5,8]];
export function schedule(date:string, template = templates[0], workouts?: Row[]): Row[] {
  const rows:Row[] = [];
  function add(title:string,category:Category,time:string,finish='',notes='',distance='') {
    rows.push({id:id(),title,category,date,time,finish,notes,distance,done:'no',template:'yes'});
  }
  const weekday = day(date).getDay();
  const week = Math.max(0,Math.min(3,Math.floor((day(date).getTime()-day('2026-12-14').getTime())/604800000)));
  if (template === templates[4] || (weekday===0 && template===templates[0])) {
    add('Rest & recovery','rest','08:30');
    add('Family & personal time','personal','15:00','16:00');
    return rows;
  }
  function training(time:string,finish:string) {
    if (workouts) {
      const toMinutes = (value:string) => {const [h,m]=value.split(':').map(Number);return h*60+m;};
      const toTime = (value:number) => String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
      const from=toMinutes(time);
      const duration=toMinutes(finish)-from;
      workouts.forEach((row,i) => {
        const at=(index:number)=>toTime(from+Math.floor(index*duration/workouts.length));
        rows.push({...row,id:id(),time:at(i),finish:at(i+1)});
      });
      return;
    }
    const [h,m]=time.split(':').map(Number);
    const midpoint=h*60+m+45;
    const second=String(Math.floor(midpoint/60)).padStart(2,'0')+':'+String(midpoint%60).padStart(2,'0');
    if ([1,3,5].includes(weekday)) {
      const i=(weekday-1)/2;
      add(['Ball handling & finishing','Shooting practice','Footwork & conditioning'][i],'basketball',time,weekday===3 ? second : finish,drills[i]);
    }
    if ([2,4,6].includes(weekday)) {
      const distance = String(runs[week][Math.floor((weekday-2)/2)]);
      add((weekday===6?'Long run':'Easy run')+' · '+distance+' km','running',time,weekday===4 ? second : finish,'Conversational effort.',distance);
    }
    if ([3,4].includes(weekday)) {
      add(weekday===3?'Upper-body strength':'Lower-body strength','strength',second,finish,weekday===4?'Moderate effort.':'');
    }
  }
  if (template===templates[1]) {
    add('Family & commitments','personal','08:30','13:00');
    add('RL deep work','rl','14:00','17:00');
    add('Internship applications','internship','17:15','18:15');
    training('19:00','20:30');
  } else if (template===templates[2]) {
    training('08:00','09:15');
    add('RL deep work','rl','09:30','12:00');
    add('Internship applications','internship','12:00','13:00');
    add('Family & commitments','personal','14:00','19:00');
  } else if (template===templates[3]) {
    add('Minimum RL session (optional)','rl','09:30','10:30');
    add('Internship session (optional)','internship','10:30','11:00');
    add('Light movement (optional)','rest','16:00','','Only if practical.');
  } else {
    add('Wake up & breakfast','personal','08:30');
    add(weekday===6?'RL development & weekly review':'RL deep work','rl','09:30','12:30');
    add(weekday===6?'Internship applications (optional)':'Internship applications','internship','12:30','13:45');
    add('Lunch','personal','14:00');
    add('Free time / family','personal','15:00','16:00');
    training('16:00','17:30');
    add('Additional RL development','rl','18:00','19:00');
    add('Free time','personal','19:00','21:00');
    add('Dinner','personal','21:00');
    add('Relaxation & recovery','rest','22:00');
  }
  return rows;
}
const roadmap = [
 ['Environment and Setup','A functional environment that can successfully start training.','Review the existing robot model and simulation','Verify articulation and joint configurations','Define observations and actions','Establish the reward function','Configure the RL training environment','Run a basic training experiment'],
 ['First Policy','A first policy demonstrating learned behavior.','Implement/configure the RL algorithm','Configure training parameters','Run training','Monitor reward curves','Evaluate the policy','Identify problems with the reward function'],
 ['Optimization','Improved and more consistent policy performance.','Tune reward functions','Experiment with training parameters','Improve stability','Test different initial conditions','Compare training checkpoints'],
 ['Evaluation and Demonstration','A reproducible demonstration of the trained policy.','Select the best checkpoint','Evaluate across multiple trials','Test robustness','Work on integration with the robot control pipeline','Document the results'],
];
const defaultSettings = {theme:'dark',start,end,rl:'20',internship:'3',applicationMax:'5',basketball:'3',running:'3',strength:'2',distance:'8',weightMin:'',weightMax:''};
export function seed():Data {
  const data:Data = {settings:{...defaultSettings},events:[],milestones:[],tasks:[],work:[],experiments:[],applications:[],runs:[],basketball:[],strength:[],routines:[],weight:[]};
  for(let date=start;date<=end;date=shift(date,1)) data.events.push(...schedule(date));
  roadmap.forEach(([title,notes,...tasks],i)=>{
    const milestone=id();
    const date=shift('2026-12-14',i*7);
    data.milestones.push({id:milestone,title,notes,date,end:shift(date,6)});
    tasks.forEach(title=>data.tasks.push({id:id(),milestone,title,priority:'Medium',status:'To do',subtasks:''}));
  });
  data.routines = [
    {id:id(),title:'Upper body',exercises:'Dumbbell floor press\nOne-arm dumbbell rows\nDumbbell shoulder press\nLateral raises\nBicep curls\nOverhead triceps extensions'},
    {id:id(),title:'Lower body',exercises:'Goblet squats\nDumbbell Romanian deadlifts\nBulgarian split squats\nCalf raises\nPlanks'},
  ];
  return data;
}
export function minutes(row:Row) {
  const toMinutes=(time:string)=>{const [h,m]=(time || '').split(':').map(Number);return h*60+m;};
  return Math.max(0,toMinutes(row.finish)-toMinutes(row.time)) || 0;
}
export const number = (value:string|undefined) => Number(value) || 0;
export const sum = (rows:Row[],key:string) => rows.reduce((total,row)=>total+number(row[key]),0);
export const pace = (row:Row) => {
  const seconds=Math.round(number(row.duration)*60/number(row.distance));
  return Number.isFinite(seconds) && seconds>0 ? Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0') : '—';
};
export function metrics(data:Data, date:string, through = shift(date,6)) {
  const within=(value:string)=>Boolean(value && value>=date && value<=through);
  const completed=data.events.filter(row=>within(row.date) && row.done==='yes');
  const actual=(table:'work'|'runs'|'basketball'|'strength',category:Category)=>{
    const logs=data[table].filter(row=>within(row.date));
    return {logs, plan:completed.filter(row=>row.category===category && !data[table].some(log=>log.eventId===row.id))};
  };
  const work=actual('work','rl'), run=actual('runs','running'), ball=actual('basketball','basketball'), strength=actual('strength','strength');
  const strengthSessions=new Set(strength.logs.map(row=>row.eventId || row.date+'|'+(row.session || '')));
  return {
    rl:(sum(work.logs,'duration')+work.plan.reduce((total,row)=>total+minutes(row),0))/60,
    internship:data.applications.filter(row=>within(row.applied)).length,
    basketball:ball.logs.length+ball.plan.length,
    running:run.logs.length+run.plan.length,
    distance:sum(run.logs,'distance')+sum(run.plan,'distance'),
    strength:strengthSessions.size+strength.plan.length,
  };
}
export function parse(raw:string):Data {
  const source=JSON.parse(raw);
  const isRow=(row:unknown):row is Row=>Boolean(row && typeof row==='object' && !Array.isArray(row) && Object.values(row).every(value=>typeof value==='string'));
  const validDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value || '') && dateKey(day(value))===value;
  if (!source || typeof source!=='object' || !isRow(source.settings) || !validDate(source.settings.start) || !validDate(source.settings.end) || source.settings.end<source.settings.start) throw Error('Choose a valid BreakOS backup.');
  for (const table of tables) {
    if (!Array.isArray(source[table]) || !source[table].every((row:unknown)=>isRow(row) && Boolean(row.id)) || new Set(source[table].map((row:Row)=>row.id)).size!==source[table].length) throw Error('The backup contains invalid '+table+' records.');
    for (const row of source[table] as Row[]) {
      for (const key of ['date','deadline','applied','follow','end']) if (row[key] && !validDate(row[key])) throw Error('The backup contains an invalid date.');
      if (table==='events' && (!validDate(row.date) || !Object.hasOwn(categories,row.category))) throw Error('The backup contains an invalid activity.');
    }
  }
  return {...source,settings:{...defaultSettings,...source.settings}};
}
