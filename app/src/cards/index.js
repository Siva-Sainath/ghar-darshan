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
import { compose } from '../core/together.js';
import { nameOf } from '../state/store.js';

export const CARDS = {
  tv: { title: 'Family TV', Body: Tv },
  chat: { title: 'Family chat', Body: Chat },
  radio: { title: 'Radio', Body: Radio },
  see: { title: 'Family TV, no sound', wide: true, Body: See },
  everyone: { title: 'Call your family', line: 'Who’s around just now.', Body: Everyone },
  person: { title: card => nameOf(card.person), Body: Person },
  rooms: { title: 'Rooms', Body: Rooms },
  tell: { title: 'Tell them something', Body: Tell },
  miss: { title: 'What do you miss?', Body: Miss },
  compose: { title: card => compose(card.type, card.id).title, Body: Compose },
  notes: { title: 'Left for you', Body: Notes },
  easy: { title: 'Settings', line: 'Change anything. Or just tell me.', Body: Settings },
  who: { title: 'Who is holding this?', line: 'Each person sees news about the others.', Body: Who },
};
