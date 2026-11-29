import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { X } from "lucide-react";

const beats = [
  ["0:00", "Start with ₹50L", "Open AuraSkin India. Ask which channel should get the next rupee and show the original spend and projected revenue."],
  ["0:40", "Audit Meta spend", "Click Audit ad waste. The model flags ₹8.5L in Meta Ads. Compare its current spend with the Diminishing Returns curve."],
  ["1:30", "Reallocate the same budget", "Click Reallocate budget, then Apply Plan to Sliders. Spend stays at ₹50L while projected monthly revenue rises by about ₹1.95L."],
  ["2:20", "Test a cut and check sales timing", "Reset the workspace, then stress-test a 20% cut. The ₹40L plan retains 86.3% of original projected revenue. Reset again and use Explain YouTube sales to compare week one with weeks two to four."],
];

export function DemoScriptDrawer({ close }: { close: () => void }) {
  return <Sheet open onOpenChange={open => { if (!open) close(); }}>
    <SheetContent className="drawer" showCloseButton={false}>
    <div className="drawer-content">
      <div className="drawer-heading"><SheetTitle>Pitch script</SheetTitle><Button variant="outline" className="action" onClick={close} aria-label="Close pitch script"><X size={19} /></Button></div>
      <SheetDescription>Three-minute SpendPilot walkthrough</SheetDescription>
      <ol>{beats.map(([time, title, copy]) => <li key={time}><span>{time}</span><div><strong>{title}</strong><p>{copy}</p></div></li>)}</ol>
    </div>
    </SheetContent>
  </Sheet>;
}
