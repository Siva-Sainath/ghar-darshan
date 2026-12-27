import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { familyNow, nameOf, storiesOf, membersOf, showState } from '../state/store.js';
import { toldAlready, tongueNow } from '../state/telling.js';
import { paperFor, beforeSending } from '../core/paper.js';
import { PROGRAMMES } from '../core/programmes.js';
import { paperPicture, halftone } from '../ui/paperPicture.js';
import { photoSrc, shareFile } from '../ui/photo.js';
import { pictureOf } from '../core/filephoto.js';
import Face from '../ui/Face.jsx';
import Icon from '../ui/Icon.jsx';
import './paper.css';

const SENT = { shared: 'Sent on its way.', saved: 'This device can’t send files from here. It’s saved in your downloads.', stopped: 'Not sent. It’s still here when you want it.' };

// The page's words, once, for the screen, the printer and the picture.
function pageOf(state) {
  const family = familyNow(state), members = membersOf(state), viewer = state.viewer;
  const answers = [...family.reactions.map(r => ({ storyId: r.on, kind: r.kind, from: r.by })), ...state.reactions];
  const found = paperFor(viewer, storiesOf(state), members, showState(state), { answers, tree: family.tree });
  // In the reader's language where it was already told that way. Opening the paper asks nobody for anything.
  const item = story => {
    if (!story) return null;
    const told = toldAlready(story, state);
    return { story, headline: told.headline, anchor: told.anchor, ask: told.ask, lang: told.anchor === story.anchor ? undefined : tongueNow(state), from: story.by === 'desk' ? 'From the family album' : `From ${nameOf(story.by)}` };
  };
  const laddoos = found.laddoos ? `Laddoo count: ${found.laddoos} sent on this news.` : null;
  return {
    copy: `${nameOf(viewer)}’s copy`,
    edition: `${members.find(m => m.id === viewer)?.city ?? family.city} edition`,
    paper: `${family.name} · morning paper`,
    date: new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()),
    lead: item(found.lead),
    seconds: found.seconds.map(item),
    outfits: item(found.outfits),
    column: found.outfits?.by === 'poo' ? (/\b(outfits?|lehengas?|clothes|sarees?|kurtas?)\b/i.test(found.outfits.headline) ? 'Poo rates the outfits' : 'From Poo') : PROGRAMMES.style.name,
    calls: found.calls.map(c => ({ who: c.who, label: `Call ${nameOf(c.who)}`, ask: item(c.story).ask })),
    notices: [laddoos, ...found.pranks.map(p => `Prank found out: ${item(p).headline}.`), found.more > 0 ? `${found.more} more ${found.more === 1 ? 'story' : 'stories'} from home not on this page.` : null].filter(Boolean),
    about: found.about.map(nameOf),
  };
}

function Photo({ story }) {
  const [src, setSrc] = useState(null), photo = pictureOf(story);
  const label = story.sample ? 'Sample photo' : !story.photo && 'File photo';
  useEffect(() => {
    let live = true;
    halftone(photo).then(c => { if (live && c) setSrc(c.toDataURL()); });
    return () => { live = false; };
  }, [photo]);
  return (
    <figure>
      <img className={src ? undefined : 'waiting'} src={src ?? photoSrc(photo)} alt={label ? `${label} for this story` : 'Photo from the sender'} />
      {label && <figcaption>{label}</figcaption>}
    </figure>
  );
}

function Story({ item, label, className }) {
  return (
    <section className={className} lang={item.lang}>
      {label && <p className="paper-label">{label}</p>}
      <h4>{item.headline}</h4>
      <p className="paper-byline">{item.story.by !== 'desk' && <Face id={item.story.by} size={44} />}<span>{item.from}</span></p>
      {pictureOf(item.story) && !label && <Photo story={item.story} />}
      <p className="paper-text">{item.anchor}</p>
    </section>
  );
}

// `onCall` is there on the screen. On paper the same box is words alone.
function Sheet({ page, onCall }) {
  return (
    <article className={`paper-sheet${page.seconds.length || page.outfits ? '' : ' solo'}`}>
      <header>
        <p className="paper-ears"><b>{page.copy}</b><span>{page.edition}</span></p>
        <h3 className="masthead">Ghar Darshan</h3>
        <p className="paper-dateline"><span>{page.paper}</span><span>{page.date}</span></p>
      </header>
      <div className="paper-cols">
        <Story item={page.lead} className="paper-lead" />
        {(page.calls.length > 0 || page.outfits) && (
          <div className="paper-side">
            {page.calls.length > 0 && (
              <section className="paper-calls">
                <h4>Call today</h4>
                <ul>
                  {page.calls.map(c => (
                    <li key={c.who}>
                      {onCall ? <button type="button" className="btn small" onClick={() => onCall(c.who)}><Icon name="phone" size={24} />{c.label}</button> : <b>{c.label}</b>}
                      <span>{c.ask}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {page.outfits && <Story item={page.outfits} label={page.column} className="paper-column" />}
          </div>
        )}
        {page.seconds.length > 0 && <div className="paper-seconds">{page.seconds.map(s => <Story key={s.story.id} item={s} />)}</div>}
      </div>
      {page.notices.length > 0 && <footer className="paper-notices">{page.notices.map(n => <p key={n}>{n}</p>)}</footer>}
    </article>
  );
}

// A4 less its margins, in the browser's own units.
const A4 = { wide: 718, high: 1040 };
// The largest size at which the whole page still goes on one sheet. A full page stays near its own size, so it
// keeps its three columns; a thin one is printed larger.
function fitSheet(sheet) {
  for (let k = sheet.classList.contains('solo') ? 1.4 : 1.05; k > .5; k -= .05) {
    Object.assign(sheet.style, { zoom: k, width: `${A4.wide / k}px` });
    if (sheet.getBoundingClientRect().height <= A4.high) return;
  }
}

// A second copy, outside the app, which is all the printer is given.
function Printed({ page }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const fit = () => ref.current && fitSheet(ref.current.firstElementChild);
    fit();
    document.fonts.ready.then(fit);
    addEventListener('beforeprint', fit);
    return () => removeEventListener('beforeprint', fit);
  });
  return createPortal(<div className="paper-print" ref={ref} aria-hidden="true" inert><Sheet page={page} /></div>, document.body);
}

// Sending it out of the house: who it must not reach is said first, then the picture is made and shown.
function Send({ page }) {
  const [step, setStep] = useState(null);
  const [note, setNote] = useState('');
  useEffect(() => {
    const url = step?.url;
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [step?.url]);
  async function make() {
    setNote('');
    setStep({ name: 'making' });
    try {
      const file = await paperPicture(page);
      setStep({ name: 'ready', file, url: URL.createObjectURL(file) });
    } catch { setStep(null); setNote('The picture didn’t come out. Please try once more.'); }
  }
  return (
    <div className="paper-send">
      {!step && (
        <div className="choices">
          <button type="button" className="btn primary" onClick={() => (page.about.length ? setStep({ name: 'ask' }) : make())}><Icon name="send" size={24} />Send as a picture</button>
          <button type="button" className="btn" onClick={() => print()}>Print it</button>
        </div>
      )}
      {step?.name === 'ask' && (
        <div className="announce">
          <p role="status">{beforeSending(page.about)}</p>
          <div className="choices">
            <button type="button" className="btn primary" onClick={make}>Yes, make the picture</button>
            <button type="button" className="btn" onClick={() => setStep(null)}>Not now</button>
          </div>
        </div>
      )}
      {step?.name === 'making' && <p role="status">Making the picture.</p>}
      {step?.name === 'ready' && (
        <>
          <p role="status">Your picture is ready.</p>
          <img className="paper-look" src={step.url} alt="The newspaper as one picture" />
          {/* Sharing needs a fresh tap. */}
          <div className="choices">
            <button type="button" className="btn primary big" onClick={async () => setNote(SENT[await shareFile(step.file, `${page.copy}, Ghar Darshan`)])}>Share it</button>
            <button type="button" className="btn" onClick={() => { setStep(null); setNote(''); }}>Done</button>
          </div>
        </>
      )}
      {note && <p className="note" role="status">{note}</p>}
    </div>
  );
}

export default function Paper({ state, app }) {
  const page = pageOf(state);
  if (!page.lead) return (
    <>
      <p>No paper today. There is nothing from home to print yet.</p>
      <button type="button" className="btn primary" onClick={() => app.open('everyone')}><Icon name="phone" size={24} />Call someone</button>
    </>
  );
  return (
    <>
      <Sheet page={page} onCall={person => app.open('person', { person })} />
      <Send page={page} />
      <Printed page={page} />
    </>
  );
}
