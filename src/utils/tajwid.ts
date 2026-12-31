export type TajwidRuleId =
  | 'iqlab'
  | 'ikhfa'
  | 'idgham_bighunnah'
  | 'idgham_bilaghunnah'
  | 'ghunnah'
  | 'qalqalah'
  | 'mad';

export interface TajwidLegendItem {
  id: TajwidRuleId;
  name: string;
  letters: string;
  description: string;
  exampleArabic: string;
  textClass: string;
  swatchClass: string;
}

export const TAJWID_LEGEND: TajwidLegendItem[] = [
  {
    id: 'iqlab',
    name: 'Iqlab',
    letters: 'نْ / tanwin bertemu ب',
    description:
      'Bunyi nun mati atau tanwin berubah menjadi bunyi huruf mim (m) disertai dengung sepanjang 2 harakat.',
    exampleArabic: 'لَيُنْۢبَذَنَّ',
    textClass: 'text-[#1D4ED8] dark:text-sky-400',
    swatchClass: 'bg-[#1D4ED8] dark:bg-sky-400',
  },
  {
    id: 'ikhfa',
    name: 'Ikhfa (Haqiqi & Syafawi)',
    letters: 'نْ / tanwin + ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك, atau مْ + ب',
    description:
      'Dibaca samar-samar antara izhar dan idgham disertai dengung sepanjang 2 harakat.',
    exampleArabic: 'يُنْفِقُوْنَ',
    textClass: 'text-[#15803D] dark:text-emerald-400',
    swatchClass: 'bg-[#15803D] dark:bg-emerald-400',
  },
  {
    id: 'idgham_bighunnah',
    name: 'Idgham Bighunnah & Mimi',
    letters: 'نْ / tanwin + ي ن م و, atau مْ + م',
    description:
      'Bunyi dileburkan ke huruf berikutnya disertai dengung (ghunnah) sepanjang 2 harakat.',
    exampleArabic: 'هُدًى مِّنْ',
    textClass: 'text-[#7E22CE] dark:text-purple-400',
    swatchClass: 'bg-[#7E22CE] dark:bg-purple-400',
  },
  {
    id: 'idgham_bilaghunnah',
    name: 'Idgham Bilaghunnah',
    letters: 'نْ / tanwin bertemu ل atau ر',
    description:
      'Bunyi nun mati atau tanwin dileburkan sempurna ke huruf lam atau ra tanpa dengung.',
    exampleArabic: 'مِنْ رَّبِّهِمْ',
    textClass: 'text-[#57534E] dark:text-stone-400',
    swatchClass: 'bg-[#57534E] dark:bg-stone-400',
  },
  {
    id: 'ghunnah',
    name: 'Ghunnah Musyaddadah',
    letters: 'نّ atau مّ bertasydid',
    description:
      'Huruf nun atau mim bertasydid dibaca dengan dengung yang jelas dari pangkal hidung selama 2 harakat.',
    exampleArabic: 'اِنَّ',
    textClass: 'text-[#B91C1C] dark:text-rose-400',
    swatchClass: 'bg-[#B91C1C] dark:bg-rose-400',
  },
  {
    id: 'qalqalah',
    name: 'Qalqalah',
    letters: 'قْ طْ بْ جْ دْ (sukun)',
    description:
      'Huruf qalqalah yang bertanda sukun dibaca dengan pantulan suara yang jelas.',
    exampleArabic: 'رَزَقْنٰهُمْ',
    textClass: 'text-[#0F766E] dark:text-teal-400',
    swatchClass: 'bg-[#0F766E] dark:bg-teal-400',
  },
  {
    id: 'mad',
    name: 'Mad Wajib / Jaiz / Lazim',
    letters: 'Huruf dengan tanda mad panjang (ٓ)',
    description:
      'Bacaan dipanjangkan 4 hingga 6 harakat sesuai kaidah mad far’i.',
    exampleArabic: 'بِمَآ اُنْزِلَ',
    textClass: 'text-[#C2410C] dark:text-amber-400',
    swatchClass: 'bg-[#C2410C] dark:bg-amber-400',
  },
];

export const TAJWID_RULE_MAP: Record<TajwidRuleId, TajwidLegendItem> = TAJWID_LEGEND.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<TajwidRuleId, TajwidLegendItem>
);

export interface TajwidSegment {
  text: string;
  rule: TajwidRuleId | null;
}

interface ArabicCluster {
  base: string;
  marks: string;
  raw: string;
  isSpace: boolean;
  isWordBreaker: boolean;
}

const COMBINING_MARK_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/;
const WAQAF_OR_PUNCT_RE = /[\u06D6-\u06DF\u06E9\u06DD\u06DE]/;

const SUKUN = '\u0652';
const SHADDA = '\u0651';
const MADDAH = '\u0653';
const SMALL_MADDAH = '\u06E4';
const SMALL_HIGH_MEEM = '\u06E2';
const SMALL_LOW_MEEM = '\u06ED';
const TANWIN_RE = /[\u064B\u064C\u064D]/;
const VOWEL_OR_SUKUN_RE = /[\u064B-\u0652\u0670]/;

const IKHFA_LETTERS = new Set([
  'ت',
  'ث',
  'ج',
  'د',
  'ذ',
  'ز',
  'س',
  'ش',
  'ص',
  'ض',
  'ط',
  'ظ',
  'ف',
  'ق',
  'ك',
]);
const IDGHAM_BIGHUNNAH_LETTERS = new Set(['ي', 'ن', 'م', 'و']);
const IDGHAM_BILAGHUNNAH_LETTERS = new Set(['ل', 'ر']);
const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د']);

function splitArabicClusters(text: string): ArabicCluster[] {
  const clusters: ArabicCluster[] = [];
  for (const ch of text) {
    if (COMBINING_MARK_RE.test(ch) && clusters.length > 0 && !clusters[clusters.length - 1].isSpace) {
      const last = clusters[clusters.length - 1];
      last.marks += ch;
      last.raw += ch;
    } else {
      const isSpace = /\s/.test(ch);
      const isWordBreaker = isSpace || WAQAF_OR_PUNCT_RE.test(ch);
      clusters.push({
        base: ch,
        marks: '',
        raw: ch,
        isSpace,
        isWordBreaker,
      });
    }
  }
  return clusters;
}

function findNextPronouncedCluster(
  clusters: ArabicCluster[],
  fromIndex: number,
  skipSilentTanwinCarrier: boolean
): { index: number; cluster: ArabicCluster; crossedSpace: boolean } | null {
  let crossedSpace = false;
  for (let idx = fromIndex + 1; idx < clusters.length; idx++) {
    const c = clusters[idx];
    if (c.isSpace) {
      crossedSpace = true;
      continue;
    }
    if (c.isWordBreaker) {
      return null;
    }
    if (
      skipSilentTanwinCarrier &&
      (c.base === 'ا' || c.base === 'ى') &&
      !VOWEL_OR_SUKUN_RE.test(c.marks)
    ) {
      continue;
    }
    return { index: idx, cluster: c, crossedSpace };
  }
  return null;
}

export function parseTajwidSegments(text: string): TajwidSegment[] {
  const clusters = splitArabicClusters(text);
  const clusterRules: Array<TajwidRuleId | null> = new Array(clusters.length).fill(null);

  for (let i = 0; i < clusters.length; i++) {
    const curr = clusters[i];
    if (curr.isSpace || curr.isWordBreaker) continue;

    const hasSukun = curr.marks.includes(SUKUN);
    const hasShadda = curr.marks.includes(SHADDA);
    const hasTanwin = TANWIN_RE.test(curr.marks);
    const hasMaddah = curr.marks.includes(MADDAH) || curr.marks.includes(SMALL_MADDAH);
    const hasIqlabMeem = curr.marks.includes(SMALL_HIGH_MEEM) || curr.marks.includes(SMALL_LOW_MEEM);

    // 1. Maddah (Mad Wajib / Jaiz / Lazim)
    if (hasMaddah && !clusterRules[i]) {
      clusterRules[i] = 'mad';
    }

    // 2. Explicit Iqlab marker or Nun Mati / Tanwin
    const isNunMati = curr.base === 'ن' && hasSukun && !hasShadda;
    if (hasIqlabMeem || isNunMati || hasTanwin) {
      const next = findNextPronouncedCluster(clusters, i, hasTanwin);
      const markSilentCarriers = (rule: TajwidRuleId, untilIndex: number) => {
        for (let k = i + 1; k < untilIndex; k++) {
          if (!clusters[k].isSpace && !clusters[k].isWordBreaker) {
            clusterRules[k] = rule;
          }
        }
      };

      if (hasIqlabMeem || next?.cluster.base === 'ب') {
        clusterRules[i] = 'iqlab';
        if (next && next.cluster.base === 'ب') {
          markSilentCarriers('iqlab', next.index);
          clusterRules[next.index] = 'iqlab';
        }
        continue;
      }

      if (next) {
        const nextBase = next.cluster.base;
        if (IDGHAM_BIGHUNNAH_LETTERS.has(nextBase)) {
          // Izhar Mutlaq exception: Nun Mati followed by Waw/Ya in the same word (e.g. الدُّنْيَا, بُنْيَانٌ)
          const isIzharMutlaq = isNunMati && !next.crossedSpace && (nextBase === 'ي' || nextBase === 'و');
          if (!isIzharMutlaq) {
            clusterRules[i] = 'idgham_bighunnah';
            markSilentCarriers('idgham_bighunnah', next.index);
            clusterRules[next.index] = 'idgham_bighunnah';
            continue;
          }
        } else if (IDGHAM_BILAGHUNNAH_LETTERS.has(nextBase)) {
          clusterRules[i] = 'idgham_bilaghunnah';
          markSilentCarriers('idgham_bilaghunnah', next.index);
          clusterRules[next.index] = 'idgham_bilaghunnah';
          continue;
        } else if (IKHFA_LETTERS.has(nextBase)) {
          clusterRules[i] = 'ikhfa';
          markSilentCarriers('ikhfa', next.index);
          clusterRules[next.index] = 'ikhfa';
          continue;
        }
      }
    }

    // 3. Mim Mati (Ikhfa Syafawi & Idgham Mimi)
    if (curr.base === 'م' && hasSukun && !hasShadda) {
      const next = findNextPronouncedCluster(clusters, i, false);
      const markSilentCarriers = (rule: TajwidRuleId, untilIndex: number) => {
        for (let k = i + 1; k < untilIndex; k++) {
          if (!clusters[k].isSpace && !clusters[k].isWordBreaker) {
            clusterRules[k] = rule;
          }
        }
      };

      if (next) {
        if (next.cluster.base === 'ب') {
          clusterRules[i] = 'ikhfa';
          markSilentCarriers('ikhfa', next.index);
          clusterRules[next.index] = 'ikhfa';
          continue;
        }
        if (next.cluster.base === 'م') {
          clusterRules[i] = 'idgham_bighunnah';
          markSilentCarriers('idgham_bighunnah', next.index);
          clusterRules[next.index] = 'idgham_bighunnah';
          continue;
        }
      }
    }

    // 4. Ghunnah Musyaddadah (نّ / مّ)
    if ((curr.base === 'ن' || curr.base === 'م') && hasShadda && !clusterRules[i]) {
      clusterRules[i] = 'ghunnah';
      continue;
    }

    // 5. Qalqalah (قْ طْ بْ جْ دْ)
    if (QALQALAH_LETTERS.has(curr.base) && hasSukun && !hasShadda && !clusterRules[i]) {
      clusterRules[i] = 'qalqalah';
    }
  }

  // Merge adjacent clusters sharing the same rule so Arabic cursive ligatures stay intact
  const segments: TajwidSegment[] = [];
  for (let i = 0; i < clusters.length; i++) {
    const rule = clusterRules[i];
    const raw = clusters[i].raw;
    const prev = segments[segments.length - 1];
    if (prev && prev.rule === rule) {
      prev.text += raw;
    } else {
      segments.push({ text: raw, rule });
    }
  }

  return segments;
}
