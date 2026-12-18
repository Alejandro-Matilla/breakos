import {useEffect, useId, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {X, Plus, Pencil, Trash2, Check} from 'lucide-react';
import {categories, type Category, type Row} from './data';

import {ShotCourt,zoneName} from './court';
import {emptySet, recordSets, shootingSets} from './shooting';

export const accent = (color:string) => ({'--accent':color} as CSSProperties);
export function Panel({title,action,children,extra=''}:{title:string,action?:ReactNode,children:ReactNode,extra?:string}) {
  return <section className={'panel '+extra}><header className="panel-head"><h2>{title}</h2>{action}</header>{children}</section>;
}
export function Progress({value,color='#aa98fd'}:{value:number,color?:string}) {
  return <div className="progress" role="progressbar" aria-label="Goal progress" aria-valuenow={Math.round(Math.max(0,Math.min(100,value)))} style={accent(color)}><span style={{width:Math.max(0,Math.min(100,value))+'%'}}/></div>;
}
export function Empty({children}:{children:ReactNode}) {
  return <p className="empty">{children}</p>;
}
export function Add({children='Add',onClick}:{children?:ReactNode,onClick:()=>void}) {
  return <button className="button" onClick={onClick}><Plus size={16}/>{children}</button>;
}
export function Actions({edit,remove}:{edit:()=>void,remove:()=>void}) {
  return <div className="actions"><button className="icon" aria-label="Edit" title="Edit" onClick={edit}><Pencil size={15}/></button><button className="icon danger" aria-label="Delete" title="Delete" onClick={remove}><Trash2 size={15}/></button></div>;
}
export function CheckButton({checked,onClick,label}:{checked:boolean,onClick:()=>void,label:string}) {
  return <button className={'check '+(checked?'checked':'')} role="checkbox" aria-checked={checked} aria-label={label} onClick={onClick}>{checked && <Check size={14}/>}</button>;
}
export function Tag({category}:{category:string}) {
  const item=categories[category as Category] || categories.personal;
  return <span className="tag" style={accent(item.color)}><i/>{item.name}</span>;
}

export type Field = {key:string,label:string,type?:string,required?:boolean,options?:string[]|[string,string][],min?:number,step?:string};
export type Edit = {title:string,row:Row,fields:Field[],shooting?:boolean,shotZone?:boolean,save:(row:Row)=>void};
export function Editor({edit,close}:{edit:Edit,close:()=>void}) {
  const [row,setRow]=useState(edit.row);
  const [error,setError]=useState('');
  const courtGroup=useId();
  const [sets,setSets]=useState(()=>edit.shooting?shootingSets(edit.row):[]);
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{dialog.current?.showModal();},[]);
  return <dialog ref={dialog} aria-modal="true" aria-labelledby="editor-title" className="dialog" onKeyDown={event=>{if(event.key==='Escape') close();}}>
    <form onSubmit={event=>{event.preventDefault();try{if(edit.shotZone&&!row.zone)throw Error('Tap the court to select a shooting zone.');edit.save(edit.shooting?recordSets(row,sets):row);close();}catch(error){setError((error as Error).message);}}}>
      <header><h2 id="editor-title">{edit.title}</h2><button type="button" className="icon" aria-label="Close editor" onClick={close}><X size={20}/></button></header>
      {edit.shotZone&&<div className="shot-picker"><ShotCourt selected={row.zone} onSelect={zone=>setRow({...row,zone})}/><p className="zone-detail" aria-live="polite">{row.zone?zoneName(row.zone):'Tap where you shot from.'}</p></div>}
      <div className="form-grid">{edit.fields.map(({key,label,type,required,options,min,step})=>{
        const props={'aria-label':label,value:row[key] || '',required,onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>)=>setRow({...row,[key]:e.target.value})};
        return <label key={key} className={type==='textarea'?'wide':''}>{label}{options ? <select {...props}>{!required && <option value="">None</option>}{options.map(option=>{const [value,text]=typeof option==='string'?[option,option]:option;return <option value={value} key={value}>{text}</option>;})}</select> : type==='textarea' ? <textarea {...props} rows={3}/> : <input {...props} type={type||'text'} inputMode={type==='number'&&step==='1'?'numeric':undefined} min={min} step={step} autoFocus={!edit.shotZone&&key===edit.fields[0].key}/>}</label>;
      })}</div>
      {edit.shooting&&<fieldset className="shooting-sets">
        <legend>Shooting sets</legend>
        {sets.map((set,index)=><div className="set-editor" key={index}><details name={courtGroup}><summary>{set.zone?zoneName(set.zone):'Choose zone for set '+(index+1)}</summary><ShotCourt selected={set.zone} onSelect={zone=>setSets(sets.map((item,i)=>i===index?{...item,zone}:item))}/></details><div className="shooting-set">
          <label>Made <input aria-label={'Set '+(index+1)+' shots made'} type="number" inputMode="numeric" min={0} step={1} value={set.makes} onChange={e=>setSets(sets.map((item,i)=>i===index?{...item,makes:e.target.value}:item))}/></label>
          <label>Attempted <input aria-label={'Set '+(index+1)+' shots attempted'} type="number" inputMode="numeric" min={1} step={1} value={set.attempts} onChange={e=>setSets(sets.map((item,i)=>i===index?{...item,attempts:e.target.value}:item))}/></label>
          <button type="button" className="icon danger" aria-label={'Remove set '+(index+1)} onClick={()=>setSets(sets.filter((_,i)=>i!==index))}><Trash2 size={16}/></button>
        </div></div>)}
        <button type="button" className="button secondary" onClick={()=>setSets([...sets,emptySet])}><Plus size={16}/> Add set</button>
      </fieldset>}
      {error && <p role="alert" className="error">{error}</p>}
      <footer><button type="button" className="button secondary" onClick={close}>Cancel</button><button className="button" type="submit">Save changes</button></footer>
    </form>
  </dialog>;
}
export type Point={label:string,value:number};
export function Chart({title,points,unit='',color='#aa98fd',line=false}:{title:string,points:Point[],unit?:string,color?:string,line?:boolean}) {
  const [active,setActive]=useState<number|null>(null);
  const selected=active!==null?points[active]:undefined;
  const labels=points.length<=7?points:points.filter((_,i)=>i===0 || i===points.length-1 || i%Math.ceil(points.length/5)===0);
  const high=Math.max(1,...points.map(p=>p.value));
  const low=line && points.length && points.every(p=>p.value>0)?Math.min(...points.map(p=>p.value))*0.96:0;
  const position=(value:number)=>(value-low)/(high-low)*80+8;
  const center=(i:number)=>(i+.5)*100/points.length;
  return <Panel title={title} extra="chart" action={<span className="muted chart-value">{selected ? selected.label+' · '+selected.value.toLocaleString(undefined,{maximumFractionDigits:2})+unit : unit.trim()}</span>}>
    {points.length ? <>
      <div className="plot" style={accent(color)} onMouseLeave={()=>setActive(null)}>
        {line && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={points.map((p,i)=>center(i)+','+(100-position(p.value))).join(' ')} vectorEffect="non-scaling-stroke" fill="none" stroke={color} strokeWidth="2"/></svg>}
        {points.map((point,i)=><button key={i} aria-label={point.label+' '+point.value+unit} onMouseEnter={()=>setActive(i)} onFocus={()=>setActive(i)} onClick={()=>setActive(i)} className="plot-slot"><span className={line?'dot':'bar'} style={line?{bottom:position(point.value)+'%'}:{height:(point.value?position(point.value):2)+'%'}}/></button>)}
      </div>
      <div className="chart-labels">{labels.map((p,i)=><span key={i}>{p.label}</span>)}</div>
    </> : <Empty>Log your first entry to see the trend.</Empty>}
  </Panel>;
}
