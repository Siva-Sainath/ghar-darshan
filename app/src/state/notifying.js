// Which kinds of notice this person wants. Each starts as together.json says, and is turned off by itself.
import together from '../data/together.json' with { type: 'json' };

export const kindsOn = s => ({ ...Object.fromEntries(Object.entries(together.notify.kinds).map(([id, k]) => [id, k.on])), ...s.notify[s.viewer] });
