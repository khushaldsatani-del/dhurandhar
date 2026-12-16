import { Engine } from '@/engine/Engine';
import { UI } from '@/ui/UI';
import { showTitle } from '@/ui/Menus';
import { MISSIONS, MISSION_SCENES } from '@/missions';

Engine.init(document.getElementById('game')!);
for (const [key, f] of Object.entries(MISSION_SCENES)) Engine.register(key, f);
void UI;

function title(): void {
  showTitle((key) => void Engine.goTo(key && Engine.has(key) ? key : MISSIONS[0].firstScene));
}

// Dev shortcut: ?scene=M01Ride jumps straight to a scene.
const jump = new URLSearchParams(location.search).get('scene');
if (jump && Engine.has(jump)) void Engine.goTo(jump);
else title();

// Dev-only handle for automated playtests.
if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) (window as unknown as { __game: typeof Engine }).__game = Engine;
