// Draws game/icon.png from the elf model (home screen icon on the iPad).
import { launch, BASE } from './browser.mjs';
const b = await launch(), p = await b.newPage({ viewport: { width: 180, height: 180 } });
await p.goto(`${BASE}/gallery.html?m=elf&view=front`); await p.waitForFunction(() => document.title === 'ready');
await p.screenshot({ path: new URL('../game/icon.png', import.meta.url).pathname }); await b.close();
