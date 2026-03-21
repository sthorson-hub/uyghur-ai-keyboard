// A lightweight, local dictionary for immediate "Next Letter/Word" prediction.
// This runs on the client (browser/device) to ensure 0ms latency while typing.

const USER_VOCAB_KEY = 'uyghur_user_vocab_v1';

const COMMON_UYGHUR_WORDS = [
  // --- Pronouns & People ---
  "مەن", "سەن", "سىز", "ئۇ", "بىز", "سىلەر", "سىزلەر", "ئۇلار", 
  "ئادەم", "كىشى", "دوست", "مۇئەللىم", "ئوقۇغۇچى", "بالا", "قىز", "ئوغۇل",
  "ئاتا", "ئانا", "ئاكا", "ئۇكا", "ھەدە", "سىڭىل", "خوشنا", "مېھمان",

  // --- Common Verbs (Stems & Conjugations) ---
  "بار", "يوق", "كېرەك", "بولدى", "بولىدۇ", 
  "قىل", "قىلدىم", "قىلىۋاتىمەن", "قىلايلى",
  "باردىم", "بارىمىز", "كەلدىم", "كەلدۇق", "كېلىڭ",
  "يەيمەن", "يەڭ", "ئىچىمەن", "ئىچىڭ", 
  "كۆردۈم", "كۆرۈڭ", "بىلىمەن", "بىلمەيمەن",
  "ئوقۇيمەن", "يازىمەن", "سۆزلەيمەن", "ئاڭلايمەن",
  "ماڭايلى", "تۇرۇڭ", "ئولتۇرۇڭ", "ساقلاڭ", "چۈشەندىم",

  // --- Greetings & Interactions ---
  "ياخشىمۇسىز", "ئەسسالامۇ", "ئەلەيكۇم", "ياخشى", "رەھمەت", 
  "خوش", "كەچۈرۈڭ", "ماقۇل", "خەير", "ئامان", "تېنچلىق",
  "مۇبارەك", "قۇتلۇق", "سالام", "كۆرۈشەيلى",

  // --- Time & Date ---
  "بۈگۈن", "ئەتە", "تۈنۈگۈن", "ھازىر", "ۋاقىت", "سائەت", 
  "كۈن", "ئاي", "يىل", "ئەتىگەن", "چۈش", "كەچ", "ئاخشام", 
  "بۇرۇن", "كېيىن", "دائىم", "بەزىدە", "ھەرگىز", "بۇلتۇر",

  // --- Places & Navigation ---
  "مەكتەپ", "ئۆي", "خىزمەت", "بازار", "شەھەر", "يۇرت", "دۇكان", 
  "يول", "كوچا", "دوختۇرخانا", "ئاشخانا", "مەھەللە",
  "ئوڭ", "سول", "ئالدى", "ئارقا", "يۇقىرى", "تۆۋەن", "ئىشخانا",

  // --- Questions ---
  "نېمە", "قانداق", "كىم", "قەيەر", "قەيەردە", "قاچان", "قانچە", 
  "نىمىشقا", "قايسى",

  // --- Food & Drink ---
  "نان", "چاي", "سۇ", "تاماق", "گۆش", "پولۇ", "لەغمەن", "سامسا", 
  "مېۋە", "ئالما", "ئۈزۈم", "تاۋۇز", "قوغۇن", "سۈت", "قېتىق", "تۇخۇم",

  // --- Objects & Tech ---
  "كىتاب", "قەلەم", "تېلېفون", "كومپيۇتېر", "ماشىنا", "پۇل", 
  "سومكا", "دەپتەر", "سائەت", "كۆزەينەك", "رەسىم", "خەت",

  // --- Adjectives & Feelings ---
  "چوڭ", "كىچىك", "ئۇزۇن", "قىسقا", "يېڭى", "كونا",
  "قىزىل", "ئاق", "قارا", "كۆك", "سېرىق", "يېشىل",
  "تاتلىق", "ئاچچىق", "سوغۇق", "ئىسسىق", "ئاسان", "تەس",
  "خۇشال", "خاپا", "ھارغىن", "توق", "ئاچ", "چىرايلىق", "يامان"
];

// Helper to get user words
export const getLearnedWords = (): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(USER_VOCAB_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("Failed to load vocab", e);
    return [];
  }
};

/**
 * Ingests a large block of text (book/article), extracts unique Uyghur words,
 * and saves them to local storage to expand the prediction dictionary.
 */
export const learnFromText = (text: string): number => {
  const existing = getLearnedWords();
  const existingSet = new Set(existing);
  const commonSet = new Set(COMMON_UYGHUR_WORDS);

  // Split by whitespace and common punctuation
  const tokens = text.split(/[\s,.،؛؟!()«»"\-]+/);
  
  // Basic regex to check if a word contains Uyghur/Arabic script characters
  const uyghurRegex = /[\u0600-\u06FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

  let newCount = 0;
  tokens.forEach(t => {
     const clean = t.trim();
     // Must be at least 2 chars, contain Uyghur script, and not already be known
     if (clean.length > 1 && uyghurRegex.test(clean)) {
        if (!existingSet.has(clean) && !commonSet.has(clean)) {
            existingSet.add(clean);
            newCount++;
        }
     }
  });

  if (newCount > 0) {
      localStorage.setItem(USER_VOCAB_KEY, JSON.stringify(Array.from(existingSet)));
  }

  return newCount;
};

/**
 * Returns up to 3 predictions based on the last partial word in the input.
 * Merges system dictionary with learned user vocabulary.
 */
export const getLocalPredictions = (fullText: string): string[] => {
  if (!fullText) return [];

  const words = fullText.trimEnd().split(/\s+/);
  const currentPartial = words[words.length - 1];

  if (!currentPartial || fullText.endsWith(' ')) {
    return [];
  }

  // Combine system + user words
  const userWords = getLearnedWords();
  const allWords = [...COMMON_UYGHUR_WORDS, ...userWords];

  const matches = allWords.filter(word => 
    word.startsWith(currentPartial) && word !== currentPartial
  );

  // Return top 3 unique matches
  return Array.from(new Set(matches)).slice(0, 3);
};