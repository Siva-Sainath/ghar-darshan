// The live call. The SDK is fetched only when a call starts, so the house stays light.
export async function liveSettings() {
  try {
    const res = await fetch('/api/call', { signal: AbortSignal.timeout(6000) });
    const out = res.ok ? await res.json() : null;
    return out?.live ? { config: out.config, minutes: out.minutes } : null;
  } catch { return null; }
}

// Returns a function that hangs up. `onTurn` gets what the person said, `onLine` what the agent said.
export async function liveCall({ config, minutes }, { onTurn, onLine, onEnd }) {
  const { ConversationAgent, BrowserAudioInterface, InteractionType } = await import('@sarvam/voice-agents-sdk/browser');
  const agent = new ConversationAgent({
    apiKey: '', baseUrl: '/api/call?p=',
    config: { ...config, user_identifier: 'dadi-demo', user_identifier_type: 'custom', interaction_type: InteractionType.CALL, input_sample_rate: 16000, output_sample_rate: 16000 },
    audioInterface: new BrowserAudioInterface(),
    transcriptCallback: m => (m.role === 'user' ? onTurn : onLine)(m.content),
    endCallback: onEnd,
  });
  await agent.start();
  if (!await agent.waitForConnect(10)) { await agent.stop().catch(() => {}); throw new Error('no line'); }
  // The agent ends the call itself at this length; the page hangs up then too.
  const timer = setTimeout(() => agent.stop().catch(() => {}), minutes * 60_000);
  agent.waitForDisconnect().then(onEnd);
  return () => { clearTimeout(timer); return agent.stop().catch(() => {}); };
}
