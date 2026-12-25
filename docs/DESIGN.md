# Design

## The product in one line
You open it, the TV fills the screen, and your family is the news.

## Choices
- **English first.** All text comes from one strings file and each story's text is keyed by language, so Hindi and others can be added without touching screens.
- **Full screen broadcast.** "Tune in" asks the browser for full screen. iPhone Safari cannot do that for a web page, so there the layout simply fills the window. Chat slides in from the side (bottom on phones). Controls fade until you tap.
- **Tara is one photograph**, with her desk and studio in it. Nothing is pasted onto a drawn body. She has a slow camera push-in and a sound wave while speaking. Her lips do not move.
- **Libraries:** React with Vite, Tailwind for styling, Radix for dialogs and menus, Motion for animation, Lucide for icons. GSAP goes.
- **Newspaper:** masthead, date line, one lead with a large photo, three short stories with photos. No filler.
- **You never see your own news.** After you send a message, the app says it has aired and offers "Watch as Nandini". The automatic preview of your own story goes.

## Two shapes considered
1. Keep plain JavaScript and restyle. Least work, but screens redraw by hand, files call each other through globals, and the TV, radio and paper each manage sound.
2. React with a small core (chosen). Each thing has one owner, and full screen and shared animations come from the libraries.

## Boundaries
```ts
// core/  pure, tested with node --test
type Story = { id: string; by: PersonId; people: PersonId[]; photo: string; show: Show;
               sensitive: boolean; text: { en: Copy; hi?: Copy } }
type Copy  = { headline: string; anchor: string; sidekick?: string }
feedFor(viewer: PersonId, stories: Story[]): Story[]          // the only way to get stories
needsYes(message: string): boolean                            // engagement, wedding, baby

// director  the only owner of what is on air and of sound
type OnAir = { at: 'off' } | { at: 'story'; story: Story; beat: 'headline' | 'anchor' | 'sidekick' } | { at: 'between' }
play(storyId): void; stop(): void

// voice  one call, three sources: recorded file, server, or silent timing
say(line: string, speaker: Speaker, signal: AbortSignal): Promise<void>

// api/  Vercel functions; the Sarvam key exists only here
POST /api/write  POST /api/speak  POST /api/hear
reserve(credits): boolean   // false when the call would leave fewer than 400 credits
```
Screens (broadcast, chat, radio, paper, clips) read from the store and call the director. They never filter stories or play audio themselves.

## Order of work
1. Pick a look from `mockups/`.
2. Core and tests, then the broadcast screen and chat.
3. Newspaper, radio, old clips.
4. Sarvam server and spending cap.
5. Deploy, check on a real phone, record the demo.
