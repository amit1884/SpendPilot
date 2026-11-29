import { Badge } from "./components/ui/badge";
import { Card } from "./components/ui/card";
import { FlaskConical } from "lucide-react";
import { ChatPanel } from "./components/chat/ChatPanel";
import { Header } from "./components/layout/Header";
import { WorkspaceBar } from "./components/layout/WorkspaceBar";
import { KpiRibbon } from "./components/layout/KpiRibbon";
import { CanvasPanel } from "./components/widgets/CanvasPanel";
import { useAppStore } from "./store/useAppStore";

export default function App() {
  const access = useAppStore(state => state.access);
  const imported = useAppStore(state => state.imported);
  return <>
    <Header />
    <WorkspaceBar />
    {!access || (!access.demo && !imported) ? <main className="workspace">
      <Card className="panel workspace-start">
        <h1>{access ? "Upload your data" : "Start with SpendPilot"}</h1>
        <p>{access
          ? "Use Upload CSV to add monthly channel, spend, and paid revenue data. Then save the scenario to your workspace."
          : "Choose a demo workspace to explore sample data, or sign in to work with your own numbers."}</p>
        {access && <p>Use channel IDs meta, search, youtube, or qcomm. Forecasts use preset curve shapes calibrated to your upload.</p>}
      </Card>
    </main> :     <main className="workspace">
      <div className="workspace-title">
        <div><h1>Growth overview</h1><p>Track channel efficiency and model smarter budget decisions.</p></div>
        <Badge variant="secondary" className="dataset"><FlaskConical size={14} />{access.demo ? "Demo dataset" : "Workspace data"}</Badge>
      </div>
      <KpiRibbon />
      <div className="workspace-grid"><ChatPanel /><CanvasPanel /></div>
    </main>}
  </>;
}
