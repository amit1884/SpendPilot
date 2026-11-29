import { ArrowRight, ArrowUpRight, ChartNoAxesCombined, FlaskConical, Layers3, LogIn, Sparkles } from "lucide-react";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { brands } from "../../data/brands";
import { evaluate, initialSpend } from "../../lib/mmmEngine";
import { formatINR } from "../../lib/formatters";

const demoDetails = [
  { brand: brands[0], label: "Skincare", accent: "lilac", Icon: FlaskConical },
  { brand: brands[1], label: "Sneakers", accent: "mint", Icon: Layers3 },
];

interface GuestLandingProps {
  busy: boolean;
  invite: boolean;
  onAccount: (signup: boolean) => void;
  onDemo: (id: string) => void;
  error: string;
}

export function GuestLanding({ busy, invite, onAccount, onDemo, error }: GuestLandingProps) {
  const example = brands[0];
  const metrics = evaluate(example, initialSpend(example));

  return <main className="guest-landing">
    <section className="guest-hero" aria-labelledby="guest-title">
      <div className="guest-copy">
        <span className="guest-product"><Sparkles size={16} aria-hidden="true" />AI Growth CFO for D2C brands</span>
        <h1 id="guest-title">Make every ad rupee count.</h1>
        <p>Find where your ad budget is underperforming, compare budget scenarios, and see what your next rupee could earn.</p>
        <div className="guest-account-actions">
          <Button className="guest-create" disabled={busy} onClick={() => onAccount(true)}>
            Create an account <ArrowRight size={17} aria-hidden="true" />
          </Button>
          <Button variant="outline" className="guest-sign-in" disabled={busy} onClick={() => onAccount(false)}>
            <LogIn size={16} aria-hidden="true" /> Sign in
          </Button>
          {!invite && <Button variant="link" className="guest-demo-link" disabled={busy} onClick={() => onDemo(example.id)}>Try a demo</Button>}
        </div>
      </div>

      <div className="guest-preview" aria-label="AuraSkin sample dashboard">
        <div className="guest-preview-heading">
          <span className="guest-preview-icon"><ChartNoAxesCombined size={20} aria-hidden="true" /></span>
          <div><h2>Growth overview</h2><p>AuraSkin India · sample data</p></div>
        </div>
        <div className="guest-preview-metrics">
          <div><span>Monthly ad spend</span><strong>{formatINR(metrics.totalSpend)}</strong></div>
          <div><span>Projected revenue</span><strong>{formatINR(metrics.totalRevenue)}</strong></div>
        </div>
        <div className="guest-preview-channels">
          <h3>Spend by channel</h3>
          {example.channels.map(channel => <div className="guest-preview-row" key={channel.id}>
            <span>{channel.id === "qcomm" ? "Quick Commerce" : channel.name}</span>
            <div className="guest-preview-track" aria-hidden="true">
              <div style={{ width: `${100 * channel.currentSpend / metrics.totalSpend}%`, background: channel.color }} />
            </div>
            <strong>{formatINR(channel.currentSpend)}</strong>
          </div>)}
        </div>
      </div>
    </section>

    {!invite && <section className="guest-demos" aria-labelledby="guest-demos-title">
      <div className="guest-demos-heading">
        <h2 id="guest-demos-title">Explore a demo workspace</h2>
        <p>Use sample data to try the audit, budget planner, and sales projections.</p>
      </div>
      <div className="guest-demo-grid">
        {demoDetails.map(({ brand, label, accent, Icon }) => (
          <Card key={brand.id} className="guest-demo-card">
            <span className={`guest-demo-icon ${accent}`}><Icon size={21} aria-hidden="true" /></span>
            <div className="guest-demo-info">
              <h3>{brand.name}</h3>
              <p>{label} · {formatINR(evaluate(brand, initialSpend(brand)).totalSpend)} monthly spend</p>
            </div>
            <Button variant="outline" className="guest-demo-button" disabled={busy} onClick={() => onDemo(brand.id)}>
              Try {brand.name}<ArrowUpRight size={16} aria-hidden="true" />
            </Button>
          </Card>
        ))}
      </div>
    </section>}
    {error && <p className="guest-error" role="alert">{error}</p>}
  </main>;
}
