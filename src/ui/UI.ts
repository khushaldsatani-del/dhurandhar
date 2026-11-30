import './ui.css';
import { Hud } from '@/ui/Hud';
import { DialogueBox } from '@/ui/DialogueBox';
import { PhoneUI } from '@/ui/PhoneUI';
import { Cinematic } from '@/ui/Cinematic';
import { Minimap } from '@/ui/Minimap';
import { Speedometer } from '@/ui/Speedometer';

/** All DOM overlays, created once and shared by every scene. */
export const UI = {
  hud: new Hud(),
  dialogue: new DialogueBox(),
  phone: new PhoneUI(),
  cine: new Cinematic(),
  minimap: new Minimap(),
  speedo: new Speedometer(),
  /** Clear everything between scenes. */
  reset(): void {
    this.hud.reset();
    this.dialogue.stop();
    this.phone.close();
    this.cine.reset();
    this.minimap.show(false);
    this.speedo.show(false);
  },
};
