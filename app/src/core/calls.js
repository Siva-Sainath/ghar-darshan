// The calls that ring in the Raichand house. Each has its own person, reason to ring and few lines; what happens
// turn by turn is in poocall.js. All made up. Nobody is told news about themselves, and no call says where the
// laddoos went: that is the show's surprise.
import { LINES as POO } from './poocall.js';

export const CALLS = [
  { id: 'yash', from: 'yash', to: 'rahul', why: 'Ringing for no reason', lines: {
    hello: 'Rahul. It is Papa, but only the family’s AI helper doing his voice. No reason for calling. How is the weather there?',
    again: 'Hello? These phones. I asked about the weather, Rahul.',
    more: 'Hm. And are you wearing a jacket?',
    who: 'Good. That is enough feelings. Who should hear this?',
    nothing: 'Nothing? Good. No news is good news. I have work.',
    bye: 'Right. Wear the jacket. I am hanging up before this gets warm.',
  } },
  { id: 'krish', from: 'krish', to: 'rahul', why: 'Has a tip about the laddoos', lines: {
    hello: 'Papa! It’s Krish, well, your family’s AI helper being Krish. Top secret. Dadi’s laddoos are going missing. Did you hear anything?',
    again: 'Papa? Say something. A detective can’t wait all day.',
    more: 'Very suspicious. What else do you know?',
    who: 'I am writing this down. Who else can know?',
    nothing: 'Nothing? That is exactly what a suspect would say. Bye, Papa.',
    bye: 'Case notes saved. Don’t tell Dadi I was near the kitchen.',
  } },
  { id: 'poo', from: 'poo', to: 'dadi', why: 'Wants today’s gossip', lines: POO },
  { id: 'rohan', from: 'rohan', to: 'dadi', why: 'Ringing from the station', lines: {
    hello: 'Dadi! Rohan here, your family’s AI helper doing his bit. I am at the station, the train is late. What did you cook today?',
    again: 'Dadi? The announcements are loud. What did you cook today?',
    more: 'Now I am hungry. And then?',
    who: 'Lovely. Who should hear this, Dadi?',
    nothing: 'Nothing cooked? Then who am I coming home to? Bye, Dadi.',
    bye: 'Done. Keep some for me. The train is moving.',
  } },
];
export const callOf = id => CALLS.find(c => c.id === id) ?? null;
