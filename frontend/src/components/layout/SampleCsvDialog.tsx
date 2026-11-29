import { Button } from "../ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "../ui/sheet";
import { Download, X } from "lucide-react";
import metaHeavy from "../../data/sample-csv/meta-heavy.csv?raw";
import leanMix from "../../data/sample-csv/lean-mix.csv?raw";
import campaignPerformance from "../../data/sample-csv/campaign-performance-1000.csv?raw";

const samples = [
  { name: "Campaign performance", filename: "campaign-performance-1000.csv", csv: campaignPerformance,
    description: "1,000 rows · ₹50L spend · ₹1.15 Cr paid revenue" },
  { name: "Meta-heavy budget", filename: "meta-heavy.csv", csv: metaHeavy, description: "₹50L spend · ₹85L paid revenue" },
  { name: "Lean channel mix", filename: "lean-mix.csv", csv: leanMix, description: "₹40L spend · ₹1.00 Cr paid revenue" },
];

export function SampleCsvDialog({ close, load }: { close: () => void; load: (csv: string, name: string) => void }) {
  return <Sheet open onOpenChange={open => { if (!open) close(); }}>
    <SheetContent className="drawer" showCloseButton={false}>
    <div className="drawer-content">
      <div className="drawer-heading">
        <SheetTitle>Sample CSVs</SheetTitle>
        <Button variant="outline" className="action" onClick={close} aria-label="Close sample CSVs"><X size={19} /></Button>
      </div>
      <SheetDescription>Load an example for the selected brand and compare the dashboard. Each example replaces the current scenario.</SheetDescription>
      <ul className="csv-samples">
        {samples.map(sample => <li key={sample.filename}>
          <div><strong>{sample.name}</strong><p>{sample.description}</p></div>
          <div className="csv-sample-actions">
            <Button variant="outline" className="action" onClick={() => load(sample.csv, sample.name)} aria-label={`Load ${sample.name}`}>Load sample</Button>
            <Button variant="outline" className="action" asChild><a href={`data:text/csv;charset=utf-8,${encodeURIComponent(sample.csv)}`}
              download={sample.filename} aria-label={`Download ${sample.name} CSV`}><Download size={15} /> CSV</a></Button>
          </div>
        </li>)}
      </ul>
    </div>
    </SheetContent>
  </Sheet>;
}
