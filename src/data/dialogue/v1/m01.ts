/**
 * V1 · M01 — The Ordinary Life. In-game dialogue.
 * Mirrors docs/screenplays/v1/m01-the-ordinary-life.md — keep both in sync.
 *
 * L(speaker, English, Hindi). The Hindi (Devanagari) line is what gets spoken aloud;
 * English is shown only when the player picks English subtitles.
 * Stage directions go in (parentheses) in the English text only.
 */
import { L, type Dialogue, type Line } from '@/systems/dialogue/types';
import type { PhoneThread } from '@/ui/PhoneUI';

export const M01 = {
  opening: {
    cues: ['[Birds singing]', '[A distant train]', '[Morning traffic]', '[A radio, softly]', '[A phone vibrating]'],
    vo: [
      L('vo', 'Every country has secrets.', 'हर देश के कुछ राज़ होते हैं।'),
      L('vo', 'Some secrets are protected by walls.', 'कुछ राज़ दीवारों के पीछे सुरक्षित रहते हैं।'),
      L('vo', 'Others are protected by people nobody knows.', 'और कुछ… उन लोगों के पीछे, जिन्हें कोई नहीं जानता।'),
    ],
    card: '6:15 AM · NEW DELHI · DAY 1',
  },

  wakeUp: [
    L('arjun', 'Bas five more minutes…', 'बस पाँच मिनट और…'),
    L('anita', 'ARJUN! Office nahi jaana kya?', 'अर्जुन! ऑफिस नहीं जाना क्या?'),
    L('arjun', 'Jaa raha hoon, Maa! Going!', 'जा रहा हूँ, माँ! जा रहा हूँ!'),
  ] satisfies Dialogue,

  objects: {
    alarmOff: [L('arjunThought', 'Alarm off. Phone has messages. (TAB opens the phone any time.)', 'अलार्म बंद। फ़ोन पर कुछ मैसेज आए हैं।')],
    wardrobe: [
      L('arjun', 'Investigator mode. Very professional. Very ironed.', 'इन्वेस्टिगेटर मोड ऑन। एकदम प्रोफ़ेशनल। एकदम प्रेस किया हुआ।'),
      L('arjunThought', '…Mostly ironed.', '…ज़्यादातर प्रेस किया हुआ।'),
    ],
    mirror: [
      L('arjun', 'Not bad, Rathore. Not bad at all.', 'बुरा नहीं है, राठौड़। बिल्कुल बुरा नहीं।'),
      L('arjunThought', 'The hair needs a different plan.', 'बालों के लिए कोई और प्लान चाहिए।'),
    ],
    sink: [L('arjunThought', 'Brush. Splash. Human again.', 'ब्रश। पानी के छींटे। अब जाकर इंसान बना।')],
    fridge: [
      L(
        'arjunThought',
        "Milk, eggs, three-day-old dal… and Maa's 'do not touch' pickle. Respect.",
        'दूध, अंडे, तीन दिन पुरानी दाल… और माँ का "हाथ मत लगाना" वाला अचार। सम्मान।',
      ),
    ],
    laptop: [
      L(
        'arjunThought',
        "Claim #4471. Scooter 'stolen' from a locked garage. Something about it smells wrong. Later.",
        'क्लेम नंबर 4471. बंद गैराज से स्कूटर "चोरी" हो गया। कुछ तो गड़बड़ है। बाद में देखता हूँ।',
      ),
    ],
    photos: [
      L('arjunThought', "Me, aged nine, on Papa's shoulders. He's looking away from the camera.", 'नौ साल का मैं, पापा के कंधों पर। और पापा कैमरे से नज़रें फेरे हुए।'),
      L('arjunThought', 'He always did that.', 'वो हमेशा ऐसा ही करते थे।'),
      L(
        'arjunThought',
        "Twenty years since he left for that 'posting'. Nobody ever told us where.",
        'बीस साल हो गए, जब वो उस "पोस्टिंग" पर गए थे। किसी ने कभी नहीं बताया कि कहाँ।',
      ),
    ],
    balcony: [
      L('arjunThought', 'Delhi waking up. Horns, chai, pigeons, chaos.', 'दिल्ली जाग रही है। हॉर्न, चाय, कबूतर, हंगामा।'),
      L('arjunThought', 'Home.', 'घर।'),
    ],
    tvAlone: [L('tv', '…and in other news, the monsoon is expected to arrive early this year…', '…और अन्य ख़बरों में, इस साल मानसून के जल्दी आने की उम्मीद है…')],
    doorNoBreakfast: [L('anita', 'Without breakfast? Sit down!', 'नाश्ता किए बिना? चुपचाप बैठो!')],
    doorNoClothes: [L('anita', 'In that T-shirt? To office?! Change, Arjun!', 'इस टी-शर्ट में? ऑफ़िस?! कपड़े बदलो, अर्जुन!')],
    doorNight: [L('arjunThought', "It's late. Maa's asleep. Bed.", 'देर हो गई है। माँ सो रही हैं। चल, सो जा।')],
  } satisfies Record<string, Dialogue>,

  breakfast: [
    L('anita', "Finally. Sit. Aloo paratha, and don't say you're not hungry.", 'आ गए आख़िरकार। बैठो। आलू के पराठे हैं, और ये मत कहना कि भूख नहीं है।'),
    L('arjun', "I never say that. You've confused me with a better son.", 'मैं ऐसा कभी नहीं कहता। आप मुझे किसी अच्छे बेटे से कन्फ़्यूज़ कर रही हो।'),
    {
      prompt: L('anita', 'Will you be home for dinner tonight?', 'आज रात खाने पर घर आओगे?'),
      choices: [
        {
          text: "I'll try, Maa. Promise.",
          hi: 'कोशिश करूँगा, माँ। पक्का।',
          flag: ['v1_m01_dinner', 'try'],
          reply: [L('anita', "Your 'try' is famous in this colony.", 'तुम्हारी "कोशिश" पूरी कॉलोनी में मशहूर है।')],
        },
        {
          text: "Don't wait for me, it'll be late.",
          hi: 'मेरा इंतज़ार मत करना, देर हो जाएगी।',
          flag: ['v1_m01_dinner', 'late'],
          reply: [L('anita', "I always wait. That's my job.", 'मैं हमेशा इंतज़ार करती हूँ। यही मेरा काम है।')],
        },
      ],
    },
    L(
      'tv',
      '…and in breaking news, security agencies are investigating an unexplained breach at a border logistics hub. Officials refused to comment on reports of—',
      '…और अभी-अभी मिली ख़बर: सुरक्षा एजेंसियाँ सीमा के पास एक लॉजिस्टिक्स हब में हुई रहस्यमय सेंधमारी की जाँच कर रही हैं। अधिकारियों ने इन ख़बरों पर कुछ भी कहने से इनकार कर दिया कि—',
    ),
    L('arjunThought', '…'),
    L(
      'anita',
      '(switching channels) Enough bad news before breakfast. See, this man makes paneer. Peaceful.',
      'बस, सुबह-सुबह इतनी बुरी ख़बरें नहीं। देखो, ये आदमी पनीर बना रहा है। कितना सुकून है।',
    ),
    L('arjun', 'Maa, that was important.', 'माँ, वो ज़रूरी था।'),
    L('anita', 'Paneer is also important.', 'पनीर भी ज़रूरी है।'),
  ] satisfies Dialogue,

  kabirCall: [
    L('kabir', 'Bhai, where are you?', 'भाई, कहाँ है तू?'),
    L('arjun', 'Coming.', 'आ रहा हूँ।'),
    L('kabir', 'You said that twenty minutes ago!', 'ये तूने बीस मिनट पहले भी कहा था!'),
    L('arjun', 'Traffic.', 'ट्रैफ़िक।'),
    L('kabir', 'You live TEN minutes away!', 'तू सिर्फ़ दस मिनट दूर रहता है!'),
    L('arjun', 'Delhi traffic, Kabir. Ten minutes is a philosophy, not a measurement.', 'दिल्ली का ट्रैफ़िक है, कबीर। दस मिनट एक फ़िलॉसफ़ी है, कोई नाप नहीं।'),
    L('kabir', 'Bhalla sir is asking for you. Fly.', 'भल्ला सर तुझे ढूँढ रहे हैं। उड़ के आ।'),
  ] satisfies Line[],

  pedestrianYells: [
    L('passerby', 'Arre bhai, dekh ke!', 'अरे भाई, देख के!'),
    L('passerby', 'Oye hero, slow!', 'ओए हीरो, धीरे!'),
    L('passerby', 'Helmet pehna hai, dimaag nahi?', 'हेलमेट पहना है, दिमाग़ नहीं?'),
    L('passerbyF', 'Bhaiya, footpath hai ye!', 'भैया, ये फ़ुटपाथ है!'),
  ] satisfies Line[],

  kabirOffice: [
    L('kabir', 'Mr. Arjun Rathore, arriving at 10:05 like a VIP.', 'मिस्टर अर्जुन राठौड़, दस बजकर पाँच मिनट पर, बिल्कुल वीआईपी की तरह।'),
    L('arjun', 'Did Bhalla sir notice?', 'भल्ला सर ने नोटिस किया?'),
    L(
      'kabir',
      "He noticed. He wrote it in his little diary. Your name is in that diary more than his wife's.",
      'किया। अपनी छोटी-सी डायरी में लिख भी लिया। उस डायरी में तेरा नाम उनकी बीवी के नाम से ज़्यादा बार है।',
    ),
    L('kabir', "Anyway. Weekend. Pinky Didi's wedding is on the 14th, na? You're dancing.", 'ख़ैर। वीकेंड। पिंकी दीदी की शादी चौदह तारीख़ को है ना? तू नाचेगा।'),
    L('arjun', "I don't dance.", 'मैं नाचता नहीं।'),
    L('kabir', 'At a Punjabi wedding, nobody asks if you dance. You just get pulled in.', 'पंजाबी शादी में कोई नहीं पूछता कि तू नाचता है या नहीं। बस खींच लिया जाता है।'),
    L('kabir', 'Also, 500 rupees.', 'और हाँ, पाँच सौ रुपये।'),
    L('arjun', "Put it in Bhalla sir's diary.", 'भल्ला सर की डायरी में लिख दे।'),
  ] satisfies Dialogue,

  claim: {
    title: 'CLAIM #4471 · MOTOR THEFT',
    body:
      'Mr. S. Gupta states his PETROL scooter was stolen from his locked garage between 11 PM and 6 AM.\n\n' +
      'He was asleep and heard nothing. Garage lock: intact.\n\n' +
      'Photo: empty garage. An ELECTRIC-scooter charger plugged into the wall, light still on.',
    prompt: L('arjunThought', "Something here doesn't fit. What is it?", 'यहाँ कुछ तो मेल नहीं खा रहा। क्या है?'),
    options: [
      { text: 'The lock is intact.', hi: 'ताला सही-सलामत है।' },
      { text: 'He heard nothing.', hi: 'उसने कुछ नहीं सुना।' },
      { text: 'The charger: his scooter runs on petrol.', hi: 'चार्जर। उसका स्कूटर तो पेट्रोल वाला है।' },
    ],
    correct: 2,
    wrong: [
      [L('arjunThought', 'Locks can be picked. Not enough. Look again.', 'ताले तो खोले जा सकते हैं। इतना काफ़ी नहीं। फिर से देख।')],
      [L('arjunThought', 'Plenty of people sleep through anything. Not enough. Look again.', 'बहुत लोग कुछ भी हो जाए, सोते रहते हैं। इतना काफ़ी नहीं। फिर से देख।')],
    ] as Line[][],
    solved: [
      L(
        'arjunThought',
        "Why is an EV charger switched on in a petrol-scooter owner's garage? Something else parks here now.",
        'पेट्रोल स्कूटर वाले के गैराज में इलेक्ट्रिक चार्जर क्यों चालू है? अब वहाँ कुछ और खड़ा होता है।',
      ),
      L('arjunThought', 'He sold the scooter, bought an electric one, and wants the insurance money too.', 'स्कूटर बेच दिया, इलेक्ट्रिक वाला ले लिया, और अब बीमे का पैसा भी चाहिए।'),
      L('kabir', '(leaning over) How do you DO that?', 'तू ये करता कैसे है?'),
      L('arjun', "People lie with stories. Details don't know how to lie.", 'लोग कहानियों से झूठ बोलते हैं। डिटेल्स को झूठ बोलना नहीं आता।'),
      L('kabir', 'Write that on a T-shirt.', 'ये तो टी-शर्ट पर छपवाना चाहिए।'),
    ],
  },

  eveningInvite: [L('kabir', 'Chai. My treat. Which means your treat.', 'चाय। मेरी तरफ़ से। मतलब… तेरी तरफ़ से।')] satisfies Dialogue,

  teaStall: {
    order: [L('chaiwala', 'Do cutting? Aa gayi, saab.', 'दो कटिंग? आ गई, साहब।'), L('arjun', 'Kabir, about the 500—', 'कबीर, वो पाँच सौ वाली बात—')],
    kabirLeaves: [L('kabir', '(glancing at his phone a beat too long) One minute, bhai. (walking off) Haan… haan, bol…', 'एक मिनट, भाई। हाँ… हाँ, बोल…')],
    stranger: [L('stranger', 'Mr. Rathore?', 'मिस्टर राठौड़?'), L('arjun', 'Yes?', 'जी?')],
    strangerGone: [L('arjun', 'Excuse me, who are—', 'सुनिए, आप कौन—'), L('arjunThought', "…He's gone.", '…चला गया।')],
    kabirBack: [
      L('kabir', 'Who was that?', 'कौन था वो?'),
      L('arjun', '(pocketing the envelope) Nobody. Wrong person.', 'कोई नहीं। ग़लत आदमी।'),
      L('kabir', "(watching the road a little too long) …Hm. Okay. Drink your chai, it's getting cold.", 'हम्म। ठीक है। चाय पी, ठंडी हो रही है।'),
    ],
  },

  night: {
    card: '11:20 PM',
    note: 'Tomorrow.\n10:00 AM.\nCome alone.\n\n— Block C, Sector 9, Basement Reception —',
    afterNote: [
      L('arjunThought', 'Tomorrow. 10 AM. Come alone.', 'कल। सुबह दस बजे। अकेले आना।'),
      L('arjun', 'No name. No number.', 'न कोई नाम। न कोई नंबर।'),
      L('arjunThought', 'Who sends a letter in 2026?', 'आजकल चिट्ठी कौन भेजता है?'),
    ],
    call: [
      L('caller', "Tomorrow, don't be late.", 'कल। देर मत करना।'),
      L('arjun', 'Who is this?', 'कौन बोल रहा है?'),
      L('caller', 'Your life may change.', 'तुम्हारी ज़िंदगी बदल सकती है।'),
    ],
    afterCall: [L('arjun', '…Hello? Hello?', 'हेलो? हेलो?')],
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
