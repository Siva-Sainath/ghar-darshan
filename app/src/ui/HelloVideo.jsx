import { useEffect, useState } from 'react';
import { freshVideo } from '../state/videohello.js';
import { seeFilm } from '../state/sync.js';

// A video hello somebody left: their own recording, or the one Sarvam put in another language.
export default function HelloVideo({ video, from }) {
  const [url, setUrl] = useState();
  useEffect(() => {
    let gone = false, made;
    const own = video.startsWith('own:');
    (own ? seeFilm(video.slice(4)).then(b => b && (made = URL.createObjectURL(b))) : freshVideo(video)).then(u => { if (!gone) setUrl(u || null); });
    return () => { gone = true; if (made) URL.revokeObjectURL(made); };
  }, [video]);
  if (url === undefined) return <p role="status">Opening the video.</p>;
  return url ? <video src={url} controls playsInline aria-label={`A video from ${from}`} /> : <p>This video won’t open right now. Try again in a bit.</p>;
}
