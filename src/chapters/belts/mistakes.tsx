import type { Sketches } from "../../review/MistakeDiagram";

const flat="普通平带摩擦传动。";
const area="减小，因为带与轮接触面积变大。";
const inverse="0.4 圈，按小轮齿数除以大轮齿数。";
const radius="2 rad，因为半径除以收带长度。";

export default {
  overview:({option,force})=>({
    label:option===flat?"平带靠摩擦传力，齿形带按节距逐齿啮合":"预紧可提高摩擦力上限，紧边与松边的伸长量仍不同",
    hints:{
      [flat]:"对比两处接触面。平带靠摩擦传力，会有弹性滑动。同步带正常啮合时，一个带齿对应一个齿槽。",
      "把圆带的初拉力增大就能保证精确速比。":"预紧能减小整体打滑的风险。传力时紧边仍比松边拉得长，进出带轮时的伸缩会引起弹性滑动。",
    },
    drawing:option===flat?<>
      <path className="diagram-blue" d="M19 28H143V45H19ZM195 28H319V45H309V56H291V45H266V56H248V45H223V56H205V45H195Z"/>
      <path d="M19 65V46H143V65M195 65V46H204V57H224V46H247V57H267V46H290V57H310V46H319V65"/>
      <path className="diagram-red" d="M55 17H103" markerEnd={force}/>
      <text x="81" y="90">平带 · 摩擦</text><text x="257" y="90">同步带 · 啮合</text>
    </>:<>
      <path className="diagram-blue" d="M32 27H174M32 76H140"/>
      {[0,1,2,3,4].map(i=><path key={i} d={"M"+(32+35.5*i)+" 19v16M"+(32+27*i)+" 68v16"}/>)}
      <path className="diagram-guide" d="M140 43V62M174 43V62"/>
      <path className="diagram-red" d="M140 52H174" markerEnd={force}/>
      <text x="251" y="32">紧边伸长多</text><text x="251" y="81">松边伸长少</text>
    </>,
  }),
  "belt-mechanics":({option,arrow})=>({
    label:option===area?"半径相同，包角从一百二十度增至一百六十度，接触弧变长":"初拉力固定时，包角增大使张力比上限与最大有效拉力一同增大",
    hints:{
      [area]:"沿蓝弧量小轮的接触范围。包角增大，可用的摩擦弧更长，打滑前能承受的张力差更大。",
      "不变，只由初拉力决定。":"初拉力固定只限定两边张力之和。包角增大使允许的张力比变大，同一个和可以分出更大的差。",
    },
    drawing:<>
      {[60,167].map((x,i)=><g key={x} transform={"translate("+x+" 41)"}>
        <circle r="29" className="diagram-guide"/>
        <path className="diagram-blue" strokeLinecap="butt" style={{strokeWidth:5}}
          d={i?"M-5.04 -28.56A29 29 0 0 0 -5.04 28.56":"M-14.5 -25.11A29 29 0 0 0 -14.5 25.11"}/>
        <path d={i?"M-5.04 -28.56L0 0L-5.04 28.56":"M-14.5 -25.11L0 0L-14.5 25.11"}/>
        <text x="0" y="52">{i?160:120}°</text>
      </g>)}
      <path className="diagram-blue" d="M98 41H124" markerEnd={arrow}/>
      {option===area?<><text x="268" y="36">接触弧变长</text><text x="268" y="65">上限增大</text></>:<>
        <path className="diagram-blue" d="M218 23H318M218 49H318"/>
        <path className="diagram-red" d="M283 15V31M298 41V57"/>
        <text x="268" y="83">和定，差增</text></>}
    </>,
  }),
  "timing-belt":({option})=>({
    label:option===inverse?"大轮转一圈通过五十个齿距，小轮每圈通过二十个齿距":"五十个齿距可拆成两个二十和一个十，十齿正好是小轮半圈",
    hints:{
      [inverse]:"题目给的是大轮转一圈。先数出 50 个齿距，再除以小轮每圈的 20 个齿距。0.4 圈对应的是小轮转一圈时的大轮转数。",
      "2 圈，因为同步带每次只能传递整数圈。":"小轮转两圈只通过 40 个齿距。剩下 10 个齿距恰好占小轮半圈，啮合并不要求带轮转完一整圈。",
    },
    drawing:<>
      <text x="58" y="32">大轮 1 圈</text>
      <text x="58" y="81">小轮 2.5 圈</text>
      <rect className="diagram-blue" x="115" y="12" width="210" height="29" rx="3"/>
      <text x="220" y="32">50</text>
      {[20,20,10].map((n,i)=><g key={i}>
        <rect className={i===2?"diagram-red":"diagram-blue"} x={115+i*84} y="59" width={4.2*n} height="29" rx="3"
          fill={option!==inverse&&i===2?"var(--tint)":"none"}/>
        <text x={115+i*84+2.1*n} y="80">{n}</text>
      </g>)}
      {option===inverse && <path className="diagram-guide" d="M115 41V59M199 41V59M283 41V59M325 41V59"/>}
    </>,
  }),
  "other-belts":({option,force})=>({
    label:option===radius?"半径二十毫米，收放的十毫米弧长对应半径的二分之一，即零点五弧度":"非闭合的带端固定在轮上，转过零点五弧度就已放出十毫米的带",
    hints:{
      [radius]:"看图中红弧与蓝色半径。用弧长除以半径得到弧度，10 mm 只占 20 mm 的一半。",
      "一整圈，因为固定带端会随轮周转。":"图中的方块随轮运动，带端到达切点前只能放出有限带长。一整圈需要约 125.66 mm，题设只收了 10 mm。",
    },
    drawing:<>
      <circle cx="94" cy="54" r="40" className="diagram-guide"/>
      <path className="diagram-blue" d="M94 14V54L113.18 18.9"/>
      <path className="diagram-red" d="M94 14A40 40 0 0 1 113.18 18.9"/>
      {option===radius?<><text x="73" y="44">20</text><text x="138" y="18">10</text>
        <text x="243" y="40">φ = 弧长 / 半径</text>
        <text x="243" y="68">10 / 20 = 0.5 rad</text></>:<>
        <path d="M13 14H94M113.18 18.9A40 40 0 0 1 134 54"/>
        <rect x="129" y="49" width="10" height="10" fill="var(--board)"/>
        <path className="diagram-red" d="M46 29H13" markerEnd={force}/>
        <path className="diagram-guide" d="M139 54H185"/>
        <text x="247" y="46">固定带端</text><text x="247" y="72">行程有限</text></>}
    </>,
  }),
} satisfies Sketches;
