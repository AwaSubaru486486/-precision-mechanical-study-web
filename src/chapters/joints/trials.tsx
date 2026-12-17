import type { Trial } from "../../experiments/Forecast";
import { keyStrength, lapJoint, mounts, optical, pressFit } from "../../experiments/structures";
import { Num } from "../cams/Controls";

// Classify each example by both object and the means of disassembly.
export const examples=[
  ["平键装轮毂","侧面传矩，轴肩定位。拆轮毂后检查键侧间隙与同轴度。"],
  ["胶接搭板","胶层传剪。拆开会破坏胶层，重装前要重做表面处理。"],
  ["压圈装镜片","靠肩面定位，压圈沿轴向夹紧。拆装后复查偏心和倾斜。"],
  ["粘固镜片","胶层传力并保持调心位置。拆卸会破坏胶层，重装需重新定心并控制固化收缩。"],
];
export const fasteners=["普通平键","螺钉","销钉"];
export const cases=[["侧面挤压","横截面剪切"],["定位防转","防松"],["定位销","保安销"]];
export const caseNotes=[
  ["受力侧的工作高度取 h/2，沿轴向长度取实际工作长度 l。","沿轴与毂的分界切开，剪切面积为 bl。"],
  ["端部嵌入凹坑，靠几何阻挡防止轮毂相对轴转动。","止动垫片一端固定，另一端折起贴紧螺钉头，阻止螺钉回转。"],
  ["圆柱销配合铰制孔，限制两板相对平移。还要用第二定位要素防转。","过载时让销先在交界面剪断，切断传力路径。更换前先查明过载原因。"],
];

export type KeyBench={T:number;d:number;b:number;h:number;l:number;mode:number;view:number};
export const baseKey:KeyBench={T:80,d:40,b:10,h:8,l:15,mode:0,view:0};
export function keyValue({T,d,b,h,l,mode,view}:KeyBench) {
  return (((((mode*2+view)*100+d)*100+b)*100+h)*100+l)*1000+T;
}
export function keyBench(v:number) {
  const config={
    T:v%1000,l:Math.floor(v/1e3)%100,h:Math.floor(v/1e5)%100,b:Math.floor(v/1e7)%100,
    d:Math.floor(v/1e9)%100,view:Math.floor(v/1e11)%2,mode:Math.floor(v/2e11),
  };
  const {T,d,b,h,l}=config;
  return {config,...keyStrength(T,d,b,h,l)};
}

export const fitValue=(delta:number,length:number,mode:number)=>mode*10000+length*100+delta;
export function fit(v:number) {
  const mode=Math.floor(v/10000),length=Math.floor(v/100)%100,delta=v%100;
  return {mode,length,delta,...pressFit(delta,length),...lapJoint(length,mode===2)};
}

export const lensValue=(load:number,temp:number,mode:number)=>mode*1000000+(temp+60)*1000+load;
export function lens(v:number) {
  const mode=Math.floor(v/1e6), temp=Math.floor(v/1000)%1000-60, load=v%1000;
  return {mode,temp,load,...optical(load,temp,mode)};
}

export const trials={
  overview:{
    prompt:"镜片调心后用固化胶层固定。按正常拆装能否保留原联接来分，属于哪一类？",
    options:["光学可拆","光学不可拆","机械可拆"],correct:1,target:3,
    reason:"镜片是光学件。分离时要破坏胶层，即使玻璃完好也得重新调心、施胶。",
    setting:v=>examples[v][0],
    calculate:v=>[<>{v<2?"机械":"光学"}零件 · {v%2?"不可拆":"可拆"}联接</>,examples[v][1]],
  },
  key:{
    prompt:"T = 120 N·m，d = 40 mm，键宽 10 mm、高 8 mm、工作长 15 mm。许用挤压 100 MPa、剪切 60 MPa，先到哪条界限？",
    options:["剪切","同时到达","挤压"],correct:2,target:keyValue({...baseKey,T:120}),
    reason:"圆周力为 6000 N。挤压只用半个键高，工作面积 60 mm²，恰达 100 MPa。剪切面有 150 mm²，只承受 40 MPa。",
    setting:v=>{
      const {T,d,b,h,l,mode,view}=keyBench(v).config;
      return mode?<>{fasteners[mode]} · {cases[mode][view]}</>:<>T = {T} N·m，d = {d} mm，b × h × l = {b} × {h} × {l} mm</>;
    },
    calculate:v=>{
      const {config:{b,h,l,mode,view},force,pressure,shear,state}=keyBench(v);
      return mode?[caseNotes[mode][view]]:[
        <>F = 2000T / d ≈ <Num n={force} width={8}/> N</>,
        <>σₚ = F / ({h/2} × {l}) ≈ <Num n={pressure} width={6}/> MPa</>,
        <>τ = F / ({b} × {l}) ≈ <Num n={shear}/> MPa　{state}</>];
    },
  },
  permanent:{
    prompt:"保持直径过盈 20 μm，配合长度从 20 mm 加到 40 mm。均匀接触模型中，压强和极限转矩怎样变？",
    options:["压强不变，转矩加倍","压强加倍","两者不变"],correct:0,target:fitValue(20,40,0),
    reason:"相同材料和内外径下，压强由过盈决定。接触长度加倍，圆柱面面积加倍，摩擦力矩也加倍。",
    setting:v=>{const {mode,length,delta}=fit(v);return <>{mode?mode===2?"偏心剥离":"理想剪切":<>δ = {delta} μm</>}　l = {length} mm</>;},
    calculate:v=>{
      const {mode,length,pressure,torque,mean,peak}=fit(v);
      return mode?[<>平均{mode===2?"正":"剪"}应力 = 600 / (20 × {length}) ≈ <Num n={mean}/> MPa</>,
        mode===2?<>拉伸边缘再计入弯矩，峰值约 <Num n={peak}/> MPa</>:"理想均匀剪切忽略端部集中。"]
        :[<>p = Eδ [1 − (d/D)²] / (2d) = <Num n={pressure}/> MPa</>,
          <>T = 0.12pπd²l / 2000 ≈ <Num n={torque} width={7}/> N·m</>];
    },
  },
  optical:{
    prompt:"压圈固紧，初始径向间隙 12 μm，半径 30 mm。镜筒线胀系数比玻璃大 16 × 10⁻⁶/K。降温 25 K 后还剩多少？",
    options:["24 μm","0 μm","−12 μm"],correct:1,target:lensValue(60,-25,0),
    reason:"降温时金属收缩更多，每降低 1 K 减少 0.48 μm。用半径计算单边余量，刚好消隙。继续冷却会径向夹紧。",
    setting:v=>{const {mode,temp,load}=lens(v);return <>{mounts[mode]}　ΔT = {temp} K　F = {load} N</>;},
    calculate:v=>{
      const {gap,area,load,pressure,reserve,redundant}=lens(v);
      return [<>自由间隙 = 12 + 0.48 ΔT = <Num n={gap}/> μm</>,
        <>含让位量 <Num n={reserve}/> μm　{redundant?"发生附加约束":"无附加约束"}</>,
        <>边缘均压 = {load} / {area} ≈ <Num n={pressure}/> MPa</>];
    },
  },
} satisfies Record<string,Trial>;
