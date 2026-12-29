// If something on a screen breaks, say so and offer a way back, never a blank page.
import { Component } from 'react';

// Only this app's own keys, and only when asked for: for a phone whose kept data is what breaks it.
const startFresh = () => {
  try { for (const key of Object.keys(localStorage)) if (key.startsWith('ghar-')) localStorage.removeItem(key); } catch { /* private mode */ }
  location.replace(location.pathname);
};

export default class Safety extends Component {
  state = { broke: false };
  static getDerivedStateFromError() { return { broke: true }; }
  componentDidCatch(error) { console.error(error); }
  render() {
    if (!this.state.broke) return this.props.children;
    return (
      <div role="alert" style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'grid', placeContent: 'center', gap: 16, padding: 24, textAlign: 'center', background: '#21121c', color: '#fbeed3', fontSize: 20 }}>
        <p>Something in the house tripped.</p>
        <button type="button" className="btn primary big" onClick={() => location.replace(location.pathname)}>Open the house again</button>
        <button type="button" className="btn" onClick={startFresh}>Start fresh on this phone</button>
      </div>
    );
  }
}
