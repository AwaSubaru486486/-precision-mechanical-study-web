import "./mechanisms.css";

// Both kinematics chapters store all selections in Board's pinned value.
export function Choices({names,active,choose}: {
  names:readonly string[]; active:(i:number)=>boolean; choose:(i:number)=>void;
}) {
  return <div className="mechanism-choices">{names.map((name,i)=>
    <button type="button" key={name} aria-pressed={active(i)} onClick={()=>choose(i)}>{name}</button>)}</div>;
}
