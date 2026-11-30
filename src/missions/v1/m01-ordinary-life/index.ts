import { M01Opening } from './M01Opening';
import { M01Apartment } from './M01Apartment';
import { M01Ride } from './M01Ride';
import { M01Office } from './M01Office';
import { M01Night } from './M01Night';
import type { Scene3D } from '@/engine/Scene3D';

export const M01_META = { id: 'v1-m01', number: 1, title: 'The Ordinary Life', firstScene: 'M01Opening' };

/** Scene keys → constructors, in story order (see PLAN.md → M01 scene index). */
export const M01_SCENES: Record<string, () => Scene3D> = {
  M01Opening: () => new M01Opening(),
  M01Apartment: () => new M01Apartment(),
  M01Ride: () => new M01Ride(),
  M01Office: () => new M01Office(),
  M01Night: () => new M01Night(),
};
