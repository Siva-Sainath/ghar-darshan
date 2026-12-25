import { stepsFor } from '../core/team.js';

// How one message became news, step by step, with who did each one.
export default function How({ result, spoken, words, wrote }) {
  const steps = stepsFor(result, { spoken, words, wrote });
  if (!steps.length) return null;
  return (
    <details className="how">
      <summary>How this became news</summary>
      <ol>{steps.map((s, i) => <li key={i}><b>{s.runs}</b><span>{s.did}</span></li>)}</ol>
    </details>
  );
}
