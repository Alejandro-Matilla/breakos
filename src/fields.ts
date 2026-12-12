import {categories, priorities, statuses, type Table} from './data';
import type {Field} from './ui';
const text = (key:string,label:string,required=false):Field=>({key,label,required});
const date = (key:string,label:string,required=false):Field=>({key,label,type:'date',required});
const numeric = (key:string,label:string,required=false,min=0,step='any'):Field=>({key,label,type:'number',required,min,step});
const note = (key='notes',label='Notes'):Field=>({key,label,type:'textarea'});
const select = (key:string,label:string,options:Field['options']):Field=>({key,label,options,required:true});
const duration = numeric('duration','Duration (minutes)',true,0.1);
export const names:Record<Table,string> = {events:'activity',milestones:'milestone',tasks:'task',work:'work session',experiments:'experiment',applications:'application',runs:'run',basketball:'basketball session',strength:'strength exercise log',routines:'routine',weight:'weigh-in'};
export const shotFields=[numeric('makes','Shots made',true,0,'1'),numeric('attempts','Shots attempted',true,1,'1')];
export const fields:Record<Table,Field[]> = {
 events:[text('title','Activity title',true),select('category','Category',Object.entries(categories).map(([key,value])=>[key,value.name] as [string,string])),date('date','Date',true),{key:'time',label:'Start time',type:'time',required:true},{key:'finish',label:'End time',type:'time'},numeric('distance','Planned distance (km)'),note()],
 milestones:[text('title','Milestone title',true),date('date','Start date',true),date('end','End date',true),note('notes','Target outcome')],
 tasks:[text('title','Task name',true),select('priority','Priority',priorities),select('status','Status',['To do','In progress','Done']),note('subtasks','Subtasks (one per line)'),note()],
 work:[date('date','Date',true),duration,text('title','Focus',true),note('notes','Notes and technical observations')],
 experiments:[text('title','Experiment name',true),date('date','Date',true),text('algorithm','Algorithm'),numeric('duration','Training duration (minutes)'),numeric('iterations','Iterations',false,0,'1'),{key:'reward',label:'Final reward',type:'number',step:'any'},note('parameters','Hyperparameters'),note('notes','Results and observations')],
 applications:[text('company','Company',true),text('title','Position title',true),{key:'url',label:'Job URL',type:'url'},text('location','Location'),date('deadline','Application deadline'),date('applied','Date applied'),select('status','Status',statuses),select('priority','Priority',priorities),date('follow','Follow-up date'),note()],
 runs:[date('date','Date',true),numeric('distance','Distance (km)',true,0.01),duration,note()],
 basketball:[date('date','Date',true),text('title','Training type',true),duration,note()],
 strength:[date('date','Date',true),text('title','Exercise',true),numeric('weight','Weight (kg)'),numeric('sets','Sets',true,1,'1'),numeric('reps','Reps per set',true,1,'1'),text('session','Session name (optional)'),note()],
 routines:[text('title','Routine name',true),note('exercises','Exercises (one per line)')],
 weight:[date('date','Date',true),numeric('weight','Body weight (kg)',true,0.1),note()],
};
export const settingsFields:Field[] = [
 date('start','Break start',true),date('end','Break end',true),numeric('rl','RL hours per week',true,1),numeric('internship','Applications per week (minimum)',true,1,'1'),numeric('applicationMax','Applications per week (stretch)',true,1,'1'),numeric('basketball','Basketball sessions per week',true,1,'1'),numeric('running','Runs per week',true,1,'1'),numeric('strength','Strength sessions per week',true,1,'1'),numeric('distance','Comfortable run goal (km)',true,0.1),numeric('weightMin','Maintenance range minimum (kg)',false,0.1),numeric('weightMax','Maintenance range maximum (kg)',false,0.1),
];
