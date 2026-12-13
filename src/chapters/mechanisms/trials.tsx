import type { Trial } from "../../experiments/Forecast";
import { Digits } from "../../experiments/Digits";
import { disassemble, mobility } from "../../experiments/kinematics";

export const features = ["复合铰链","滚子自转","平行冗余杆"];
export const pairs = ["转动副","移动副","凸轮高副"];
export function pairSetting(value:number) {
  const kind=Math.floor(value/361);
  return {kind, position:value%361, unit:kind===1?" mm":"°"};
}
export const split = (value:number) => disassemble(value >= 3, value % 3);

export function CountLine({count}: {count:ReturnType<typeof mobility>["raw"]}) {
  return <>3 × {count.n} − 2 × <Digits columns={2}>{count.low}</Digits> − {count.high} = <Digits columns={1}>{count.freedom}</Digits></>;
}

export const trials = {
  mobility: {
    prompt:"三项都装上，保持凸轮接触，滑块的位置需要几个独立输入才能确定？",
    options:["0 个","1 个","3 个"], correct:1, target:7,
    reason:"B 处三件共销，少计一个低副会多算 2。滚子自转多算 1，等长平行杆又少算 1。把这三处逐一校正，3 − 2 − 1 + 1 = 1。",
    setting: mask => features.filter((_,i)=>mask & (1<<i)).join("、") || "基础四杆",
    calculate: mask => {
      const {raw,corrected}=mobility(mask);
      return [<>直数　<CountLine count={raw}/></>,<>复核　<CountLine count={corrected}/></>];
    },
  },
  pair: {
    prompt:"只看保持接触的凸轮和滚子，允许切向滑动。接触本身限制几个平面自由度？",
    options:["1 个","2 个","3 个"], correct:0, target:2*361+210,
    reason:"接触只约束公法线方向的相对运动。滚子还能自转，沿切向也允许相对滑动。",
    setting: value => pairs[pairSetting(value).kind],
    calculate: value => [pairSetting(value).kind===2 ? "相对自由度　3 − 1 = 2" : "相对自由度　3 − 2 = 1"],
  },
  structure: {
    prompt:"从外侧拆下一个有 4 个活动构件、6 个低副的不可再分杆组，剩余自由度会怎样？",
    options:["减少 1","不变","增加 1"],correct:1,target:4,
    reason:"这个 III 级杆组有一个三副构件和三根二副杆。它的自由度为 3 × 4 − 2 × 6 = 0，拆去后仍只需一个输入。",
    setting: value => split(value).grade+" 级机构，已拆 "+value%3+" 组",
    calculate: value => {
      const {remaining,groups}=split(value);
      return [...groups.map(g=><>{g.grade} 级　3 × {g.n} − 2 × {g.low} = {g.freedom}</>),
        <>余下　3 × {remaining.n} − 2 × <Digits columns={2}>{remaining.low}</Digits> = {remaining.freedom}</>];
    },
  },
} satisfies Record<string,Trial>;
