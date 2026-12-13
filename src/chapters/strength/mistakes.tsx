import type { Sketches } from "../../review/MistakeDiagram";

export default {
  overview: ({ force }) => ({
    label: "探头支架未屈服但弹性变形达 40 μm 超过 10 μm 限值，属于刚度不足",
    hints: {
      "强度失效，应按探头的偏移量计算屈服应力。": "支架并未屈服或断裂，超差的是弹性位移量，必须提高截面刚度 EI 而非只看屈服应力。",
      "未屈服就满足全部承载要求。": "精密机械除不破坏（强度）外，还必须把工作变形控制在允许误差（刚度）内。",
    },
    drawing: <>
      <path d="M42 20V86" />
      <path className="diagram-guide" d="M42 42H260" />
      <path className="diagram-blue" d="M42 42Q156 44 260 76" />
      <path className="diagram-red" d="M260 42v34" markerEnd={force} />
      <text x="292" y="64">40 μm &gt; 10 μm</text>
      <text x="148" y="95">未屈服，但刚度超差</text>
    </>,
  }),
  "axial-loading": ({ arrow }) => ({
    label: "串联两段轴力 F 相同，截面减半的一段正应力 σ = F/A 加倍",
    hints: {
      "第一段更长就一定应力更大。": "轴向正应力 σ = F/A 只取决于轴力和截面积，长度影响的是总伸长量 ΔL。",
      "两段轴力相同，所以应力也相同。": "相同轴力作用在一半面积上，单位面积承受的力（正应力）会变为两倍。",
    },
    drawing: <>
      <rect x="44" y="28" width="136" height="44" fill="var(--tint)" />
      <rect x="180" y="39" width="96" height="22" fill="var(--tint)" className="diagram-red" />
      <path className="diagram-blue" d="M276 50h40" markerEnd={arrow} />
      <text x="112" y="55">A₁</text>
      <text x="228" y="55">A₂ = A₁/2</text>
      <text x="228" y="88">σ₂ = 2σ₁</text>
    </>,
  }),
  "shear-bearing": ({ force }) => ({
    label: "中板承受全部总力 F，孔壁挤压面积按单侧投影 d·t 计算",
    hints: {
      "用 $F/(2dt)$。": "双剪是指销钉有两个剪切面，但中板只有一块厚 t 的板承受全部总力 F，挤压面积仍是 dt。",
      "用 $F/(\\pi d^2/4)$。": "πd²/4 是销钉横截面的剪切面积，不是孔壁挤压的名义投影面积 dt。",
    },
    drawing: <>
      <rect x="92" y="30" width="116" height="44" fill="var(--tint)" />
      <circle cx="150" cy="52" r="14" fill="var(--paper)" className="diagram-blue" />
      <path className="diagram-red" d="M164 38v28" strokeWidth="3" />
      <path className="diagram-red" d="M210 52h52" markerEnd={force} />
      <text x="150" y="94">中板承力 F，投影面积 A_bs = d·t</text>
      <text x="242" y="42">F</text>
    </>,
  }),
  torsion: ({ arrow }) => ({
    label: "扭转最大切应力 τ = T/W_p 与轴长无关，而总转角 φ = TL/(G I_p) 随长度加倍",
    hints: {
      "切应力和总转角都加倍。": "截面扭矩 T 与抗扭截面系数 W_p 都没变，最大切应力保持不变，只有总转角加倍。",
      "切应力减半，总转角不变。": "长度翻倍使沿轴累积的相对扭转角翻倍，切应力则不受轴长影响。",
    },
    drawing: <>
      <rect x="44" y="38" width="110" height="24" fill="var(--tint)" />
      <rect x="154" y="38" width="110" height="24" fill="var(--tint)" className="diagram-blue" />
      <path className="diagram-guide" d="M154 26v48" />
      <path className="diagram-red" d="M276 32a18 18 0 0 1 0 36" markerEnd={arrow} />
      <text x="99" y="55">L</text><text x="209" y="55">2L</text>
      <text x="170" y="92">τ 不变，φ 变为 2φ</text>
    </>,
  }),
  bending: ({ force }) => ({
    label: "集中力偶 M₀ 作用处剪力图连续，弯矩图产生等于 M₀ 的突变",
    hints: {
      "剪力和弯矩都连续。": "截开集中力偶左右两侧时，右侧平衡方程多出一个外力偶 M₀，弯矩必然发生突变。",
      "剪力按力偶大小跳跃，弯矩连续。": "力偶不提供净竖向力，因此剪力图保持连续，发生突变的是弯矩图。",
    },
    drawing: <>
      <path className="diagram-guide" d="M36 30H156M184 62H304" />
      <path className="diagram-blue" d="M36 22H156" />
      <path className="diagram-red" d="M184 62L244 28V84L304 62" />
      <path className="diagram-red" d="M244 28V84" markerEnd={force} />
      <text x="96" y="48">V 图连续</text>
      <text x="244" y="18">M 图突变 M₀</text>
    </>,
  }),
  "combined-loading": () => ({
    label: "弯扭组合按第三强度理论合成当量应力 σ_r3 = √(σ² + 4τ²)，不能直接标量相加",
    hints: {
      "直接把弯曲正应力和扭转切应力的绝对值相加。": "正应力与切应力方向不同，必须按主应力/最大切应力理论合成 √(σ² + 4τ²)。",
      "把扭矩和弯矩的有符号数值相加后直接与许用应力比较。": "弯矩和扭矩量纲是力矩而非应力，且两者在截面上产生的应力性质不同，不能直接相加。",
    },
    drawing: <>
      <rect x="48" y="28" width="52" height="52" fill="var(--tint)" />
      <path className="diagram-blue" d="M100 54h34M48 54H14" />
      <path className="diagram-red" d="M106 74V34M42 34v40" />
      <text x="74" y="59">σ, τ</text>
      <text x="234" y="48">σ_r3 = √(σ² + 4τ²)</text>
      <text x="234" y="74">由主应力差合成</text>
    </>,
  }),
} satisfies Sketches;
