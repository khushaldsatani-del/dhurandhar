/**
 * V1 · M01 — The Ordinary Life. In-game dialogue.
 * Mirrors docs/screenplays/v1/m01-the-ordinary-life.md — keep both in sync.
 *
 * L(speaker, English, Hindi)                          → clean line
 * G(speaker, English, Hindi, English 18+, Hindi 18+)  → line with an adult-language (gaali) version
 *
 * English = natural Indian English (spoken by the English voice track + used as subtitles).
 * Hindi   = natural Delhi Hindi/Hinglish (spoken by the Hindi voice track).
 * RULES §6/§9c: gaali is between characters, for comedy and anger. No communal, caste,
 * religious, regional, national or gender-identity slurs. Suspense + emotional beats stay clean.
 */
import { G, L, type Dialogue, type Line } from '@/systems/dialogue/types';
import type { PhoneThread } from '@/ui/PhoneUI';

export const M01 = {
  opening: {
    cues: ['[Birds]', '[A train, far away]', '[Morning traffic]', '[An old radio]', '[A phone buzzing]'],
    vo: [
      L('vo', 'Every country has secrets.', 'हर देश के कुछ राज़ होते हैं।'),
      L('vo', 'Some are kept behind walls.', 'कुछ राज़ दीवारों के पीछे रखे जाते हैं।'),
      L('vo', 'And some… behind people nobody even notices.', 'और कुछ… ऐसे लोगों के पीछे, जिन पर किसी की नज़र तक नहीं पड़ती।'),
    ],
    card: '6:15 AM · NEW DELHI · DAY 1',
  },

  wakeUp: [
    G('arjun', 'Five more minutes… just five…', 'बस पाँच मिनट… बस पाँच…', 'Five more minutes… bhenchod, this alarm.', 'बस पाँच मिनट… बहनचोद, ये अलार्म।'),
    G('anita', 'Arjun! Are you going to office or not?', 'अर्जुन! ऑफ़िस जाना है या नहीं?', 'Arjun! Haraamkhor, are you going to office or not?', 'अर्जुन! हरामखोर, ऑफ़िस जाना है या नहीं?'),
    G('arjun', "I'm up, Maa! I'm up!", 'उठ गया, माँ! उठ गया!', "I'm up, Maa! Saala, couldn't even finish the dream.", 'उठ गया, माँ! साला, सपना भी पूरा नहीं होने दिया।'),
  ] satisfies Dialogue,

  objects: {
    alarmOff: [
      G('arjunThought', 'Alarm off. Messages… (TAB opens the phone.)', 'अलार्म बंद। मैसेज आए हैं…', 'Alarm off. Messages… must be Hamza, that chutiya. (TAB opens the phone.)', 'अलार्म बंद। मैसेज… हमज़ा ही होगा, चूतिया।'),
    ],
    wardrobe: [
      G('arjun', 'Shirt. Proper investigator look.', 'शर्ट। एकदम इन्वेस्टिगेटर वाला लुक।', 'Shirt. Investigator look. Arre bhenchod, a button just popped.', 'शर्ट। इन्वेस्टिगेटर वाला लुक। अरे बहनचोद, बटन ही टूट गया।'),
      G('arjunThought', 'Ironed. Mostly.', 'प्रेस है। थोड़ी-बहुत।', "Ironed? Ghanta. Who's checking anyway.", 'प्रेस? घंटा। कौन देख रहा है।'),
    ],
    mirror: [
      G('arjun', 'Not bad, Rathore. Not bad at all.', 'बुरा नहीं है, राठौड़। बिल्कुल बुरा नहीं।', 'Look at you, Rathore. Hero material. Saala, Bollywood missed out.', 'क्या लग रहा है, राठौड़। एकदम हीरो। साला, बॉलीवुड ने मिस कर दिया।'),
      L('arjunThought', 'Hair, though… total disaster.', 'बाल तो… पूरा कबाड़ा है।'),
    ],
    sink: [G('arjunThought', 'Brush, splash. Human again.', 'ब्रश, पानी के छींटे। अब जाकर इंसान बना।', 'Brush, splash. Human again. Mostly.', 'ब्रश, छींटे। अब जाकर इंसान बना। लगभग।')],
    bucket: [G('arjunThought', 'Bucket and mug. Delhi water pressure, what else.', 'बाल्टी और मग। दिल्ली का पानी, और क्या।', 'Bucket and mug. Thanks to Delhi Jal Board, those tatte.', 'बाल्टी और मग। जल बोर्ड वालों की मेहरबानी, ससुरे।')],
    fridge: [
      L('arjunThought', "Milk, eggs, three-day-old dal… and Maa's 'touch it and die' pickle.", 'दूध, अंडे, तीन दिन पुरानी दाल… और माँ का "हाथ लगाया तो मरेगा" वाला अचार।'),
    ],
    laptop: [
      G(
        'arjunThought',
        'Claim 4471. Scooter "stolen" from a locked garage. Something smells off. Later.',
        'क्लेम 4471. बंद गैराज से स्कूटर "चोरी"। कुछ तो गड़बड़ है। बाद में देखता हूँ।',
        'Claim 4471. Scooter "stolen" from a locked garage. Gupta ji is doing some proper chutiyapa. Later.',
        'क्लेम 4471. बंद गैराज से स्कूटर "चोरी"। गुप्ता जी पक्का कोई चूतियापा कर रहे हैं। बाद में।',
      ),
    ],
    // Clean on purpose: the emotional seed of the whole story.
    photos: [
      L('arjunThought', "Me at nine, on Papa's shoulders. He's looking away from the camera.", 'नौ साल का मैं, पापा के कंधों पर। और पापा कैमरे से नज़रें फेरे हुए।'),
      L('arjunThought', 'He always did that.', 'वो हमेशा ऐसा ही करते थे।'),
      L('arjunThought', 'Twenty years since he left for that "posting". Nobody ever told us where.', 'बीस साल हो गए, जब वो उस "पोस्टिंग" पर गए थे। किसी ने कभी नहीं बताया कि कहाँ।'),
    ],
    balcony: [
      G('arjunThought', 'Delhi waking up. Horns, chai, pigeons.', 'दिल्ली जाग रही है। हॉर्न, चाय, कबूतर।', 'Delhi waking up. Horns, chai, pigeons, and gaaliyan.', 'दिल्ली जाग रही है। हॉर्न, चाय, कबूतर… और गालियाँ।'),
      L('arjunThought', 'Home.', 'घर।'),
    ],
    tvAlone: [L('tv', '…and in other news, the monsoon may arrive early this year…', '…और बाक़ी ख़बरों में, इस साल मानसून जल्दी आ सकता है…')],
    doorNoBreakfast: [
      G('anita', 'Without breakfast? Sit down!', 'बिना नाश्ते के? बैठो चुपचाप!', "Without breakfast? Sit down, nalayak! You've become a skeleton.", 'बिना नाश्ते के? बैठ चुपचाप, नालायक! हड्डी बन गया है।'),
    ],
    doorNoClothes: [
      G('anita', 'In that T-shirt? To office? Go and change!', 'इस टी-शर्ट में? ऑफ़िस? जा, कपड़े बदल!', 'In that T-shirt? To office? Ullu ke patthe, go change!', 'इस टी-शर्ट में? ऑफ़िस? उल्लू के पट्ठे, कपड़े बदल!'),
    ],
    doorNight: [L('arjunThought', "It's late. Maa's asleep. Bed.", 'देर हो गई है। माँ सो गई हैं। चल, सो जा।')],
  } satisfies Record<string, Dialogue>,

  breakfast: [
    G(
      'anita',
      'There you are. Sit. Aloo parathas. And no "I\'m not hungry" nonsense.',
      'आ गया? बैठ। आलू के पराठे हैं। और "भूख नहीं है" वाला ड्रामा मत करना।',
      'Nawab sahab has arrived. Sit. Aloo parathas. Say "not hungry" and you get the chappal.',
      'आ गए नवाब साहब। बैठ। आलू के पराठे हैं। "भूख नहीं है" बोला तो चप्पल पड़ेगी।',
    ),
    G('arjun', 'When have I ever said no to parathas? Give me two.', 'पराठों को मैंने कब मना किया? ला, दो दे।', 'When have I ever said no to parathas? Give me two. Three.', 'पराठों को कब मना किया मैंने? ला, दो दे। नहीं, तीन।'),
    G('anita', 'Hmph. Eat. And butter, I can see you hiding it.', 'हुंह। खा। और मक्खन छुपा क्यों रहा है, दिख रहा है मुझे।', 'Hmph. Eat. Don\'t hide the butter, kamine, I can see you.', 'हुंह। खा। मक्खन क्यों छुपा रहा है, कमीने, दिख रहा है मुझे।'),
    {
      prompt: L('anita', 'Coming home for dinner tonight?', 'आज रात खाने पर आएगा?'),
      choices: [
        {
          text: "I'll try, Maa. Promise.",
          hi: 'कोशिश करूँगा, माँ। पक्का।',
          flag: ['v1_m01_dinner', 'try'],
          reply: [G('anita', 'Your "try" is famous in this whole colony.', 'तेरी "कोशिश" पूरी कॉलोनी में मशहूर है।', 'Your "try" is famous in this whole colony, haraami.', 'तेरी "कोशिश" पूरी कॉलोनी में मशहूर है, हरामी।')],
        },
        {
          text: "Don't wait for me. It'll be late.",
          hi: 'मेरा इंतज़ार मत करना। देर हो जाएगी।',
          flag: ['v1_m01_dinner', 'late'],
          reply: [G('anita', "I always wait. That's my job.", 'मैं हमेशा इंतज़ार करती हूँ। यही मेरा काम है।', 'I always wait. And you always come late, nalayak.', 'मैं हमेशा इंतज़ार करती हूँ। और तू हमेशा लेट आता है, नालायक।')],
        },
      ],
    },
    L(
      'tv',
      '…breaking news: security agencies are investigating an unexplained breach at a border logistics hub. Officials have refused to comment on reports that—',
      '…ब्रेकिंग न्यूज़: सीमा के पास एक लॉजिस्टिक्स हब में रहस्यमय सेंधमारी की जाँच चल रही है। अधिकारियों ने उन ख़बरों पर कुछ भी कहने से इनकार कर दिया है कि—',
    ),
    L('arjunThought', '…'),
    L('anita', '(switching channels) Enough bad news before breakfast. Look, this man is making paneer. So peaceful.', 'बस, सुबह-सुबह इतनी बुरी ख़बरें नहीं। देख, ये आदमी पनीर बना रहा है। कितना सुकून है।'),
    G('arjun', 'Maa, that was important.', 'माँ, वो ज़रूरी था।', 'Maa, bhen— …that was important!', 'माँ, बहन— …वो ज़रूरी था!'),
    G('anita', 'Paneer is also important.', 'पनीर भी ज़रूरी है।', 'Mind your tongue! Paneer is also important.', 'ज़ुबान सँभाल! पनीर भी ज़रूरी है।'),
  ] satisfies Dialogue,

  hamzaCall: [
    G('hamza', 'Bhai, where are you?', 'भाई, कहाँ है तू?', 'Abe madarchod, where are you?', 'अबे मादरचोद, कहाँ है तू?'),
    G('arjun', 'On the way.', 'रास्ते में हूँ।', 'On the way, bhenchod.', 'रास्ते में हूँ, बहनचोद।'),
    G('hamza', 'You said that twenty minutes ago!', 'ये तूने बीस मिनट पहले भी बोला था!', 'You said that twenty minutes ago, gaandu!', 'ये तूने बीस मिनट पहले भी बोला था, गांडू!'),
    G('arjun', 'Traffic, yaar.', 'ट्रैफ़िक है यार।', 'Traffic, bhosdike.', 'ट्रैफ़िक है, भोसड़ीके।'),
    G('hamza', 'You live ten minutes away!', 'तू सिर्फ़ दस मिनट दूर रहता है!', 'You live ten minutes away, lavde!', 'तू दस मिनट दूर रहता है, लौड़े!'),
    G(
      'arjun',
      "It's Delhi, yaar. Ten minutes here means half an hour.",
      'दिल्ली है यार। यहाँ दस मिनट का मतलब आधा घंटा होता है।',
      "It's Delhi, jhaatu. Ten minutes here means half an hour.",
      'दिल्ली है, झाटू। यहाँ दस मिनट का मतलब आधा घंटा होता है।',
    ),
    G('hamza', "Bhalla's asking for you. Just fly.", 'भल्ला सर पूछ रहे हैं। उड़ के आ।', "Bhalla is going full maa-behen on you. Fly, or he'll take your gaand.", 'भल्ला तेरी माँ-बहन एक कर रहा है। उड़ के आ, वरना तेरी गांड मार लेगा।'),
    G('arjun', "Coming. Hang up, I'm driving.", 'आ रहा हूँ। रख, गाड़ी चला रहा हूँ।', "Coming. Hang up, I'm driving, saale.", 'आ रहा हूँ। रख साले, गाड़ी चला रहा हूँ।'),
  ] satisfies Line[],

  pedestrianYells: [
    G('passerby', 'Hey! Watch it!', 'अरे! देख के!', 'Abe andhe, watch it, bhenchod!', 'अबे अंधे, देख के चला, बहनचोद!'),
    G('passerby', 'Slow down, hero!', 'धीरे चला, हीरो!', 'Slow down, hero! Your baap\'s road, is it, madarchod?', 'धीरे, हीरो! तेरे बाप की सड़क है क्या, मादरचोद?'),
    G('passerby', 'Wearing a helmet but no brain?', 'हेलमेट पहना है, दिमाग़ नहीं?', 'Helmet on, brain off, chutiye?', 'हेलमेट पहना है, दिमाग़ घर छोड़ आया, चूतिये?'),
    G('passerbyF', 'This is a footpath, bhaiya!', 'भैया, ये फ़ुटपाथ है!', 'This is a footpath! Kamina kahin ka!', 'भैया, ये फ़ुटपाथ है! कमीना कहीं का!'),
    G('passerby', 'Are you blind?', 'अंधा है क्या?', 'Blind or what, ullu ke patthe?', 'अंधा है क्या, उल्लू के पट्ठे?'),
    G('passerbyF', 'These boys these days!', 'आजकल के लड़के!', 'These boys these days! Suar ki aulad!', 'आजकल के लड़के! सूअर की औलाद!'),
  ] satisfies Line[],

  driverYells: [
    G('passerby', "Who'll give the indicator?", 'इंडिकेटर कौन देगा?', 'Abe saale, who\'ll give the indicator, your baap?', 'अबे साले, इंडिकेटर तेरा बाप देगा?'),
    G('passerby', "Can't drive? Stay home!", 'चलानी नहीं आती तो घर बैठ!', "Can't drive? Then sit at home, gaandu!", 'गाड़ी चलानी नहीं आती तो घर बैठ, गांडू!'),
    G('passerby', 'Where are your eyes?', 'आँखें कहाँ हैं?', 'Where are your eyes, bhosdiwale?', 'आँखें कहाँ हैं, भोसड़ीवाले?'),
    G('passerby', 'My new bumper!', 'मेरा नया बम्पर!', 'My new bumper, madarchod! Teri maa ki…', 'मेरा नया बम्पर, मादरचोद! तेरी माँ की…'),
    G('passerby', 'Mad or what?', 'पागल है क्या?', 'Mad or what, lodu?', 'पागल है क्या, लोडू?'),
    G('passerby', 'Learn to drive first!', 'पहले चलाना सीख!', 'Learn to drive first, jhaant ke baal!', 'पहले चलाना सीख, झाँट के बाल!'),
  ] satisfies Line[],

  crashYells: [
    G('arjun', 'Oof!', 'उफ़्फ़!', 'Bhenchod!', 'बहनचोद!'),
    G('arjun', 'Sorry, sorry!', 'सॉरी, सॉरी!', 'Teri— sorry, sorry!', 'तेरी— सॉरी, सॉरी!'),
    G('arjun', 'Arre yaar!', 'अरे यार!', 'Madarchod, my knee!', 'मादरचोद, मेरा घुटना!'),
    G('arjun', 'Ow!', 'आह!', 'Ah, chutiyapa!', 'आह, चूतियापा!'),
  ] satisfies Line[],

  cow: [L('arjun', 'Gau mata, a little to the side, please. Office hai.', 'गौ माता, थोड़ा साइड प्लीज़। ऑफ़िस है।')] satisfies Line[],
  pothole: [G('arjunThought', 'Pothole. Welcome to Delhi.', 'गड्ढा। दिल्ली में आपका स्वागत है।', 'Pothole. MCD ki maa ki—', 'गड्ढा। एमसीडी की माँ की—')] satisfies Line[],

  // ── Mission beats (GTA-style objectives) ──
  snatch: [
    G('aunty', "Thief! Thief! He's taken my purse!", 'चोर! चोर! मेरा पर्स ले गया!', 'Thief! Haraamzaade took my purse! Somebody catch him!', 'चोर! हरामज़ादा मेरा पर्स ले गया! पकड़ो उसे!'),
    G('arjun', 'Oh, come on…', 'अरे यार…', 'Oh, bhenchod. Not today.', 'अरे बहनचोद। आज नहीं।'),
  ] satisfies Line[],
  snatchClose: [G('arjunThought', 'Closer. Knock him off the scooter.', 'और पास। स्कूटर से गिरा दे इसे।', 'Closer. Ram the madarchod off his scooter.', 'और पास। ठोक दे इस मादरचोद को।')] satisfies Line[],
  caught: [
    G('snatcher', 'Sorry bhai, sorry! It was a mistake!', 'सॉरी भाई, सॉरी! ग़लती हो गई!', "Bhai, forgive me! I swear on my mother, last time!", 'भाई माफ़ कर दे! माँ क़सम, आख़िरी बार!'),
    G('arjun', 'The purse. Now.', 'पर्स। अभी।', 'The purse. Now, bhosdike.', 'पर्स दे। अभी, भोसड़ीके।'),
    G('snatcher', '(hands it over and runs) Take it, take it!', 'ले लो, ले लो!', '(hands it over and runs) Take it, take it, bas!', 'ले लो, ले लो, बस!'),
    G('arjunThought', "Let him go. I'm late enough already.", 'जाने दे। वैसे ही लेट हूँ।', "Let him go. Bhalla's going to kill me anyway.", 'जाने दे। भल्ला वैसे ही मेरी लेने वाला है।'),
  ] satisfies Dialogue,
  observed: [L('arjunThought', '…Who sends a message like that?', '…ऐसा मैसेज कौन भेजता है?')] satisfies Line[],

  hamzaOffice: [
    G('hamza', 'Mr. Arjun Rathore, arriving at 10:05 like a VIP.', 'आइए अर्जुन राठौड़ जी, दस बजकर पाँच मिनट, बिल्कुल वीआईपी की तरह।', 'Mr. Arjun Rathore, 10:05, like a VIP chutiya.', 'आइए अर्जुन राठौड़ साहब, दस बजकर पाँच, बिल्कुल वीआईपी चूतिये की तरह।'),
    G('arjun', 'Did Bhalla sir notice?', 'भल्ला सर ने देखा?', 'Did Bhalla notice?', 'भल्ला ने देखा?'),
    G(
      'hamza',
      "Noticed? He wrote it in his little diary. Your name's in there more often than his wife's.",
      'देखा? अपनी छोटी डायरी में लिख भी लिया। उस डायरी में तेरा नाम उनकी बीवी से ज़्यादा बार है।',
      "Noticed? Wrote it in his little diary. Your name's in there more than his wife's. Tharki buddha.",
      'देखा? अपनी छोटी डायरी में लिख भी लिया। उसमें तेरा नाम उसकी बीवी से ज़्यादा बार है। ठरकी बुड्ढा।',
    ),
    G('arjun', 'Let him write. What will he do, fire me?', 'लिखने दे। क्या करेगा, निकाल देगा?', "Let him write. What'll he do, fire me? Let him try.", 'लिखने दे। क्या उखाड़ लेगा? निकाल देगा? निकाल के दिखाए।'),
    G(
      'hamza',
      "Anyway. Pinky Didi's wedding, the 14th. You're dancing.",
      'ख़ैर। पिंकी दीदी की शादी, चौदह तारीख़। तू नाचेगा।',
      "Anyway. Pinky Didi's wedding, the 14th. You're dancing, bhenchod, even if I have to drag you by the collar.",
      'ख़ैर। पिंकी दीदी की शादी, चौदह को। तू नाचेगा, बहनचोद, चाहे कॉलर पकड़ के घसीटना पड़े।',
    ),
    G('arjun', "I don't dance. You know that.", 'मैं नहीं नाचता। तुझे पता है।', "I don't dance, bhai. You know that.", 'मैं नहीं नाचता, भाई। तुझे पता है ना।'),
    G('hamza', 'At a Punjabi wedding nobody asks. They just pull you in.', 'पंजाबी शादी में कोई पूछता नहीं। बस खींच लेते हैं।', 'At a Punjabi wedding nobody asks, chutiye. They just pull you in.', 'पंजाबी शादी में कोई पूछता नहीं, चूतिये। बस खींच लेते हैं।'),
    G('hamza', 'Also, my five hundred rupees.', 'और हाँ, मेरे पाँच सौ रुपये।', 'Also, my five hundred rupees, bhikhari.', 'और हाँ, मेरे पाँच सौ रुपये, भिखारी।'),
    G('arjun', "Put it in Bhalla's diary.", 'भल्ला की डायरी में लिख दे।', "Write it in Bhalla's diary, lavde.", 'भल्ला की डायरी में लिख दे, लौड़े।'),
  ] satisfies Dialogue,

  claim: {
    title: 'CLAIM #4471 · MOTOR THEFT',
    body:
      'Mr. S. Gupta says his PETROL scooter was stolen from his locked garage between 11 PM and 6 AM.\n\n' +
      'He was asleep and heard nothing. Garage lock: intact.\n\n' +
      'Photo: empty garage. An ELECTRIC-scooter charger plugged into the wall, light still on.',
    prompt: L('arjunThought', "Something doesn't fit. What is it?", 'कुछ तो मेल नहीं खा रहा। क्या है?'),
    options: [
      { text: 'The lock is intact.', hi: 'ताला सही-सलामत है।' },
      { text: 'He heard nothing.', hi: 'उसने कुछ नहीं सुना।' },
      { text: 'The charger. His scooter runs on petrol.', hi: 'चार्जर। उसका स्कूटर तो पेट्रोल वाला है।' },
    ],
    correct: 2,
    wrong: [
      [G('arjunThought', 'Locks can be picked. Not enough. Look again.', 'ताले खुल जाते हैं। इतना काफ़ी नहीं। फिर से देख।', 'Locks can be picked, chutiye. Look again.', 'ताले तो खुल जाते हैं, चूतिये। फिर से देख।')],
      [G('arjunThought', 'People sleep through anything. Look again.', 'लोग कुछ भी हो, सोते रहते हैं। फिर से देख।', 'People sleep like Kumbhkaran. Look again, bhenchod.', 'लोग कुंभकरण की तरह सोते हैं। फिर से देख, बहनचोद।')],
    ] as Line[][],
    solved: [
      L('arjunThought', "Why is an EV charger on in a petrol-scooter man's garage? Something else parks there now.", 'पेट्रोल स्कूटर वाले के गैराज में इलेक्ट्रिक चार्जर क्यों चालू है? अब वहाँ कुछ और खड़ा होता है।'),
      G(
        'arjunThought',
        'He sold the scooter, bought an electric one, and wants the insurance money as well.',
        'स्कूटर बेच दिया, इलेक्ट्रिक ले लिया, और ऊपर से बीमे का पैसा भी चाहिए।',
        'Sold the scooter, bought an electric one, and wants the insurance money too. Saala chor.',
        'स्कूटर बेच दिया, इलेक्ट्रिक ले लिया, और ऊपर से बीमे का पैसा भी। साला चोर।',
      ),
      G('hamza', '(leaning over) How do you even do that?', 'तू ये करता कैसे है यार?', '(leaning over) Bhenchod, how do you even do that?', 'बहनचोद, तू ये करता कैसे है?'),
      L('arjun', "People lie with stories. Details don't know how to lie.", 'लोग कहानियों से झूठ बोलते हैं। डिटेल्स को झूठ बोलना नहीं आता।'),
      G('hamza', 'Print that on a T-shirt.', 'ये टी-शर्ट पे छपवा ले।', 'Print that on a T-shirt, saale philosopher.', 'ये टी-शर्ट पे छपवा ले, साले फ़िलॉसफ़र।'),
    ],
  },

  claimStages: [
    {
      prompt: L('arjunThought', 'So what actually happened to the scooter?', 'तो स्कूटर के साथ असल में हुआ क्या?'),
      options: [
        { text: 'A real thief, with a duplicate key.', hi: 'असली चोर था, डुप्लीकेट चाबी से।' },
        { text: 'He sold it and bought an electric one.', hi: 'उसने बेच दिया और इलेक्ट्रिक ले लिया।' },
        { text: 'The garage was never locked.', hi: 'गैराज कभी बंद ही नहीं था।' },
      ],
      correct: 1,
    },
    {
      prompt: L('arjunThought', 'And what goes in the report?', 'और रिपोर्ट में क्या लिखूँ?'),
      options: [
        { text: 'Approve it. Pay him sixty thousand.', hi: 'पास कर दो। साठ हज़ार दे दो।' },
        { text: 'Hold it. Ask the RTO for sale records.', hi: 'रोक दो। आरटीओ से बिक्री का रिकॉर्ड मँगाओ।' },
        { text: 'Call the police on him right now.', hi: 'अभी पुलिस बुला लो।' },
      ],
      correct: 1,
    },
  ],
  claimWrong: [G('arjunThought', "No… that's a guess, not proof.", 'नहीं… ये अंदाज़ा है, सबूत नहीं।', "No… that's a guess, chutiye, not proof.", 'नहीं… ये अंदाज़ा है, चूतिये, सबूत नहीं।')] satisfies Line[],

  eveningInvite: [G('hamza', 'Chai? My treat. Meaning, your treat.', 'चाय? मेरी तरफ़ से। मतलब… तेरी तरफ़ से।', 'Chai? My treat. Meaning your treat, kanjoos.', 'चाय? मेरी तरफ़ से। मतलब तेरी तरफ़ से, कंजूस।')] satisfies Dialogue,

  teaStall: {
    order: [
      G('chaiwala', 'Two cutting? Coming right up, sahab.', 'दो कटिंग? अभी लाया, साहब।', "Two cutting? Coming, sahab. And last month's udhaar, when, haraamkhoron?", 'दो कटिंग? अभी लाया, साहब। और पिछले महीने का उधार कब दोगे, हरामखोरों?'),
      G('hamza', 'Pappu bhai, write it on his name.', 'पप्पू भाई, इसके नाम पे लिख दो।', 'Pappu bhai, write it in this kanjoos\'s name.', 'पप्पू भाई, इस कंजूस के नाम पे लिख दो।'),
      L('arjun', 'Hamza, about that five hundred—', 'हमज़ा, वो पाँच सौ वाली बात—'),
    ],
    // Suspense beats stay clean.
    hamzaLeaves: [L('hamza', '(glancing at his phone a beat too long) One minute, bhai. (walking off) Haan… haan, bol…', 'एक मिनट, भाई। हाँ… हाँ, बोल…')],
    stranger: [L('stranger', 'Mr. Rathore?', 'मिस्टर राठौड़?'), L('arjun', 'Yes?', 'जी?')],
    strangerGone: [
      L('arjun', 'Excuse me, who are you—', 'सुनिए, आप कौन—'),
      G('arjunThought', "…He's gone.", '…चला गया।', "…He's gone. Bhenchod, what was that?", '…चला गया। बहनचोद, ये क्या था?'),
    ],
    hamzaBack: [
      G('hamza', 'Who was that?', 'कौन था वो?', 'Who was that chutiya?', 'कौन था बे वो चूतिया?'),
      L('arjun', '(pocketing the envelope) Nobody. Wrong person.', 'कोई नहीं। ग़लत आदमी।'),
      L('hamza', "(watching the road a little too long) …Hm. Okay. Drink your chai, it's getting cold.", 'हम्म। ठीक है। चाय पी, ठंडी हो रही है।'),
    ],
  },

  tail: {
    start: [G('arjunThought', "No. Not this time. Let's see where you go.", 'नहीं। इस बार नहीं। देखते हैं तू जाता कहाँ है।', "No. Not this time, bhenchod. Let's see where you go.", 'नहीं। इस बार नहीं, बहनचोद। देखते हैं तू जाता कहाँ है।')] satisfies Line[],
    spotted: [L('stranger', 'Mr. Rathore. Go home.', 'मिस्टर राठौड़। घर जाइए।')] satisfies Line[],
    end: [
      L('arjunThought', 'A black SUV. No number plate.', 'काली एसयूवी। कोई नंबर प्लेट नहीं।'),
      G('arjunThought', 'Who drives around Delhi with no number plate?', 'दिल्ली में बिना नंबर प्लेट कौन घूमता है?', 'Who the hell drives around Delhi with no number plate?', 'दिल्ली में बिना नंबर प्लेट कौन घूमता है, बहनचोद?'),
    ] satisfies Line[],
    hamzaWhere: [G('hamza', "Where did you run off to? Your chai's gone cold.", 'कहाँ भाग गया था? तेरी चाय ठंडी हो गई।', "Where the hell did you disappear, chutiye? Your chai's gone cold.", 'कहाँ मर गया था, चूतिये? तेरी चाय ठंडी हो गई।')] satisfies Line[],
  },

  night: {
    card: '11:20 PM',
    note: 'Tomorrow.\n10:00 AM.\nCome alone.\n\n— Block C, Sector 9, Basement Reception —',
    afterNote: [
      L('arjunThought', 'Tomorrow. Ten in the morning. Come alone.', 'कल। सुबह दस बजे। अकेले आना।'),
      L('arjun', 'No name. No number.', 'न कोई नाम। न कोई नंबर।'),
      G('arjunThought', 'Who even sends letters anymore?', 'आजकल चिट्ठी भेजता कौन है?', 'Who sends letters in 2026, bhenchod? Pigeon next?', 'आजकल चिट्ठी कौन भेजता है, बहनचोद? अगली बार कबूतर?'),
    ],
    call: [
      L('caller', "Tomorrow. Don't be late.", 'कल। देर मत करना।'),
      L('arjun', 'Who is this?', 'कौन बोल रहा है?'),
      L('caller', 'Your life is about to change.', 'तुम्हारी ज़िंदगी बदलने वाली है।'),
    ],
    afterCall: [G('arjun', '…Hello? Hello?', 'हेलो? हेलो?', '…Hello? Hello? …Madarchod.', 'हेलो? हेलो? …मादरचोद।')],
  },
};

export const M01_PHONE: PhoneThread[] = [
  {
    id: 'hamza',
    name: 'Hamza',
    messages: [
      { from: 'Hamza', text: "Bhai don't be late today. Bhalla is in a MOOD." },
      { from: 'Hamza', text: 'Also you owe me 200.' },
      { from: 'Hamza', text: 'And 300 from last week. 500 total. Maths.' },
      { from: 'me', text: 'Good morning to you too.' },
    ],
  },
  {
    id: 'family',
    name: 'Rathore Family 🏠',
    messages: [
      { from: 'Pinky Didi', text: 'Wedding cards printed!!! 14th. NO EXCUSES Arjun.' },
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
