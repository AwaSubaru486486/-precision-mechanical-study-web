import { Dial, type Setting } from "../../experiments/Board";
import { Digits } from "../../experiments/Digits";
import "./controls.css";

export function decimal(n:number, dp=2) {
  const text = n.toFixed(dp);
  return Number(text)===0 ? (0).toFixed(dp) : text;
}

export function Num({n, dp=2, width=6}:{n:number;dp?:number;width?:number}) {
  return <Digits columns={width}>{decimal(n,dp)}</Digits>;
}

// Use a fixed readout beside each dial, including on the narrow tracing sheet.
export function Meter({dp=0,...dial}:Setting & {
  min:number; max:number; step?:number; name:string; unit:string; dp?:number;
}) {
  return <div className="drive-meter">
    <Dial {...dial}/>
    <span><Num n={dial.value} dp={dp} width={dp?5:3}/>{dial.unit}</span>
  </div>;
}
