// Its own small module so it can be fetched only when wanted, the same way in Node and in Vite's dev server,
// which doesn't take a JSON type on a dynamic import.
import list from './filephotos.json' with { type: 'json' };
export default list;
