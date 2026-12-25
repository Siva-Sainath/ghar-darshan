// What each card is called, the plain line under its title, and what goes in it.
import Tv from './Tv.jsx';
import Chat from './Chat.jsx';
import Radio from './Radio.jsx';
import See from './See.jsx';
import Easy from './Easy.jsx';
import Who from './Who.jsx';

export const CARDS = {
  tv: { title: 'Family TV', line: '', wide: true, Body: Tv },
  cook: { title: 'Cooking Help', line: 'Who can help you cook.' },
  study: { title: 'Career & Advice', line: 'Who to ask about work, study and money.' },
  everyone: { title: 'Who is free', line: 'Everyone, and what they are doing.' },
  person: { title: 'Family', line: '' },
  court: { title: 'Courtyard', line: 'Light a diya or ask for a game.' },
  chat: { title: 'Family chat', line: '', Body: Chat },
  radio: { title: 'Radio', line: '', Body: Radio },
  see: { title: 'Family TV, no sound', line: '', wide: true, Body: See },
  paper: { title: 'Ghar Samachar', line: 'The family newspaper.' },
  year: { title: 'Our Year at Home', line: 'The year, told on the TV.' },
  gift: { title: 'Do something for someone', line: 'A gift, a surprise or a hug.' },
  decorate: { title: 'Decorate', line: 'Put something nice in the house.' },
  easy: { title: 'Make it comfy', line: 'Change anything that bothers you.', Body: Easy },
  who: { title: 'Who is holding this?', line: 'Each person sees news about the others.', Body: Who },
};
