import type { Sketches } from "../../review/MistakeDiagram";

const translation="直动滚子从动件。";
const velocity="速度跳变，加速度连续。";
const centres="直接把滚子中心连成实体轮廓。";
const forward="将点绕凸轮轴心逆时针转过 φ。";
const smooth="实际轮廓仍光滑，因为两半径相等。";

export default {
  overview: ({option,force})=>({
    label:option===translation?"杆长固定，滚子中心绕固定铰沿圆弧摆动":"杆端的圆形滚子与凸轮相切，接触点位于滚子边缘",
    hints:{
      [translation]:"按住左侧固定铰，想象杆摆到虚线位置。滚子中心到铰心的距离不变，走的是圆弧。",
      "摆动平底从动件。":"摆动判断正确。再看接触点，接触端有能绕自身轴转动的圆形滚子，平底端则用一段平面接触。",
    },
    drawing:<>
      <path d="M26 94L38 78L50 94ZM20 94H56"/>
      <path className="diagram-blue" d="M38 78L118 18"/>
      <circle cx="38" cy="78" r="5" fill="var(--paper)"/>
      <circle cx="118" cy="18" r="13" fill="var(--tint)" className="diagram-blue"/>
      <circle cx="118" cy="18" r="2.8" fill="currentColor"/>
      {option===translation?<><path d="M38 78H138" className="diagram-guide"/>
        <circle cx="138" cy="78" r="13" className="diagram-guide"/>
        <path className="diagram-red" d="M118 18A100 100 0 0 1 138 78" markerEnd={force}/>
        <text x="242" y="42">固定铰 → 摆动</text>
        <text x="242" y="69">圆心沿弧线走</text></>:<>
        <path d="M78 84Q118 -22 158 84"/>
        <circle cx="118" cy="31" r="3.5" fill="var(--vermilion)" stroke="none"/>
        <path className="diagram-red" d="M175 31H123" markerEnd={force}/>
        <text x="249" y="35">滚子接触点</text>
        <text x="249" y="69">平底端对照</text>
        <path className="diagram-blue" d="M249 76V91M223 91H275"/>
      </>}
    </>,
  }),
  "follower-motion":({option,force})=>({
    label:option===velocity?"半程速度两段在峰值相接，加速度由正跳到负":"半程位移两段在半行程处相切，加速度由正跳到负",
    hints:{
      [velocity]:"看左图的峰顶。速度从两边趋向同一个值，折线的斜率却换了符号，所以跳变的是加速度。",
      "位移跳变，速度连续。":"两段位移曲线在半行程处相切，位置和斜率都接得上。右图的加速度从正值直接换成负值。",
    },
    drawing:<>
      <path d="M28 12V78H155M191 12V78M191 46H322"/>
      <path className="diagram-guide" d="M90 11V80M255 10V81"/>
      <path className="diagram-blue" d={option===velocity?"M28 78L90 18L152 78":"M28 78Q59 78 90 48T152 18"}/>
      <circle cx="90" cy={option===velocity?18:48} r="3.5" fill="var(--vermilion)" stroke="none"/>
      <path className="diagram-blue" d="M191 18H255M255 74H319"/>
      <path className="diagram-red" d="M255 18V74" markerEnd={force}/>
      <text x="14" y="24">{option===velocity?"v":"s"}</text>
      <text x="177" y="24">a</text>
      <text x="90" y="99">{option===velocity?"速度连续":"位移连续"}</text>
      <text x="255" y="99">半程加速度跳变</text>
    </>,
  }),
  "graphical-profile":({option,force})=>({
    label:option===centres?"滚子中心的虚线与下方蓝色工作包络相隔一个滚子半径":"从滚子中心沿公法线向内取一个半径，斜向极径与法线不重合",
    hints:{
      [centres]:"虚线穿过滚子中心。若把凸轮做到这里，滚子会陷入实体。让实线只与各滚子相切，就得到了工作轮廓。",
      "沿每条极径向外增加一个滚子半径。":"从 P 向凸轮一侧沿公法线退到 Q。虚线 OP 通常不垂直于轮廓，沿它外移还会选错一侧。",
    },
    drawing:<>
      {[39,82,125].map(x=><circle key={x} cx={x} cy="37" r="21" opacity={x===82||option===centres?1:.32}/>)}
      <path className="diagram-guide" d="M10 37H155"/>
      <path className="diagram-blue" d="M10 58H155"/>
      <path className="diagram-red" d="M82 37V58" markerEnd={force}/>
      {option===centres?<><text x="243" y="34">理论轮廓 · 圆心</text>
        <text x="243" y="65">工作轮廓 · 内包络</text>
        {[39,82,125].map(x=><circle key={x} cx={x} cy="37" r="2.5" fill="currentColor"/>)}</>:<>
        <path className="diagram-guide" d="M24 87L82 37L118 6"/>
        <path d="M82 50H90V58"/>
        <text x="15" y="98">O</text><text x="73" y="30">P</text><text x="82" y="78">Q</text>
        <text x="243" y="39">OP 是极径</text><text x="243" y="66">PQ 沿公法线</text></>}
    </>,
  }),
  "analytical-profile":({option,force})=>({
    label:option===forward?"凸轮逆时针转，尖点相对凸轮绕 O 顺时针反转同样的角":"未反转的尖点已提升 s，反转只改变方向，向径不变",
    hints:{
      [forward]:"把坐标纸贴在凸轮上。纸逆时针转时，原导路相对纸顺时针转，图中红弧就是反转方向。",
      "将点沿原来的竖直方向再平移 s。":"先沿原导路量一次 s，得到点 P。再绕 O 转到 A，检验 OP = OA。多加一次 s 会改变向径。",
    },
    drawing:<>
      <path className="diagram-blue" d="M80 20L44 80L113.96 81.18"/>
      <path className="diagram-red" d="M80 20A69.97 69.97 0 0 1 113.96 81.18" markerEnd={force}/>
      <circle cx="44" cy="80" r="3.5" fill="var(--paper)"/>
      <text x="30" y="94">O</text><text x="67" y="20">P</text><text x="131" y="87">A</text>
      {option===forward?<><path className="diagram-guide" d="M44 80H80V20"/>
        <text x="140" y="40">−φ</text>
        <text x="248" y="40">原转向 ↺</text><text x="248" y="69">反转方向 ↻</text></>:<>
        <path className="diagram-guide" d="M80 80V40"/>
        <path className="diagram-red" d="M80 40V20" markerEnd={force}/>
        <text x="91" y="36">s</text><text x="242" y="40">先提升到 P</text><text x="242" y="69">OP = OA</text></>}
    </>,
  }),
  "cam-sizing":({option})=>({
    label:option===smooth?"外凸理论曲率半径和滚子半径同为十二毫米，实际半径减至零":"外凸段向曲率中心偏移，半径相减，内凹段远离曲率中心，半径相加",
    hints:{
      [smooth]:"从外凸段的理论曲率半径中扣掉滚子半径，余下 0 mm。要留出圆滑的工作面，滚子半径必须更小。",
      "只有内凹段会出现尖点。":"先找曲率中心。外凸段的工作点向中心靠近，半径相减，内凹段则远离中心，半径相加。",
    },
    drawing:option===smooth?<>
      <path className="diagram-blue" d="M30 67H123M30 60V74M123 60V74"/>
      <path className="diagram-red" d="M123 45H30M123 38V52M30 38V52"/>
      <text x="76" y="31">滚子 12</text><text x="76" y="93">曲率半径 12</text>
      <text x="242" y="43">12 − 12 = 0 mm</text><text x="242" y="70">外凸段变尖</text>
    </>:<>
      <path className="diagram-guide" d="M23 60Q78 -20 133 60M197 13Q252 93 307 13"/>
      <path className="diagram-blue" d="M23 75Q78 -5 133 75M197 28Q252 108 307 28"/>
      <path className="diagram-red" d="M78 20V35M252 53V68"/>
      <circle cx="78" cy="58" r="3" fill="currentColor"/>
      <circle cx="252" cy="15" r="3" fill="currentColor"/>
      <text x="78" y="96">外凸 · 相减</text><text x="252" y="96">内凹 · 相加</text>
    </>,
  }),
} satisfies Sketches;
