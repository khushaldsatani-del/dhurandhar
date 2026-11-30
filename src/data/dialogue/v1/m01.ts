/**
 * V1 · M01 — The Ordinary Life. In-game dialogue.
 * Mirrors docs/screenplays/v1/m01-the-ordinary-life.md — keep both in sync.
 */
import { L, type Dialogue, type Line } from '@/systems/dialogue/types';
import type { PhoneThread } from '@/ui/PhoneUI';

export const M01 = {
  opening: {
    cues: ['[Birds singing]', '[A distant train]', '[Morning traffic]', '[A radio, softly]', '[A phone vibrating]'],
    vo: ['Every country has secrets.', 'Some secrets are protected by walls.', 'Others are protected by people nobody knows.'],
    card: '6:15 AM · NEW DELHI · DAY 1',
  },

  wakeUp: [
    L('arjun', 'Bas five more minutes…'),
    L('anita', 'ARJUN! Office nahi jaana kya?'),
    L('arjun', 'Jaa raha hoon, Maa! Going!'),
  ] satisfies Dialogue,

  objects: {
    alarmOff: [L('arjunThought', 'Alarm off. Phone has messages. TAB to check them any time.')],
    wardrobe: [L('arjun', 'Investigator mode. Very professional. Very ironed.'), L('arjunThought', '…Mostly ironed.')],
    mirror: [L('arjun', 'Not bad, Rathore. Not bad at all.'), L('arjunThought', 'The hair needs a different plan.')],
    sink: [L('arjunThought', 'Brush. Splash. Human again.')],
    fridge: [L('arjunThought', "Milk, eggs, three-day-old dal… and Maa's 'do not touch' pickle. Respect.")],
    laptop: [L('arjunThought', "Claim #4471. Scooter 'stolen' from a locked garage. Something about it smells wrong. Later.")],
    photos: [
      L('arjunThought', "Me, aged nine, on Papa's shoulders. He's looking away from the camera."),
      L('arjunThought', 'He always did that.'),
      L('arjunThought', "Twenty years since he left for that 'posting'. Nobody ever told us where."),
    ],
    balcony: [L('arjunThought', 'Delhi waking up. Horns, chai, pigeons, chaos.'), L('arjunThought', 'Home.')],
    tvAlone: [L('tv', '…and in other news, the monsoon is expected to arrive early this year…')],
    doorNoBreakfast: [L('anita', 'Without breakfast? Sit down!')],
    doorNoClothes: [L('anita', 'In that T-shirt? To office?! Change, Arjun!')],
  } satisfies Record<string, Dialogue>,

  breakfast: [
    L('anita', "Finally. Sit. Aloo paratha, and don't say you're not hungry."),
    L('arjun', "I never say that. You've confused me with a better son."),
    {
      prompt: L('anita', 'Will you be home for dinner tonight?'),
      choices: [
        { text: "I'll try, Maa. Promise.", flag: ['v1_m01_dinner', 'try'], reply: [L('anita', "Your 'try' is famous in this colony.")] },
        { text: "Don't wait for me, it'll be late.", flag: ['v1_m01_dinner', 'late'], reply: [L('anita', "I always wait. That's my job.")] },
      ],
    },
    L('tv', '…and in breaking news, security agencies are investigating an unexplained breach at a border logistics hub. Officials refused to comment on reports of—'),
    L('arjunThought', '…'),
    L('anita', '(switching channels) Enough bad news before breakfast. See, this man makes paneer. Peaceful.'),
    L('arjun', 'Maa, that was important.'),
    L('anita', 'Paneer is also important.'),
  ] satisfies Dialogue,

  kabirCall: [
    L('kabir', 'Bhai, where are you?'),
    L('arjun', 'Coming.'),
    L('kabir', 'You said that twenty minutes ago!'),
    L('arjun', 'Traffic.'),
    L('kabir', 'You live TEN minutes away!'),
    L('arjun', 'Delhi traffic, Kabir. Ten minutes is a philosophy, not a measurement.'),
    L('kabir', 'Bhalla sir is asking for you. Fly.'),
  ] satisfies Line[],

  pedestrianYells: ['Arre bhai, dekh ke!', 'Oye hero, slow!', 'Helmet pehna hai, dimaag nahi?', 'Bhaiya, footpath hai ye!'],

  kabirOffice: [
    L('kabir', 'Mr. Arjun Rathore, arriving at 10:05 like a VIP.'),
    L('arjun', 'Did Bhalla sir notice?'),
    L('kabir', "He noticed. He wrote it in his little diary. Your name is in that diary more than his wife's."),
    L('kabir', "Anyway. Weekend. Pinky Didi's wedding is on the 14th, na? You're dancing."),
    L('arjun', "I don't dance."),
    L('kabir', 'At a Punjabi wedding, nobody asks if you dance. You just get pulled in.'),
    L('kabir', 'Also, 500 rupees.'),
    L('arjun', "Put it in Bhalla sir's diary."),
  ] satisfies Dialogue,

  claim: {
    title: 'CLAIM #4471 · MOTOR THEFT',
    body:
      'Mr. S. Gupta states his PETROL scooter was stolen from his locked garage between 11 PM and 6 AM.\n\n' +
      'He was asleep and heard nothing. Garage lock: intact.\n\n' +
      'Photo: empty garage. An ELECTRIC-scooter charger plugged into the wall, light still on.',
    prompt: L('arjunThought', "Something here doesn't fit. What is it?"),
    options: ['The lock is intact.', 'He heard nothing.', 'The charger: his scooter runs on petrol.'],
    correct: 2,
    wrong: [
      [L('arjunThought', 'Locks can be picked. Not enough. Look again.')],
      [L('arjunThought', 'Plenty of people sleep through anything. Not enough. Look again.')],
    ] as Line[][],
    solved: [
      L('arjunThought', "Why is an EV charger switched on in a petrol-scooter owner's garage? Something else parks here now."),
      L('arjunThought', 'He sold the scooter, bought an electric one, and wants the insurance money too.'),
      L('kabir', '(leaning over) How do you DO that?'),
      L('arjun', "People lie with stories. Details don't know how to lie."),
      L('kabir', 'Write that on a T-shirt.'),
    ],
  },

  eveningInvite: [L('kabir', 'Chai. My treat. Which means your treat.')] satisfies Dialogue,

  teaStall: {
    order: [L('chaiwala', 'Do cutting? Aa gayi, saab.'), L('arjun', 'Kabir, about the 500—')],
    kabirLeaves: [L('kabir', '(glancing at his phone a beat too long) One minute, bhai. (walking off) Haan… haan, bol…')],
    stranger: [L('stranger', 'Mr. Rathore?'), L('arjun', 'Yes?')],
    strangerGone: [L('arjun', 'Excuse me, who are—'), L('arjunThought', "…He's gone.")],
    kabirBack: [
      L('kabir', 'Who was that?'),
      L('arjun', '(pocketing the envelope) Nobody. Wrong person.'),
      L('kabir', '(watching the road a little too long) …Hm. Okay. Drink your chai, it\'s getting cold.'),
    ],
  },

  night: {
    card: '11:20 PM',
    note: 'Tomorrow.\n10:00 AM.\nCome alone.\n\n— Block C, Sector 9, Basement Reception —',
    afterNote: [L('arjun', 'No name. No number.'), L('arjunThought', 'Who sends a letter in 2026?')],
    call: [L('caller', 'Tomorrow, don\'t be late.'), L('arjun', 'Who is this?'), L('caller', 'Your life may change.')],
    afterCall: [L('arjun', '…Hello? Hello?')],
  },
};

export const M01_PHONE: PhoneThread[] = [
  {
    id: 'kabir',
    name: 'Kabir',
    messages: [
      { from: 'Kabir', text: 'Bhai aaj late mat aana. Bhalla sir is in a MOOD.' },
      { from: 'Kabir', text: 'Also you owe me 200 rupees.' },
      { from: 'Kabir', text: 'Also 300 from last week. Total 500. Math.' },
      { from: 'me', text: 'Good morning to you too.' },
    ],
  },
  {
    id: 'family',
    name: 'Rathore Family 🏠',
    messages: [
      { from: 'Pinky Didi', text: 'Wedding cards are printed!!! 14th. NO EXCUSES Arjun.' },
      { from: 'Maa', text: 'He will come. 🙏' },
      { from: 'Mama ji', text: 'Good morning 🌞🌻 (forwarded many times)' },
    ],
  },
  {
    id: 'bank',
    name: 'NorthStar Bank',
    messages: [{ from: 'NorthStar Bank', text: 'Your a/c XX2209 balance is Rs 3,212.40. Have a great day!' }],
  },
];
