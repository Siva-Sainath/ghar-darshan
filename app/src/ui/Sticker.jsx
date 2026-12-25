// The things a family throws at the television. Drawn here, so they look the same on every phone.
const INK = '#3a1f2b';
const DRAW = {
  love: <path d="M24 41C10 31 5 24 5 16.500a9.500 9.500 0 0 1 19-3 9.500 9.500 0 0 1 19 3C43 24 38 31 24 41Z" fill="#e5387a" />,
  laugh: <><circle cx="24" cy="24" r="18" fill="#f9c440" /><path d="M13 25h22a11 11 0 0 1-22 0Z" fill="#7d1f2b" /><path d="M12 19l6-3M36 19l-6-3M12 19l6 2M36 19l-6 2" fill="none" /><path d="M8 25q-5 5-2 9 5 1 4-7ZM40 25q5 5 2 9-5 1-4-7Z" fill="#6cc4ee" /></>,
  clap: <><path d="M10 27l9-13q3-3 5 0l-4 7 9-10q4-2 4 2l-6 9 7-7q4-1 4 3l-6 8 4-3q4 0 2 4L27 39q-9 5-16-3Z" fill="#e9a66f" /><path d="M9 14L6 9M16 10L15 4M4 21l-3-2" fill="none" stroke="#f5b63f" /></>,
  proud: <><circle cx="16" cy="30" r="10" fill="#f0922b" /><circle cx="32" cy="30" r="10" fill="#f0922b" /><circle cx="24" cy="17" r="10" fill="#f7a93c" /><g stroke="none" fill="#a8551a"><circle cx="21" cy="14" r="1.500" /><circle cx="27" cy="19" r="1.500" /><circle cx="13" cy="30" r="1.500" /><circle cx="18" cy="34" r="1.500" /><circle cx="31" cy="29" r="1.500" /><circle cx="35" cy="34" r="1.500" /></g><path d="M3 38h42q-3 7-12 7H15q-9 0-12-7Z" fill="#dfe5ee" /></>,
  scold: <g transform="rotate(38 24 24)"><path d="M15 12q0-9 9-9t9 9q0 7-2 13t0 11q0 9-7 9t-7-9q2-5 0-11t-2-13Z" fill="#2f7fc1" /><path d="M24 11q-7 4-7 12M24 11q7 4 7 12" fill="none" stroke="#fbf1da" strokeWidth="4" /><circle cx="24" cy="11" r="2" fill="#fbf1da" /></g>,
  whistle: <><path d="M8 20h28v18q0 5-5 5H13q-5 0-5-5Z" fill="#c9d2de" /><path d="M6 20q16-10 32 0Z" fill="#eef2f7" /><path d="M36 24h10v5H36Z" fill="#33304a" /><path d="M20 15v-4h4v4Z" fill="#d9362c" /><path d="M22 7q-4-3 0-6M29 9q-1-4 4-5M15 9q1-4-4-5" fill="none" stroke="#f5b63f" /></>,
  hug: <><circle cx="16" cy="13" r="7" fill="#c98a5b" /><circle cx="32" cy="13" r="7" fill="#e2ad7d" /><path d="M5 43q0-21 13-21 8 0 9 21Z" fill="#e5387a" /><path d="M21 43q0-21 10-21 12 0 12 21Z" fill="#3f8f6b" /><path d="M13 31q12 6 23 0" fill="none" stroke="#e2ad7d" strokeWidth="5" /></>,
  tease: <><circle cx="24" cy="24" r="18" fill="#f9c440" /><path d="M14 20h6M28 17l6 3-6 3" fill="none" /><path d="M15 28q9 6 18 0" fill="none" /><path d="M22 30.500h9v6a4.500 4.500 0 0 1-9 0Z" fill="#e5387a" /></>,
  fuss: <><circle cx="24" cy="25" r="19" fill="#dfe5ee" /><circle cx="24" cy="29" r="9" fill="#efc98a" /><circle cx="14" cy="16" r="5" fill="#e2a52b" /><circle cx="25" cy="13" r="5" fill="#5b9a47" /><circle cx="35" cy="18" r="5" fill="#b5422f" /><g stroke="none" fill="#a8692e"><circle cx="21" cy="28" r="1.500" /><circle cx="27" cy="31" r="1.500" /><circle cx="26" cy="26" r="1" /></g></>,
};
export default function Sticker({ kind, size = 40 }) {
  return <svg className="sticker" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round">{DRAW[kind]}</svg>;
}
