// Each story is shown in the style of something every Indian home has seen. Only words from the message.
import { motion } from 'motion/react';
import Picture from './Picture.jsx';

const Rows = ({ rows }) => <ul>{rows.map(([k, v]) => <li key={k}><span>{k}</span><b>{v}</b></li>)}</ul>;

export default function Scene({ story }) {
  const d = story.scene ?? { title: story.headline };
  const pic = <div className="sc-pic"><Picture story={story} /></div>;
  const body = {
    board: <><header>{d.title}</header>{pic}<div className="flaps">{d.rows?.map(([k, v], i) => <motion.div key={k} initial={{ rotateX: -90 }} animate={{ rotateX: 0 }} transition={{ delay: .15 + i * .12 }}><span>{k}</span><b>{v}</b></motion.div>)}</div></>,
    cricket: <>{pic}<div className="score"><div><b>{d.a}</b><strong>{d.score}</strong><b>{d.b}</b></div><Rows rows={d.rows ?? []} /><p>{d.tag}</p></div></>,
    truck: <><header>{d.title}</header>{pic}<p>{d.sub}</p><footer>Horn OK Please</footer></>,
    matchbox: <><header>{d.title}</header>{pic}<p>{d.sub}</p><footer>{d.corner ?? 'Ghar brand'}</footer></>,
    missing: <><header>{d.title}</header>{pic}<p>{d.sub}</p><ul>{d.rows?.map(r => <li key={r}>{r}</li>)}</ul></>,
    card: <><header>{d.title}</header>{pic}<p>{d.sub}</p>{d.rows?.map(r => <small key={r}>{r}</small>)}</>,
    topper: <><header>{d.title}</header>{pic}<p>{d.sub}</p><footer>{d.tag}</footer></>,
    tender: <>{pic}<header>{d.title}</header><p>{d.sub}</p></>,
  }[story.show] ?? <>{pic}<header>{d.title}</header></>;
  return <div className={`sc sc-${story.show}`}>{body}</div>;
}
