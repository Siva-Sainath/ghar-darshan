// Who else is in the memories room right now, from the server's "who is at home now". Pure.
export const lookingToo = (around = {}, viewer) => Object.entries(around).filter(([id, room]) => room === 'archive' && id !== viewer).map(([id]) => id);
