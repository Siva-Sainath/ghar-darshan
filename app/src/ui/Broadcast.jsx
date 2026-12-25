import { useEffect, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Phone, SkipForward, Play } from 'lucide-react';
import Scene from './Scene.jsx';
import Picture from './Picture.jsx';
import data from '../data/raichand.json';
import { bulletinFor } from '../core/bulletin.js';
import { useStore, set, director, voice, audienceOf, membersOf, storiesOf, consentOf } from '../state/store.js';

export const useOnAir = () => useSyncExternalStore(director.subscribe, director.get);
export const SPEAKERS = { tara: 'Tara', bunty: 'Bunty, from the sofa', station: 'Station Didi', album: 'Album Uncle' };
// Small house jokes that are never about a relative.
const HOUSE = ['Lost: one steel dabba. Mother is asking', 'Terrace weather: pickle jars are out, so no rain is permitted', 'Biscuit tin opened. Sewing thread found inside', 'Guests who said “we will leave now” are still at the door'];

export default function Broadcast() {
  const s = useStore(), air = useOnAir(), calm = useReducedMotion();
  const members = membersOf(s), audience = audienceOf(s), me = members.find(m => m.id === s.viewer);
  const bulletin = bulletinFor(audience, storiesOf(s), members, consentOf(s));
  const { story, at, tape } = air, tender = story?.show === 'tender';
  const replay = at === 'replay' && tape, onStory = (at === 'story' || at === 'justin') && story;
  const person = story && members.find(m => m.id === story.by);
  const caller = person ?? members.find(m => m.id === me.prefs.close[0]) ?? members.find(m => m.id !== me.id);
  const [eggTaps, setEggTaps] = useState(0);
  const tickerItems = [...bulletin.items.map(x => x.story.headline), ...(tender ? [] : HOUSE)];

  // Thump the set three times, as everyone once did.
  useEffect(() => { if (eggTaps >= 3) { voice.cue('thump'); const t = setTimeout(() => setEggTaps(0), 2200); return () => clearTimeout(t); } }, [eggTaps]);

  return (
    <section className={`tv ${tender && at !== 'idle' ? 'tv-tender' : ''} ${replay ? 'tv-replay' : ''} text-${me.prefs.text}`} aria-label="Family TV">
      <div className="studio" aria-hidden="true" onClick={() => setEggTaps(n => n + 1)}><i /><i /><i /></div>

      <div className="window">
        <AnimatePresence mode="wait">
          {replay ? (
            <motion.div key="tape" className="vcr" initial={{ scale: .6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: .6, opacity: 0 }}>
              <div className="vcr-frame"><Picture story={tape} /><span className="vcr-play">PLAY ▶</span><span className="vcr-year">{tape.year}</span></div>
              <p>From the family album</p>
            </motion.div>
          ) : onStory ? (
            <motion.div key={story.id + air.beat} className="window-inner" initial={calm ? { opacity: 0 } : { x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .3 }}>
              {air.beat === 'sidekick' || air.beat === 'ask' ? <Scene story={story} /> : (
                <figure className="photo"><Picture story={story} />
                  <figcaption>{story.photo ? 'Sent from the family chat' : 'Our artist’s drawing'}</figcaption></figure>
              )}
            </motion.div>
          ) : at === 'idle' || at === 'signoff' || at === 'off' ? (
            <motion.div key="rundown" className="rundown" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <h2>{me.name}’s channel tonight</h2>
              <ol>{bulletin.items.map(({ story: x, why }) => (
                <li key={x.id}><button onClick={() => director.play(x)}><Picture story={x} /><span><b>{x.headline}</b><small>{why}</small></span><Play size={16} /></button></li>
              ))}</ol>
              {!bulletin.items.length && <p>All quiet at home. That is also good news.</p>}
              {bulletin.skipped.length > 0 && <p className="skipped">{bulletin.skipped.length} more left out to suit you</p>}
              <button className="pill" onClick={() => director.start()}>Play the bulletin</button>
            </motion.div>
          ) : at === 'open' && !calm ? null : (
            <motion.div key="bug" className="bigbug" initial={{ scale: .8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
              <b>घर दर्शन</b><span>Ghar Darshan</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {at === 'justin' && !calm && (
          <motion.div key="lift" className="lift" initial={{ x: '40vw', y: '10vh', scale: .8, opacity: 0 }} animate={{ x: 0, y: 0, scale: 1, opacity: 1 }} exit={{ scale: 1.1, y: 80, opacity: 0 }} transition={{ type: 'spring', duration: .9, bounce: .2 }}>
            <b>Just in</b><p>{story.source}</p><small>{person?.name}, in the family chat</small>
          </motion.div>
        )}
        {at === 'between' && !calm && <motion.div key="wipe" className="wipe" initial={{ x: '-110%' }} animate={{ x: '110%' }} transition={{ duration: .75, ease: 'easeInOut' }} />}
        {at === 'open' && !calm && (
          <motion.div key="toran" className="toran" exit={{ opacity: 0 }}>
            {[0, 1].map(side => <motion.div key={side} className={`toran-half toran-${side}`} initial={{ x: 0 }} animate={{ x: side ? '102%' : '-102%' }} transition={{ delay: 1.1, duration: 1, ease: 'easeInOut' }} />)}
            <motion.h1 initial={{ scale: .7, opacity: 0 }} animate={{ scale: 1, opacity: [0, 1, 1, 0] }} transition={{ duration: 2.5 }}>घर दर्शन<small>Ghar Darshan</small></motion.h1>
          </motion.div>
        )}
        {eggTaps >= 3 && <motion.div key="static" className="static" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}><p>Rukawat ke liye khed hai<small>Better now? It always is after three thumps.</small></p></motion.div>}
      </AnimatePresence>

      <div className="lower">
        <AnimatePresence mode="wait">
          {(onStory && at === 'story' || replay) && (
            <motion.div key={replay ? tape.id : story.id} className="third" initial={{ x: '-105%' }} animate={{ x: 0 }} exit={{ x: '-105%' }} transition={{ duration: .45, ease: [.16, 1, .3, 1] }}>
              <span className="kicker">{replay ? `Replay · ${tape.year}` : air.justIn ? 'Just in' : tender ? 'A quiet moment' : 'From home'}</span>
              <h1>{replay ? tape.headline : story.headline}</h1>
              {!replay && <p className="why">{air.why}</p>}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="under">
          <p className="caption" aria-live="polite">{air.speaker && <><b>{SPEAKERS[air.speaker]}</b> {air.line}</>}{air.beat === 'ask' && story && <><b>Tonight</b> {story.ask}</>}</p>
          <div className="actions">
            <button className="call" onClick={() => set({ sheet: { call: caller.id, story: story?.id } })}><Phone size={16} /> Call {caller.name}</button>
            {(onStory || replay) && <button className="round" aria-label="Next story" onClick={() => director.skip()}><SkipForward size={18} /></button>}
          </div>
        </div>
      </div>

      {!tender && <div className="ticker" aria-hidden="true"><b>Ghar ticker</b><div><span style={{ animationDuration: `${tickerItems.join('').length / 6}s` }}>{[0, 1].map(k => tickerItems.map(t => <em key={k + t}>{t}</em>))}</span></div></div>}
    </section>
  );
}
