import type { Trial } from "../../experiments/Forecast";
import { Digits } from "../../experiments/Digits";

export const trials = {
  position: {
    prompt:"指令保持 10.000 mm，实测变成 10.006 mm。偏差怎么变？",
    options:["变成 +6 μm","变成 −6 μm","仍为 −8 μm"],correct:0,target:6,
    reason:"工作台多走了 0.006 mm。实测值减去指令值为正，换算成微米为 +6 μm。",
    setting: x => <>实测 <Digits columns={6}>{(10+x/1000).toFixed(3)}</Digits> mm</>,
    calculate:value=>[<><Digits columns={6}>{(10+value/1000).toFixed(3)}</Digits> − 10.000 = <Digits columns={6}>{(value/1000).toFixed(3)}</Digits> mm</>],
  },
} satisfies Record<string, Trial>;
