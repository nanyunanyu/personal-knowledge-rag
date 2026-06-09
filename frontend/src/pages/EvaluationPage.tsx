import { ChartNoAxesColumn } from "lucide-react";

import type { EvaluationCopy } from "../uiCopy";

export function EvaluationPage({ copy }: { copy: EvaluationCopy }) {
  return (
    <section className="surface page-card">
      <div className="empty-state editorial">
        <ChartNoAxesColumn size={36} aria-hidden="true" />
        <p className="eyebrow">{copy.eyebrow}</p>
        <h2>{copy.title}</h2>
        <p>{copy.description}</p>
      </div>
    </section>
  );
}
