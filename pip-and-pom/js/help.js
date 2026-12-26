// ---------------------------------------------------------------------------
// help.js: the words behind the ❓ button on the Code page. One entry for each block in brain.js:
// what it does, and (sometimes) a small example.
// ---------------------------------------------------------------------------
const B = (b, more = {}) => ({ b, ...more });
export const HELP = {
  forever: ['Does the blocks inside it from top to bottom, and then starts again. All the time.', [B('forever', { in: [B('walk')] })]],
  when: ['Waits for something to happen. Then it stops everything else, does the blocks inside, and carries on.', [B('when', { e: 'hurt', in: [B('run')] })]],
  if: ['Asks a question. If the answer is yes, it does the blocks inside. If not, it skips them.', [B('if', { c: 'close', in: [B('run')] })]],
  ifelse: ['Asks a question. Yes? It does the first blocks. No? It does the ones under "otherwise".', [B('ifelse', { c: 'low', in: [B('run')], or: [B('fight')] })]],
  repeat: ['Does the blocks inside it a few times, and then goes on to the next block.', [B('repeat', { n: '3', in: [B('run')] })]],
  wait: ['Stands still and does nothing for a moment.'],
  fight: ['Gets as near as it needs to, and attacks. Open it with 🔓 to see how.', [B('target', { t: 'near' }), B('fight')]],
  hitrun: ['Attacks, and then runs away for a moment before the next go.', [B('target', { t: 'weak' }), B('hitrun')]],
  keep: ['Not too near and not too far. Good for somebody who throws things.', [B('keep'), B('wait', { s: '1' })]],
  follow: ['Walks to the other elf and stays close. Good for a robot friend.', [B('ifelse', { c: 'foe', in: [B('fight')], or: [B('follow')] })]],
  target: ['Chooses who all the other blocks are about: who to walk to, run from, or hit.', [B('target', { t: 'weak' }), B('walk')]],
  style: ['Changes how it moves from now on. Put it at the very top.', [B('style', { h: 'hop' }), B('walk')]],
  walk: ['Takes a step towards its target. It finds the way round walls. Put it inside "forever" to keep walking.'],
  run: ['Takes a step away from its target. One is only a small step, so try it inside a "repeat".', [B('repeat', { n: '5', in: [B('run')] })]],
  round: ['Takes a step to the side, round its target. That makes it hard to hit.', [B('repeat', { n: '5', in: [B('round')] })]],
  look: ['Turns to face its target, without walking.'],
  blink: ['Puff! It is gone, and comes back next to its target.', [B('when', { e: 'timer', in: [B('blink')] })]],
  dodge: ['Takes a step towards the nearest safe place, if it is standing in a red shape.', [B('if', { c: 'red', in: [B('dodge')] })]],
  explore: ['Follows the golden arrow: to the next room, to a chest, or to the boss.'],
  fetch: ['Goes to pick up hearts and stars in this room. Hearts only if it is hurt.'],
  attack: ['Turns to its target and swings its weapon. It has to be close!', [B('if', { c: 'reach', in: [B('attack')] })]],
  hit: ['Starts an attack. The red warning always comes first, so the elves can get out of the way.', [B('if', { c: 'reach', in: [B('hit')] })]],
  item: ['Uses the special item, if it is ready.', [B('if', { c: 'item', in: [B('item')] })]],
  jingle: ['The big ring of bells. It needs level 8.'],
  snowman: ['Calls the snowman friend, if you have learned that.'],
  help: ['Walks to the other elf and helps them up.', [B('if', { c: 'friend', in: [B('help')] })]],
  say: ['Shows some words above its head. Useful to see when your code gets to that place!'],
  my: ['A block you made yourself. Change what is inside, and it changes everywhere you used it.'],
};
export const CHALLENGES = [
  ['🐭 The brave mouse', 'Can you make a monster that is brave when you are far away, and scared when you are close? Which question does it have to ask?'],
  ['🟥 Ouch!', 'A robot elf keeps standing in the red shapes. What should it check before it attacks? Does it matter which block comes first?'],
  ['🧱 Sneak attack', 'Which blocks would you put in a block called "sneak attack"? Who else in your game could use it?'],
];
