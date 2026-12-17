import type { Guide } from "../../figures/solutionPlates";

// The polar construction is drawn at 5 px/mm around (230,228).
// N lies on the horizontal through O, ON = 5 ds/dφ = 100/π pixels.
const normalFoot = 230+100/Math.PI;
const minRadius = (100/Math.PI)/Math.tan(25*Math.PI/180);
const limitY = 228-minRadius;

export default {
  "exercise-8":{
    asset:"exercise-8-diagram.svg", viewBox:[0,0,680,276],
    note:"用「看补图」对照反转轮廓。蓝线标出本步作图依据，橙虚线用于比较，红箭头指出升程侧或尺寸。",
    steps:[
      {start:0,title:"把四段位移对应到轮廓上的 A、B、C、D",
        axis:"M65 230L203 85H341L433 230H617",
        arms:"M203 85V230M341 85V230M471.33 85V230",
        labels:[[52,210,"A"],[203,65,"B"],[341,65,"C"],[433,205,"D"],[617,210,"A"]]},
      {start:3,title:"比较升程各点，取 A 点升程侧的压力角",
        axis:"M65 230L203 85",arms:"M65 230H203V85",
        forces:[[65,230,103.07,190]],labels:[[98,156,"0° 右侧"],[138,216,"π/2 rad"],[245,165,"10 mm"],[386,48,"s′ = 20/π mm/rad"]]},
      {start:5,title:"用 25° 反算最小基圆半径，再代回起点",
        axis:"M65 230L203 85",arms:"M65 230V85H203",
        forces:[[65,230,103.07,190]],labels:[[130,217,"A 点 s = 0"],[425,44,"rᵦ ≥ (20/π) / tan 25°"]]},
    ],
    supplement:{
      asset:"exercise-8-profile.svg", block:2, viewBox:[0,0,460,452],
      steps:[
        {axis:"M230 118V388M134.74 283L230 228H390",
          arms:"M230 118A110 110 0 1 1 230 338A110 110 0 1 1 230 118",
          labels:[[152,103,"0° / 360°"],[416,210,"90°"],[269,401,"180°"],[85,275,"240°"]]},
        {axis:"M230 118L"+normalFoot+" 228",arms:"M230 118V228H"+normalFoot+"M230 176A58 58 0 0 0 246.12 173.71",
          labels:[[302,158,"升程侧法线"],[300,188,"16.14°"],[265,249,"N"],[325,288,"ON = 20/π mm"]]},
        {axis:"M230 228V"+limitY+"L"+normalFoot+" 228Z",
          arms:"M230 "+limitY+"A"+minRadius+" "+minRadius+" 0 0 1 "+(230+minRadius)+" 228",
          labels:[[273,149,"新起点"],[314,179,"25°"],[265,249,"N"],[292,292,"新基圆下界 13.65 mm"]]},
      ],
    },
  },
  "exercise-9":{
    asset:"exercise-9-diagram.svg",viewBox:[0,0,490,440],
    note:"每毫米对应 2.55 个图上单位。P 表示已提升、尚未反转的点。几何坐标向上为正，图上纵坐标向下增加。",
    steps:[
      {start:0,title:"由偏距求初高，沿原导路提升 5 mm",
        axis:"M215 237H291.5V135Z", arms:"M291.5 122.25L215 237M301 122.25H357M301 135H357",
        forces:[[291.5,135,291.5,122.25]],
        labels:[[399,134,"s = 5 mm"],[319,115,"P"],[124,184,"q = 40 mm"],[131,210,"e = 30 mm"]]},
      {start:2,title:"顺时针反转 60°，从 OA₀ 量到 OA",
        axis:"M291.5 135L215 237L352.63 245.88M268.55 165.6A89.25 89.25 0 0 1 304.06 242.74",
        arms:"M215 237L253.25 303.25L352.63 245.88M268.55 237A53.55 53.55 0 0 1 241.78 283.38",
        labels:[[125,185,"θₐ = 56.82°"],[128,212,"rₐ = 54.08 mm"],[391,326,"φ = 60°"]]},
      {start:4,title:"把 A 逆转回 P，复核偏距与高度",
        axis:"M352.63 245.88A137.92 137.92 0 0 0 291.5 122.25M215 237H291.5V122.25",
        arms:"M215 237L352.63 245.88M215 237L291.5 122.25",
        reactions:[[308.56,135.69,291.5,122.25]],
        labels:[[316,111,"P"],[405,169,"逆转 60°"],[124,189,"P (30, 45)"],[124,214,"单位 mm"]]},
    ],
  },
} satisfies Record<string, Guide>;
