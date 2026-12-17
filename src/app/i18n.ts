import { useLang, type Lang } from './store';

interface Strings {
  name: string;
  english: string;
  saved: string;
  morning: string;
  afternoon: string;
  evening: string;
  whereTo: string;
  findBest: string;
  useLocation: string;
  from: string;
  to: string;
  chooseStart: string;
  chooseDest: string;
  leaveAt: string;
  arriveBy: string;
  lagosNow: string;
  recent: string;
  popular: string;
  planDay: string;
  flying: string;
  tabs: { plan: string; map: string; rent: string; trips: string; account: string };
}

/**
 * The tab bar and the Plan home screen in five languages. These are first drafts: have a
 * native speaker check each one before launch.
 */
export const LANGS: Record<Lang, Strings> = {
  en: {
    name: 'English',
    english: 'English',
    saved: 'Language set to English.',
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    whereTo: 'Where to?',
    findBest: 'Find the best way',
    useLocation: 'Use my location',
    from: 'From',
    to: 'To',
    chooseStart: 'Choose where you start',
    chooseDest: 'Choose where you’re going',
    leaveAt: 'Leave at',
    arriveBy: 'Arrive by',
    lagosNow: 'Lagos right now',
    recent: 'Recent',
    popular: 'Popular at rush hour',
    planDay: 'Plan your day',
    flying: 'Flying in?',
    tabs: { plan: 'Plan', map: 'Live map', rent: 'Rent', trips: 'Trips', account: 'Account' },
  },
  pcm: {
    name: 'Naijá',
    english: 'Pidgin',
    saved: 'Na Pidgin we go yarn now.',
    morning: 'Good morning o',
    afternoon: 'Good afternoon o',
    evening: 'Good evening o',
    whereTo: 'Where you dey go?',
    findBest: 'Find the best road',
    useLocation: 'Use where I dey',
    from: 'From',
    to: 'Go',
    chooseStart: 'Pick where you go start from',
    chooseDest: 'Pick where you dey go',
    leaveAt: 'Comot at',
    arriveBy: 'Reach by',
    lagosNow: 'How Lagos be now',
    recent: 'Wetin you do before',
    popular: 'Where people dey go for rush hour',
    planDay: 'Plan your day',
    flying: 'You just land for Lagos?',
    tabs: { plan: 'Plan', map: 'Live map', rent: 'Rent', trips: 'Trips', account: 'Account' },
  },
  yo: {
    name: 'Yorùbá',
    english: 'Yoruba',
    saved: 'A ti yí èdè padà sí Yorùbá.',
    morning: 'Ẹ káàárọ̀',
    afternoon: 'Ẹ káàsán',
    evening: 'Ẹ káalẹ́',
    whereTo: 'Ibo lò ń lọ?',
    findBest: 'Wá ọ̀nà tó dára jù',
    useLocation: 'Lo ibi tí mo wà',
    from: 'Láti',
    to: 'Sí',
    chooseStart: 'Yan ibi tí o ti bẹ̀rẹ̀',
    chooseDest: 'Yan ibi tí ò ń lọ',
    leaveAt: 'Kúrò ní',
    arriveBy: 'Dé ní',
    lagosNow: 'Lagos ní báyìí',
    recent: 'Àwọn tó kọjá',
    popular: 'Ibi tí ọ̀pọ̀ ń lọ',
    planDay: 'Ṣètò ọjọ́ rẹ',
    flying: 'Ṣé o ń balẹ̀ sí Lagos?',
    tabs: { plan: 'Ètò', map: 'Àwòrán', rent: 'Yá ọkọ̀', trips: 'Ìrìn àjò', account: 'Àkọọ́lẹ̀' },
  },
  ig: {
    name: 'Igbo',
    english: 'Igbo',
    saved: 'Asụsụ gị bụ Igbo ugbu a.',
    morning: 'Ụtụtụ ọma',
    afternoon: 'Ehihie ọma',
    evening: 'Mgbede ọma',
    whereTo: 'Ebee ka ị na-aga?',
    findBest: 'Chọta ụzọ kacha mma',
    useLocation: 'Jiri ebe m nọ',
    from: 'Site na',
    to: 'Gaa',
    chooseStart: 'Họrọ ebe ị ga-esi',
    chooseDest: 'Họrọ ebe ị na-aga',
    leaveAt: 'Pụọ n’elekere',
    arriveBy: 'Ruo tupu',
    lagosNow: 'Lagos ugbu a',
    recent: 'Ndị gara aga',
    popular: 'Ebe ọtụtụ mmadụ na-aga',
    planDay: 'Hazie ụbọchị gị',
    flying: 'Ị na-abata na Lagos?',
    tabs: { plan: 'Atụmatụ', map: 'Maapụ', rent: 'Gbazite', trips: 'Njem', account: 'Akaụntụ' },
  },
  ha: {
    name: 'Hausa',
    english: 'Hausa',
    saved: 'An canza harshe zuwa Hausa.',
    morning: 'Barka da safiya',
    afternoon: 'Barka da rana',
    evening: 'Barka da yamma',
    whereTo: 'Ina za ka je?',
    findBest: 'Nemo hanya mafi kyau',
    useLocation: 'Yi amfani da inda nake',
    from: 'Daga',
    to: 'Zuwa',
    chooseStart: 'Zaɓi inda za ka fara',
    chooseDest: 'Zaɓi inda za ka je',
    leaveAt: 'Tashi da',
    arriveBy: 'Isa kafin',
    lagosNow: 'Lagos yanzu',
    recent: 'Na kwanan nan',
    popular: 'Wuraren da mutane da yawa ke zuwa',
    planDay: 'Tsara ranarka',
    flying: 'Kana sauka a Lagos?',
    tabs: { plan: 'Tsari', map: 'Taswira', rent: 'Haya', trips: 'Tafiye-tafiye', account: 'Asusu' },
  },
};

export const useStrings = () => LANGS[useLang()];
