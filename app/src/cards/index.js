// The screens that exist: what each is called, and what goes in it. Nothing without something to show.
import Tv from './Tv.jsx';
import Chat from './Chat.jsx';
import Radio from './Radio.jsx';
import See from './See.jsx';
import Easy from './Easy.jsx';
import Who from './Who.jsx';
import Everyone from './Everyone.jsx';
import Person from './Person.jsx';
import Rooms from './Rooms.jsx';
import { nameOf } from '../state/store.js';

export const CARDS = {
  tv: { title: 'Family TV', Body: Tv },
  chat: { title: 'Family chat', Body: Chat },
  radio: { title: 'Radio', Body: Radio },
  see: { title: 'Family TV, no sound', wide: true, Body: See },
  everyone: { title: 'Call your family', line: 'Who’s around just now.', Body: Everyone },
  person: { title: card => nameOf(card.person), Body: Person },
  rooms: { title: 'Rooms', Body: Rooms },
  easy: { title: 'Make it comfy', line: 'Change anything that bothers you.', Body: Easy },
  who: { title: 'Who is holding this?', line: 'Each person sees news about the others.', Body: Who },
};
