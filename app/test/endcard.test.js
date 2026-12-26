// The card the set rests on is in the language being listened in.
import test from 'node:test';
import assert from 'node:assert';
import cards from '../src/data/endcard.json' with { type: 'json' };
import { TONGUES, wellWritten } from '../src/core/tongues.js';

test('every language offered has the card in its own letters', () => {
  for (const id of Object.keys(TONGUES)) {
    const card = cards[id];
    assert.ok(card, id);
    for (const line of [card.kicker, card.headline, card.done]) assert.ok(wellWritten(line, id), `${id} ${line}`);
  }
});
