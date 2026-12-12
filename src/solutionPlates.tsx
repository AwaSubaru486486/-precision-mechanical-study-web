// Overlay coordinates use the public redrawn figure's own viewBox. The source
// remains available for comparison and for the independent annotation pad.
import { useId } from "react";

type Segment = [number,number,number,number];
type Label = [number,number,string];
type Step = {
  title:string; start:number;
  forces?:Segment[]; reactions?:Segment[];
  arms?:string; axis?:string; labels?:Label[];
};
type Guide = {height:number; steps:Step[]};
const guides:Record<string,Guide> = {
  "exercise-3":{height:205,steps:[
    {title:"用三角形面积求合力",start:0,axis:"M225 109V53L385 109Z",forces:[[278,29,278,109]],labels:[[311,40,"50 N"]]},
    {title:"从 A 量到合力作用线",start:1,forces:[[278,29,278,109]],arms:"M65 125v15m0-8H278m0-7v15",labels:[[163,119,"4/3 m"]]},
    {title:"核对绕 A 的转向",start:2,forces:[[278,29,278,109],[91,65,104,82]],axis:"M32 84Q53 37 91 65",labels:[[159,60,"顺时针"]]},
  ]},
  "exercise-4":{height:303,steps:[
    {title:"沿 AB 找杆力的作用线",start:0,axis:"M52 54H402",arms:"M261 54V116",labels:[[218,92,"0.2 m"]]},
    {title:"换到左侧铰点取矩",start:2,axis:"M82 54H368",arms:"M82 54V240",labels:[[124,154,"0.6 m"]]},
  ]},
  "exercise-5":{height:323,steps:[
    {title:"隔离球，找两个接触法线",start:0,forces:[[169,129,169,213]],reactions:[[119,129,169,129],[208,161,151,115]],labels:[[194,220,"重力"]]},
    {title:"隔离杆，绕 A 取矩",start:1,forces:[[294,55,201,55],[208,161,254,199]],arms:"M119 270L208 161M119 270V55",labels:[[217,39,"绳拉力"]]},
    {title:"检查接触点是否在杆上",start:3,axis:"M119 270L294 55",arms:"M169 129L208 161",labels:[[248,182,"接触点"]]},
  ]},
  "exercise-6":{height:305,steps:[
    {title:"把梯子看成整体，对 C 取矩",start:0,forces:[[272,134,272,218]],reactions:[[101,246,101,155],[345,246,345,155]],arms:"M101 259v16m0-8H345m0-8v16M272 231v14m0-7H345m0-7v14",labels:[[223,292,"2l cos α"],[310,226,"a cos α"]]},
    {title:"单独看左腿，对 A 取矩",start:2,axis:"M101 246L223 55",forces:[[142,182,240,182]],reactions:[[101,246,101,155]],arms:"M223 55V182",labels:[[239,123,"h"]]},
  ]},
  "exercise-7":{height:340,steps:[
    {title:"看连杆对活塞的作用",start:0,axis:"M205 198L275 58",reactions:[[275,58,362,58],[275,58,275,8]],labels:[[359,86,"200 N"],[235,30,"400 N"]]},
    {title:"换到曲柄，分力反向",start:1,forces:[[205,198,119,198],[205,198,205,288]],arms:"M205 198H275V268",labels:[[132,181,"200 N"],[164,271,"400 N"]]},
    {title:"用顺时针力偶平衡",start:3,axis:"M205 198L275 268",forces:[[340,247,340,268]],arms:"M276 206Q332 206 340 247",labels:[[361,193,"60 N·m"]]},
  ]},
  "exercise-8":{height:338,steps:[
    {title:"把绳力移到 E 点",start:0,forces:[[217,236,126,236],[217,236,217,321]],axis:"M217 53L367 145"},
    {title:"隔离竖杆，对 D 取矩",start:1,axis:"M217 53V236",forces:[[217,236,126,236]],reactions:[[217,53,133,53],[217,53,217,8]],labels:[[111,77,"水平分力"]]},
    {title:"合成 D 点铰链反力",start:2,reactions:[[217,145,336,145],[217,145,217,108]],labels:[[310,170,"Dₓ"],[242,102,"Dᵧ"]]},
  ]},
  "exercise-9":{height:285,steps:[
    {title:"把滑轮换成两个力",start:0,axis:"M61 151H385",forces:[[169,151,81,151],[169,151,169,231]],labels:[[104,132,"1800 N"],[169,253,"1800 N"]]},
    {title:"对 A 取矩，比较力臂",start:1,axis:"M61 225H385M61 218V232M385 218V232M385 151L291 57",arms:"M61 179H169M61 172V186M169 172V186",forces:[[169,151,169,207]],reactions:[[385,151,385,55]],labels:[[116,201,"0.2 m"],[274,245,"0.6 m"],[217,194,"1800 N"],[410,101,"600 N"]]},
    {title:"沿两个方向求 A 点反力",start:3,reactions:[[61,151,61,68],[61,151,141,151],[385,151,303,151],[385,151,385,72]],forces:[[169,151,169,222],[169,151,147,151]],labels:[[112,81,"1200 N"],[97,176,"2400 N"],[335,176,"600 N"],[410,101,"600 N"]]},
  ]},
  "exercise-10":{height:408,steps:[
    {title:"找凸轮接触法线",start:0,forces:[[302,237,302,138]],arms:"M280 295V355H302V237",labels:[[323,155,"Q"],[291,377,"c"]]},
    {title:"对照两个力偶的力臂",start:1,forces:[[302,237,302,138],[114,125,114,192],[178,163,178,209]],reactions:[[114,125,171,125],[178,163,121,163]],arms:"M237 125V163M146 238H302",labels:[[253,152,"b"],[220,258,"a"]]},
    {title:"核对竖向平衡和临界条件",start:3,forces:[[146,18,146,74],[114,125,114,193],[178,163,178,215]],reactions:[[302,237,302,138]],labels:[[323,155,"Q"],[85,187,"fN"],[207,205,"fN"]]},
  ]},
  "exercise-11":{height:365,steps:[
    {title:"看砖块两侧的摩擦力",start:0,forces:[[220,230,220,300]],reactions:[[91,235,91,160],[349,235,349,160]],labels:[[126,179,"60 N"],[311,179,"60 N"]]},
    {title:"单独看左爪，对 C 取矩",start:1,forces:[[91,235,21,235],[91,235,91,306]],reactions:[[220,113,220,24]],arms:"M91 77H220M128 70V85M128 113V235",labels:[[107,63,"30"],[174,63,"95"],[142,183,"b"]]},
    {title:"用法向力检查夹紧条件",start:3,reactions:[[91,235,180,235],[349,235,260,235]],labels:[[166,218,"N"],[277,218,"N"]]},
  ]},
};

export function plateFor(asset:string) {
  const key = /^assets\/statics\/(exercise-\d+)-diagram\.svg$/.exec(asset)?.[1];
  return key ? guides[key] : undefined;
}

export function PlateOverlay({guide,index}:{guide:Guide;index:number}){
  const id=useId();
  const step=guide.steps[index];
  if(!step) return null;
  return <svg className="solution-layer" viewBox={"0 0 440 "+guide.height} aria-hidden="true">
    <g key={index} fill="none" strokeLinejoin="round" strokeWidth="3">
      {step.axis && <path stroke="var(--blue)" d={step.axis}/>}
      {step.arms && <path stroke="var(--copper)" strokeDasharray="6 3" d={step.arms}/>}
      {[step.forces,step.reactions].map((arrows,i)=><g key={i} color={i?"var(--blue)":"var(--vermilion)"}>
        <defs><marker id={id+i} markerWidth="4" markerHeight="4" refX="4" refY="2" orient="auto">
          <path fill="currentColor" stroke="none" d="M0 0L4 2 0 4Z"/>
        </marker></defs>
        {arrows?.map(([x,y,u,v],j)=><path key={j} d={'M'+x+' '+y+'L'+u+' '+v} stroke="currentColor" markerEnd={"url(#"+id+i+")"}/>)}
      </g>)}
      {step.labels?.map(([x,y,label],i)=><text x={x} y={y} key={i} textAnchor="middle" fill="var(--ink)" stroke="var(--paper)" paintOrder="stroke">{label}</text>)}
    </g>
  </svg>;
}
