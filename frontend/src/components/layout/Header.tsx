import { Button } from "../ui/button";
import { useEffect, useRef, useState } from "react";
import { AudioLines, Clapperboard, FileSpreadsheet, RotateCcw, Upload } from "lucide-react";
import { brands, emptyWorkspaceBrand } from "../../data/brands";
import { importCsv } from "../../lib/csvParser";
import { useAppStore } from "../../store/useAppStore";
import { DemoScriptDrawer } from "./DemoScriptDrawer";
import { SampleCsvDialog } from "./SampleCsvDialog";

export function Header() {
  const brand = useAppStore(state => state.brand);
  const access = useAppStore(state => state.access);
  const imported = useAppStore(state => state.imported);
  const selectBrand = useAppStore(state => state.selectBrand);
  const reset = useAppStore(state => state.reset);
  const agentMode = useAppStore(state => state.agentMode);
  const setAgentMode = useAppStore(state => state.setAgentMode);
  const [notice, setNotice] = useState("");
  const [pitch, setPitch] = useState(false);
  const [showSamples, setShowSamples] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNotice("");
    setPitch(false);
    setShowSamples(false);
  }, [access?.workspaceId]);

  function applyCsv(csv: string, notice: string) {
    const original = access?.demo ? brands.find(item => item.id === brand.id) ?? brand : emptyWorkspaceBrand;
    selectBrand(importCsv(csv, original), true);
    setNotice(notice);
  }

  async function upload(selected: File) {
    try {
      if (selected.size > 1_000_000) throw new Error("Select a CSV smaller than 1 MB.");
      const csv = await selected.text();
      if (useAppStore.getState().access !== access || useAppStore.getState().brand !== brand) return;
      applyCsv(csv, "CSV imported. Channel projections now use your baseline.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not import this CSV.");
    }
  }

  return <div key={access?.workspaceId ?? "guest"}>
    <header className="topbar">
      <div className="topbar-inner">
        <div className="wordmark"><span className="brand-icon"><AudioLines size={21} /></span>SpendPilot<span className="wordmark-dot">.</span></div>
        {access && <div className="top-actions">
          {!access.demo && imported && <div className="agent-mode" role="group" aria-label="Agent mode">
            <Button type="button" variant="ghost" size="xs" aria-pressed={agentMode === "demo"} onClick={() => setAgentMode("demo")}>Demo Mode</Button>
            <Button type="button" variant="ghost" size="xs" aria-pressed={agentMode === "live"} onClick={() => setAgentMode("live")}>Live Agent</Button>
          </div>}
          <input ref={file} hidden type="file" accept=".csv,text/csv" aria-label="CSV file" onChange={event => {
            const selected = event.target.files?.[0];
            if (selected) void upload(selected);
            event.target.value = "";
          }} />
          <Button variant="outline" className="action" onClick={() => file.current?.click()} aria-label="Upload CSV"><Upload size={15} /><span>Upload CSV</span></Button>
          {access.demo && <Button variant="outline" className="action" onClick={() => setShowSamples(true)} aria-label="Sample CSVs" title="Sample CSVs"><FileSpreadsheet size={15} /><span>Sample CSVs</span></Button>}
          {access.demo && <Button variant="outline" className="action" onClick={() => setPitch(true)} aria-label="Pitch script"><Clapperboard size={15} /><span>Pitch script</span></Button>}
          <Button variant="outline" className="action reset" aria-label="Reset workspace" title="Reset workspace" onClick={() => { reset(); setNotice(""); }}><RotateCcw size={16} /></Button>
        </div>}
      </div>
    </header>
    {notice && <div className="notice" role="status">{notice}<Button variant="ghost" size="icon-xs" onClick={() => setNotice("")} aria-label="Dismiss notification">×</Button></div>}
    {imported && !notice && <div className="notice" role="status">Using imported channel data.</div>}
    {showSamples && <SampleCsvDialog close={() => setShowSamples(false)} load={(csv, name) => {
      applyCsv(csv, `Loaded ${name}. Compare the updated spend, revenue, and ROAS.`);
      setShowSamples(false);
    }} />}
    {pitch && <DemoScriptDrawer close={() => setPitch(false)} />}
  </div>;
}
