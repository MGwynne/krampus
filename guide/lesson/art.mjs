// Pixel pictures for the lesson, 16 squares wide. Each digit is a MakeCode Arcade colour. '.' is see-through.
// Only the left half is typed: these pictures are the same on both sides. The black outline is added at the end.
export const PALETTE = { 1: ['white', '#ffffff'], 2: ['red', '#ff2121'], 3: ['pink', '#ff93c4'], 4: ['orange', '#ff8135'], 5: ['yellow', '#fff609'], 6: ['teal', '#249ca3'], 7: ['green', '#78dc52'], 8: ['blue', '#003fad'], 9: ['light blue', '#87f2ff'], a: ['purple', '#8e2ec4'], b: ['mauve', '#a4839f'], c: ['dark purple', '#5c406c'], d: ['tan', '#e5cdc4'], e: ['brown', '#91463d'], f: ['black', '#000000'] };
const HALF = {
  elf: ['.......5', '......77', '.....777', '....7777', '...77777', '...22222', '.ddddddd', '...ddfdd', '...ddddd', '....ddd2', '...22222', '..777777', '..d77755', '...77777', '....ee..', '...eee..'],
  gingerbread: ['........', '.....eee', '....eeee', '....e1ee', '....eeee', '....ee11', '.....eee', '..eeeeee', '.11eeee2', '..eeeeee', '....eeee', '....eee2', '....eeee', '...eeee.', '...111..', '........'],
  pie: ['........', '........', '..11....', '.1991.dd', '.19914dd', '..11dddd', '...ddddd', '...dffdd', '...ddddd', '...ddd22', '...e4e4e', '...e4e4e', '....eeee', '........', '........', '........'],
  swing: ['........', '.....112', '...11221', '..12....', '..1.....', '.12.....', '.21.....', '.1......', '.1......', '.21.....', '.12.....', '..1.....', '..12....', '...11221', '.....112', '........'],
};
const draw = half => Object.fromEntries(Object.entries(half).map(([name, half]) => {
  const p = half.map(r => { if (r.length !== 8) throw new Error(`${name}: "${r}" is not 8 wide`); return [...r, ...[...r].reverse()]; });
  if (name === 'swing') return [name, p];
  const solid = (r, c) => p[r]?.[c] && p[r][c] !== '.';
  return [name, p.map((row, r) => row.map((v, c) => v === '.' && (solid(r - 1, c) || solid(r + 1, c) || solid(r, c - 1) || solid(r, c + 1)) ? 'f' : v))];
}));
// The first level's four pictures, and the extra ones for the bigger game.
export const ART = draw(HALF);
export const MORE = draw({
  nutcracker: ['....8888', '....8888', '....8588', '....5555', '....dddd', '....dfdd', '....dddd', '....1111', '....f11f', '..222222', '.2222252', '.2.22252', '.d.55555', '...8888.', '...888..', '...fff..'],
  cane: ['........', '........', '........', '......11', '.....122', '.....11.', '......22', '......11', '......22', '......11', '......22', '......11', '......22', '........', '........', '........'],
  snowball: ['........', '........', '........', '........', '.....111', '....1111', '....1111', '....1111', '....1111', '....9111', '....9911', '.....999', '........', '........', '........', '........'],
  cookie: ['........', '........', '........', '.....444', '....4444', '...44e44', '...44444', '...44444', '...4e444', '...44444', '....4444', '.....44e', '........', '........', '........', '........'],
});
export const img = name => 'img`\n' + (ART[name] ?? MORE[name]).map(r => '    ' + r.join(' ')).join('\n') + '\n`';