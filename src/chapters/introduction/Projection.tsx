const clamp=(x:number)=>Math.min(1,Math.max(x,0));
const ink="var(--ink)", blue="var(--board)", red="var(--vermilion)";

export default function Travel({t}:{t:number}) {
  const a=clamp(t-1), b=clamp(t-2), c=clamp(t-3), d=clamp(t-4);
  return <>
    <g opacity={clamp((t-.7)*3.34)*(1-a)}>
      <path d="M351 158V96H296M632 205V122H609" stroke={ink} fill="none" strokeWidth="2"/>
      <text x="240" y="80">工作台</text><text x="551" y="101">手轮</text>
    </g>
    <g opacity={a*(1-c)}>
      <path d="M58 272H614" stroke={ink} strokeWidth="6"/>
      <path d="M79 224H656" stroke={blue} strokeWidth="16"/>
      <path d="M128 224H584" stroke="var(--on-solid, white)" strokeDasharray="4 12" strokeDashoffset={-b*128} strokeWidth="14"/>
      <rect x="607" y="181" width="63" height="86" fill={ink}/>
      <path d="M616 155C695 118 717 285 659 295" stroke={red} strokeWidth="4" markerEnd="url(#ptr0)" fill="none"/>
      <g transform={'translate('+(-96+128*b)+' 0)'}>
        <rect x="254" y="129" width="204" height="51" fill={blue}/>
        <rect x="320" y="180" width="72" height="79" fill="var(--gold)"/>
        <path d="M292 99h127" stroke={red} strokeWidth="4" markerEnd="url(#ptr0)"/>
        <text x="320" y="72">进给</text>
      </g>
      <text x="360" y="361" className="math-line" textAnchor="middle">位移 = 转数 × 导程</text>
    </g>
    <g opacity={c}>
      <path d="M65 250H655M488 92V276" stroke={ink} strokeWidth="2" strokeDasharray="8 4"/>
      {Array.from({length:19},(_,i)=><path key={i} strokeWidth="2" stroke={ink} d={'M'+(68+30*i)+' 249v-'+(i%2===0?28:14)}/>)}
      <path d="M247 249V123" stroke={red} strokeWidth="4"/>
      <path d="M488 192H250" stroke={red} fill="none" markerEnd="url(#ptr0)" strokeWidth="4"/>
      <text x="247" y="109" textAnchor="middle" fill="var(--force-label, #b5330d)">实测 9.992</text><text x="488" y="70" textAnchor="middle">指令 10.000</text>
      <text x="360" y="300" textAnchor="middle">局部放大 · 单位 mm</text>
      <text opacity={d} className="math-line" x="360" y="390" textAnchor="middle">Δ = −0.008 mm = −8 μm</text>
    </g>
  </>;
}
