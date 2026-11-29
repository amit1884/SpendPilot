import { useEffect, useRef } from "react";
import { X } from "lucide-react";

const beats = [
  ["0:00", "The hook", "Open AuraSkin India. The blended number hides the fact that the next rupee in one channel can earn much less than in another."],
  ["0:40", "Waste audit", "Run the waste audit. Point out the flagged spend and compare current spend with the Diminishing Returns curve."],
  ["1:30", "Reallocate the budget", "Run the reallocation prompt and apply the plan. The total budget stays fixed while projected revenue updates."],
  ["2:20", "Stress-test a 20% cut", "Run the 20% cut prompt and show the retained revenue. Open the YouTube scenario and compare week one with weeks two through four."],
];

export function DemoScriptDrawer({ close }: { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog className="drawer" ref={dialog} onCancel={close} aria-labelledby="pitch-title"
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="drawer-content">
      <div className="drawer-heading"><h2 id="pitch-title">Pitch script</h2><button className="action" onClick={close} aria-label="Close pitch script"><X size={19} /></button></div>
      <p className="muted">Three-minute SpendPilot walkthrough</p>
      <ol>{beats.map(([time, title, copy]) => <li key={time}><span>{time}</span><div><strong>{title}</strong><p>{copy}</p></div></li>)}</ol>
    </div>
  </dialog>;
}
