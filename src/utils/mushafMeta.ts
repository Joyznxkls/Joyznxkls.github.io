// Standard 604-page Madinah/Kemenag Mushaf starting page for each of the 114 surahs.
export const SURAH_START_PAGES: readonly number[] = [
  1, 2, 50, 77, 106, 128, 151, 177, 187, 208,
  221, 235, 249, 255, 262, 267, 282, 293, 305, 312,
  322, 332, 342, 350, 359, 367, 377, 385, 396, 404,
  411, 415, 418, 428, 434, 440, 446, 453, 458, 467,
  477, 483, 489, 496, 499, 502, 507, 511, 515, 518,
  520, 523, 526, 528, 531, 534, 537, 542, 545, 549,
  551, 553, 554, 556, 558, 560, 562, 564, 566, 568,
  570, 572, 574, 575, 577, 578, 580, 582, 583, 585,
  586, 587, 587, 589, 590, 591, 591, 592, 593, 594,
  595, 595, 596, 596, 597, 597, 598, 598, 599, 599,
  600, 600, 601, 601, 601, 602, 602, 602, 603, 603,
  603, 604, 604, 604,
];

// Standard 30 Juz starting positions as [surahNomor, ayatNomor].
export const JUZ_STARTS: readonly (readonly [number, number])[] = [
  [1, 1],
  [2, 142],
  [2, 253],
  [3, 93],
  [4, 24],
  [4, 148],
  [5, 82],
  [6, 111],
  [7, 88],
  [8, 41],
  [9, 93],
  [11, 6],
  [12, 53],
  [15, 1],
  [17, 1],
  [18, 75],
  [21, 1],
  [23, 1],
  [25, 21],
  [27, 56],
  [29, 46],
  [33, 31],
  [36, 28],
  [39, 32],
  [41, 47],
  [46, 1],
  [51, 31],
  [58, 1],
  [67, 1],
  [78, 1],
];

export function getSurahStartPage(surahNomor: number): number {
  const index = Math.max(0, Math.min(SURAH_START_PAGES.length - 1, Math.round(surahNomor) - 1));
  return SURAH_START_PAGES[index] ?? 1;
}

export function getJuzForVerse(surahNomor: number, ayatNomor = 1): number {
  let juz = 1;
  for (let i = 0; i < JUZ_STARTS.length; i++) {
    const [startSurah, startAyat] = JUZ_STARTS[i];
    if (surahNomor > startSurah || (surahNomor === startSurah && ayatNomor >= startAyat)) {
      juz = i + 1;
    } else {
      break;
    }
  }
  return juz;
}
