import { useEffect, useState } from 'react';
import { freshVideo } from '../state/videohello.js';

// A video hello somebody left. Its link is asked for when it is opened.
export default function HelloVideo({ job, from }) {
  const [url, setUrl] = useState();
  useEffect(() => { let gone = false; freshVideo(job).then(u => { if (!gone) setUrl(u); }); return () => { gone = true; }; }, [job]);
  if (url === undefined) return <p role="status">Opening the video.</p>;
  return url ? <video src={url} controls playsInline aria-label={`A video from ${from}`} /> : <p>The video won’t open right now. Try again in a bit.</p>;
}
