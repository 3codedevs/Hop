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
}

/**
 * The Plan home screen in five languages. These are first drafts: have a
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
  },
};

export const useStrings = () => LANGS[useLang()];
