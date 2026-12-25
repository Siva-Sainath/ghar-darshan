// What each card is called, the plain line under its title, and what goes in it.
import Easy from './Easy.jsx';
import Who from './Who.jsx';

export const CARDS = {
  tv: { title: 'Family TV', line: 'The news from your own family.' },
  cook: { title: 'Cooking Help', line: 'Who can help you cook.' },
  study: { title: 'Career & Advice', line: 'Who to ask about work, study and money.' },
  everyone: { title: 'Who is free', line: 'Everyone, and what they are doing.' },
  person: { title: 'Family', line: '' },
  court: { title: 'Courtyard', line: 'Light a diya or ask for a game.' },
  chat: { title: 'Family chat', line: 'The family group.' },
  radio: { title: 'Radio', line: 'The news, to listen to.' },
  see: { title: 'Family TV, no sound', line: 'The news, to read.' },
  paper: { title: 'Ghar Samachar', line: 'The family newspaper.' },
  year: { title: 'Our Year at Home', line: 'The year, told on the TV.' },
  gift: { title: 'Do something for someone', line: 'A gift, a surprise or a hug.' },
  decorate: { title: 'Decorate', line: 'Put something nice in the house.' },
  easy: { title: 'Easier to use', line: 'Make this screen suit you.', Body: Easy },
  who: { title: 'Who is holding this?', line: 'Each person sees news about the others.', Body: Who },
};
