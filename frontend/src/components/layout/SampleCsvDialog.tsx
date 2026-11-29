import { useEffect, useRef } from "react";
import { Download, X } from "lucide-react";
import metaHeavy from "../../data/sample-csv/meta-heavy.csv?raw";
import leanMix from "../../data/sample-csv/lean-mix.csv?raw";

const samples = [
  { name: "Meta-heavy budget", filename: "meta-heavy.csv", csv: metaHeavy, description: "₹50L spend · ₹85L paid revenue" },
  { name: "Lean channel mix", filename: "lean-mix.csv", csv: leanMix, description: "₹40L spend · ₹1.00 Cr paid revenue" },
];

export function SampleCsvDialog({ close, load }: { close: () => void; load: (csv: string, name: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);

  return <dialog className="drawer" ref={dialog} onCancel={close} aria-labelledby="sample-csv-title"
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="drawer-content">
      <div className="drawer-heading">
        <h2 id="sample-csv-title">Sample CSVs</h2>
        <button className="action" onClick={close} aria-label="Close sample CSVs"><X size={19} /></button>
      </div>
      <p className="muted">Load an example for the selected brand and compare the dashboard. Each example replaces the current scenario.</p>
      <ul className="csv-samples">
        {samples.map(sample => <li key={sample.filename}>
          <div><strong>{sample.name}</strong><p>{sample.description}</p></div>
          <div className="csv-sample-actions">
            <button className="action" onClick={() => load(sample.csv, sample.name)} aria-label={`Load ${sample.name}`}>Load sample</button>
            <a className="action" href={`data:text/csv;charset=utf-8,${encodeURIComponent(sample.csv)}`}
              download={sample.filename} aria-label={`Download ${sample.name} CSV`}><Download size={15} /> CSV</a>
          </div>
        </li>)}
      </ul>
    </div>
  </dialog>;
}
