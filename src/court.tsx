import {useState} from 'react';
import {shootingSets} from './shooting';
import type {Row} from './data';

const angles=[0,34,72,108,146,180];
const arc=218;
const close=100;
const point=(radius:number,degrees:number)=>{
  const angle=degrees*Math.PI/180;
  return [250-radius*Math.cos(angle),40+radius*Math.sin(angle)];
};
const coordinates=(pair:number[])=>pair.map(value=>value.toFixed(2)).join(' ');
const boundary=[[0,40],[0,209],[162,310],[338,310],[500,209],[500,40]];
const outsideLabels=[[32,114],[67,251],[250,285],[433,251],[468,114]];
const spots=['Left','Left wing','Center','Right wing','Right'];
const threes=['Left corner','Left wing','Top','Right wing','Right corner'];
const zones=[
  ...spots.map((spot,i)=>{
    const from=angles[i],to=angles[i+1];
    const corners=i===1?' L 0 310':i===3?' L 500 310':'';
    return {
      id:'three-'+i,label:threes[i]+' three',
      shape:'M '+coordinates(point(arc,from))+(i===0?'':' L '+coordinates(boundary[i]))+
        (i===0?' L 32 0 L 0 0 L 0 40':'')+
        corners+' L '+coordinates(boundary[i+1])+
        (i===4?' L 500 0 L 468 0':'')+' L '+coordinates(point(arc,to))+
        ' A '+arc+' '+arc+' 0 0 1 '+coordinates(point(arc,from))+' Z',
      labelPoint:outsideLabels[i],
    };
  }),
  ...spots.map((spot,i)=>{
    const from=angles[i],to=angles[i+1];
    return {id:'mid-'+i,label:spot+' mid-range',
      shape:'M '+coordinates(point(close,from))+(i===0?' L 150 0 L 32 0':'')+' L '+coordinates(point(arc,from))+
        ' A '+arc+' '+arc+' 0 0 0 '+coordinates(point(arc,to))+
        (i===4?' L 468 0 L 350 0':'')+' L '+coordinates(point(close,to))+' A '+close+' '+close+' 0 0 1 '+coordinates(point(close,from))+' Z',
      labelPoint:point(155,(from+to)/2),
    };
  }),
  {id:'close',label:'Close range',shape:'M 150 40 A 100 100 0 0 0 350 40 L 350 0 L 150 0 Z',labelPoint:[250,99]},
];
export const zoneName=(id?:string)=>zones.find(zone=>zone.id===id)?.label||'Zone unspecified';
type Totals={makes:number;attempts:number};

export function ShotCourt({selected,onSelect,totals}:{selected?:string;onSelect:(zone:string)=>void;totals?:Map<string,Totals>}) {
  return <svg className="shot-court" viewBox="0 0 500 310" role="group" aria-label="Half-court shooting zones">
    {zones.map(({id,label,shape,labelPoint:[x,y]})=>{
      const stats=totals?.get(id);
      const percentage=stats?.attempts?Math.round(stats.makes/stats.attempts*100):undefined;
      const shade=percentage===undefined?undefined:'hsl('+Math.round(percentage*1.25)+' 48% 29%)';
      return <g key={id}>
        <path d={shape} className={selected===id?'selected-zone':undefined} style={shade?{fill:shade}:undefined}
          role="button" aria-label={label+(stats?' · '+stats.makes+'/'+stats.attempts+' · '+percentage+'%':'')}
          aria-pressed={selected===id} tabIndex={0} onClick={()=>onSelect(id)}
          onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelect(id);}}}/>
        <text x={x} y={y}>{totals?(percentage===undefined?'–':percentage+'%'):id.startsWith('three')?'3':id.startsWith('mid')?'2':'Rim'}</text>
      </g>;
    })}
    <g className="court-lines" aria-hidden="true">
      <path d="M 0 0 H 500 V 310 H 0 Z M 170 0 V 170 H 330 V 0 M 190 170 A 60 60 0 0 1 310 170 M 220 20 H 280"/>
      <circle cx="250" cy="40" r="9"/>
    </g>
  </svg>;
}

export function ZoneStats({sessions}:{sessions:Row[]}) {
  const [selected,setSelected]=useState<string>();
  const totals=new Map<string,Totals>();
  let unspecified=0;
  for(const session of sessions){
    for(const set of shootingSets(session)){
      const attempts=Number(set.attempts);
      if(!attempts)continue;
      if(!set.zone||!zones.some(zone=>zone.id===set.zone)){unspecified+=attempts;continue;}
      const total=totals.get(set.zone)||{makes:0,attempts:0};
      totals.set(set.zone,{makes:total.makes+Number(set.makes),attempts:total.attempts+attempts});
    }
  }
  const stat=selected?totals.get(selected):undefined;
  const ranked=zones.filter(zone=>totals.has(zone.id)).sort((a,b)=>{
    const left=totals.get(a.id)!,right=totals.get(b.id)!;
    return right.makes/right.attempts-left.makes/left.attempts||right.attempts-left.attempts;
  });
  return <>
    <ShotCourt selected={selected} onSelect={setSelected} totals={totals}/>
    <p className="zone-detail" aria-live="polite">{selected?zoneName(selected)+' · '+(stat?stat.makes+'/'+stat.attempts+' made · '+(stat.makes/stat.attempts*100).toFixed(1)+'%':'No shots logged'):'Tap a zone to see its makes and attempts.'}</p>
    {ranked.length>0&&<details className="zone-breakdown"><summary>Zone breakdown</summary><ul>{ranked.map(zone=>{
      const {makes,attempts}=totals.get(zone.id)!;
      return <li key={zone.id}><button type="button" onClick={()=>setSelected(zone.id)}>{zone.label}</button><span>{makes}/{attempts} · {(makes/attempts*100).toFixed(1)}%</span></li>;
    })}</ul></details>}
    {unspecified>0&&<p className="muted">{unspecified} attempts without a zone</p>}
  </>;
}
