import { M01_SCENES, M01_META } from './v1/m01-ordinary-life';
import { FREE_ROAM_SCENES } from './freeroam/FreeRoam';

/** Every mission in story order. Add new missions here as they are built. */
export const MISSIONS = [M01_META];
export const MISSION_SCENES = { ...M01_SCENES, ...FREE_ROAM_SCENES };
