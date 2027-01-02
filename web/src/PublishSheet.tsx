// Publish to Community sheet (issue #6, game-side readiness only).
// Shows the eligibility checklist and recipe JSON copy/download, and
// states plainly that shared publishing is not enabled yet.
import { useState } from 'react';
import { Icon } from './Icon';
import { publishCheck, publishRecipeJson } from './publish';
import type { Post } from './localStore';

export function PublishSheet({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const [note, setNote] = useState('');
  if (!post) return null;
  const check = publishCheck(post);
  const json = check.recipe ? publishRecipeJson(check.recipe) : '';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setNote('Recipe JSON copied.');
    } catch {
      setNote('Copy was blocked here — use Download recipe JSON instead.');
    }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meme-garden-community-recipe.json';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote('Recipe JSON downloaded.');
  };

  return <div className="sheet-backdrop" onClick={onClose}>
    <section className="sheet publish-sheet" role="dialog" aria-modal="true"
      aria-label="Publish to Community" onClick={e => e.stopPropagation()}>
      <header><h2>Publish to Community</h2>
        <button onClick={onClose} aria-label="Close publish">×</button></header>
      <p className="publish-honest">
        <Icon name="lock" size={18} /> Shared publishing is <strong>not yet enabled</strong> —
        platform auth and moderation are pending, so nothing is uploaded and there is
        no live shared feed yet. This checks your post is publish-ready and exports
        the exact curated recipe Community will accept.
      </p>
      <p role="status" className={check.eligible ? 'publish-ready' : 'publish-not-ready'}>
        {check.eligible
          ? 'Publish-ready: this recipe is eligible once Community opens.'
          : 'Not publish-ready yet — see the checklist below.'}
      </p>
      <ul className="publish-checklist">
        {check.checklist.map(item => <li key={item.id} className={item.ok ? 'ok' : 'blocked'}>
          <Icon name={item.ok ? 'check' : 'lock'} size={18} />
          <span><strong>{item.label}</strong><small>{item.detail}</small></span>
        </li>)}
      </ul>
      {check.recipe && <>
        <h3>Community recipe</h3>
        <pre className="publish-json" aria-label="Community recipe JSON">{json}</pre>
        <div className="publish-actions">
          <button className="primary" onClick={copy}>
            <Icon name="copy" size={18} /> Copy recipe JSON</button>
          <button onClick={download}>
            <Icon name="download" size={18} /> Download recipe JSON</button>
        </div>
      </>}
      {note && <p role="status" className="publish-note">{note}</p>}
    </section>
  </div>;
}
