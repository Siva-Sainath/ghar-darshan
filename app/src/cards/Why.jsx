// Said quietly, afterwards, with where it comes from. A link seen in studies is called that, never proof.
export default function Why({ why }) {
  if (!why) return null;
  return (
    <details className="why-helps">
      <summary>Why this helps</summary>
      <p>{why.line}</p>
      <p><a href={why.url} target="_blank" rel="noreferrer">{why.source}</a> ({why.strength})</p>
    </details>
  );
}
