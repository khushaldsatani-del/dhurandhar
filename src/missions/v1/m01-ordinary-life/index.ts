import { M01Opening } from './M01Opening';
import { M01Apartment } from './M01Apartment';
import { M01Ride } from './M01Ride';
import { M01Office } from './M01Office';
import { M01Night } from './M01Night';

export const M01_META = {
  id: 'v1-m01',
  number: 1,
  title: 'The Ordinary Life',
  firstScene: 'M01Opening',
};

/** Scene order for Mission 01 (see PLAN.md → M01 scene index). */
export const M01_SCENES = [M01Opening, M01Apartment, M01Ride, M01Office, M01Night];
