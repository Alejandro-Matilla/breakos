import type {Row} from './data';

export type ShootingSet = {makes:string;attempts:string;zone?:string};
export const emptySet: ShootingSet = {makes:'',attempts:''};

export function shootingSets(row:Row):ShootingSet[] {
  if(row.shootingSets){
    try {
      const sets:unknown = JSON.parse(row.shootingSets);
      if(Array.isArray(sets)&&sets.every(set=>typeof set?.makes==='string'&&typeof set?.attempts==='string')) return sets;
    } catch {
      // Older totals are still available if the set details cannot be read.
    }
  }
  return Number(row.attempts)>0?[{makes:row.makes||'0',attempts:row.attempts}]:[];
}

export function recordSets(row:Row,sets:ShootingSet[]):Row {
  let makes=0, attempts=0;
  const saved=sets.filter(set=>set.makes!==''||set.attempts!=='').map((set,index)=>{
    const made=Number(set.makes);
    const taken=Number(set.attempts);
    if(set.makes===''||!Number.isSafeInteger(made)||!Number.isSafeInteger(taken)||made<0||taken<1||made>taken){
      throw Error('Set '+(index+1)+' needs a whole number of makes from zero up to the number of attempts.');
    }
    makes+=made;
    attempts+=taken;
    return {makes:String(made),attempts:String(taken),zone:set.zone||undefined};
  });
  return {...row,makes:String(makes),attempts:String(attempts),shootingSets:JSON.stringify(saved)};
}
