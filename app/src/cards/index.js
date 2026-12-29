import later from '../ui/later.jsx';
// The screens that exist: what each is called, and what goes in it. Nothing without something to show.
import Tv from './Tv.jsx';
import Chat from './Chat.jsx';
import Radio from './Radio.jsx';
import See from './See.jsx';
import Settings from './Settings.jsx';
import Who from './Who.jsx';
import Everyone from './Everyone.jsx';
import Person from './Person.jsx';
import Rooms from './Rooms.jsx';
import Compose from './Compose.jsx';
import Notes from './Notes.jsx';
import { Tell, Miss } from './Together.jsx';
import Jar from './Jar.jsx';
import Cook from './Cook.jsx';
import Chai from './Chai.jsx';
import Memory, { memoryOf } from './Memory.jsx';
import Moti from './Moti.jsx';
import Help from './Help.jsx';
import Spaces from './Spaces.jsx';
import VideoHello from './VideoHello.jsx';
import Pictures, { NewPicture } from './Pictures.jsx';
import Prank from './Prank.jsx';
import Say from './Say.jsx';
import Answer from './Answer.jsx';
import Today from './Today.jsx';
import Invite from './Invite.jsx';
import PooCall from './PooCall.jsx';
import Anywhere from './Anywhere.jsx';
import Sayable from './Sayable.jsx';
import Remind from './Remind.jsx';
import Sunday from './Sunday.jsx';
import Guess from './Guess.jsx';
import Slideshow from './Slideshow.jsx';
import Almirah from './Almirah.jsx';
import { createElement, Suspense } from 'react';
import { compose } from '../core/together.js';
import { jarsFor } from '../core/cooking.js';
import Avatars from '../ui/Avatars.jsx';
import { nameOf, familyNow } from '../state/store.js';

// The paper is fetched when it is first asked for, so the home opens no slower for it.
const Paper = later(() => import('./Paper.jsx'));
const Newspaper = props => createElement(Suspense, { fallback: createElement('p', null, 'Setting the type.') }, createElement(Paper, props));

export const CARDS = {
  paper: { title: 'Family newspaper', wide: true, Body: Newspaper },
  tv: { title: 'Family TV', Body: Tv },
  chat: { title: 'Family updates', Body: Chat },
  radio: { title: 'Radio', Body: Radio },
  see: { title: 'Family TV, no sound', wide: true, Body: See },
  everyone: { title: 'Call your family', line: 'Who’s around just now.', Body: Everyone },
  person: { title: card => nameOf(card.person), line: card => `Say: send ${nameOf(card.person)} a picture`, Body: Person },
  remind: { title: 'A reminder', Body: Remind },
  rooms: { title: 'What next?', line: 'Say: radio', Body: Rooms },
  jar: { title: card => jarsFor(familyNow().id).find(j => j.id === card.id).label, small: true, left: true, Body: Jar },
  cook: { title: 'Help me cook', small: true, left: true, Body: Cook },
  chai: { title: 'Evening chai', small: true, Body: Chai },
  memory: { title: card => { const m = memoryOf(familyNow(), card.id); return m ? `${m.title}, ${m.year}` : 'A family memory'; }, small: true, Body: Memory },
  pictures: { title: 'Family pictures', line: 'Say: share a picture', Body: Pictures },
  picture: { title: card => (card.about === 'moti' ? 'News about Bruno' : 'Share a picture'), small: true, Body: NewPicture },
  prank: { title: 'Play a prank', Body: Prank },
  say: { title: 'Tell the family', Body: Say },
  answer: { title: card => `Answer ${nameOf(card.to)}`, small: true, Body: Answer },
  today: { title: 'Today’s question', small: true, Body: Today },
  invite: { title: 'Bring your family in', line: 'Say: connect my assistant', Body: Invite },
  anywhere: { title: 'Send news from anywhere', Body: Anywhere },
  moti: { title: 'Bruno and Oreo', small: true, Body: Moti },
  help: { title: 'Help each other', Body: Help },
  spaces: { title: 'Memory rooms', Body: Spaces },
  video: { title: 'A video hello', Body: VideoHello },
  tell: { title: 'Tell them something', Body: Tell },
  miss: { title: 'What do you miss?', Body: Miss },
  compose: { title: card => compose(card.type, card.id).title, Body: Compose },
  notes: { title: 'Left for you', Body: Notes },
  easy: { title: 'Settings', line: 'Say: bigger words', Body: Settings },
  poo: { title: 'Family calls', Body: PooCall },
  look: { title: 'How I look', small: true, Body: Avatars },
  sunday: { title: 'The Sunday family show', Body: Sunday },
  sayable: { title: 'What can I say?', Body: Sayable },
  guess: { title: 'Guess who said it', Body: Guess },
  slideshow: { title: 'Sitting with the album', wide: true, Body: Slideshow },
  almirah: { title: () => (familyNow().key === 'raichand' ? 'Dadi’s almirah' : 'The almirah'), Body: Almirah },
  who: { title: 'Who is holding this?', line: 'Each person sees news about the others.', Body: Who },
};
