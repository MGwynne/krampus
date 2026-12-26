// ---------------------------------------------------------------------------
// twists.js: a surprise for every floor when you play again, in both games. The first time is always the normal game.
//   size = how big they look, hp / damage / speed / xp = times theirs, extra = more of them,
//   fast / strong = times yours, hearts = how much more often they drop one
// ---------------------------------------------------------------------------
export const TWISTS = {
  tiny: { icon: '🐜', name: 'Tiny trouble', text: 'They are small and quick today, and easy to knock over!', size: 0.62, hp: 0.75, speed: 1.15 },
  giant: { icon: '🐘', name: 'Giant day', text: 'They are huge and slow, and worth more!', size: 1.3, hp: 1.4, speed: 0.85, xp: 1.3 },
  fast: { icon: '👟', name: 'Fast feet', text: 'Everybody is quick today, and you are the quickest!', fast: 1.3, speed: 1.2 },
  stars: { icon: '🌟', name: 'Star shower', text: 'Everybody you beat is worth twice as much!', xp: 2, hp: 1.15 },
  hearts: { icon: '💖', name: 'Heart day', text: 'They hit a bit harder, but there are hearts everywhere!', hearts: 3, damage: 1.15 },
  strong: { icon: '💪', name: 'Super strong', text: 'Your sword is mighty today. Good, because there are more of them!', strong: 1.6, extra: 1 },
};
// Never the same one twice in a row.
export const newTwist = last => { const L = Object.keys(TWISTS).filter(k => k !== last); return L[Math.floor(Math.random() * L.length)]; };
export const tell = t => `${t.icon} ${t.name}! ${t.text}`;
