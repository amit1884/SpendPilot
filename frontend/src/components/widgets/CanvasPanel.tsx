import { lazy, Suspense } from "react";
import { useAppStore } from "../../store/useAppStore";
import { BudgetReallocatorWidget } from "./BudgetReallocatorWidget";

const widgets = {
  budget_reallocator: BudgetReallocatorWidget,
  saturation_curve: lazy(() => import("./SaturationCurveWidget").then(module => ({ default: module.SaturationCurveWidget }))),
  lingering_impact: lazy(() => import("./LingeringImpactWidget").then(module => ({ default: module.LingeringImpactWidget }))),
};

export function CanvasPanel() {
  const activeWidgets = useAppStore(state => state.activeWidgets);
  return <section className="canvas" aria-label="Scenario workspace">
    {Array.from(new Set(activeWidgets)).map(id => {
      const Widget = widgets[id];
      return Widget ? <Suspense key={id} fallback={<div className="panel panel-heading" role="status">Loading chart…</div>}>
        <Widget />
      </Suspense> : null;
    })}
  </section>;
}
