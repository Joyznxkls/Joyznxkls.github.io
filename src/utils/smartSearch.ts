import type { SurahSummary } from '../types/quran';

export interface SmartSearchMatch {
  surah: SurahSummary;
  score: number;
  targetAyat?: number;
  matchHint?: string;
}

export interface SmartSearchOutput {
  results: SmartSearchMatch[];
  directShortcut?: {
    surahNomor: number;
    ayatNomor?: number;
    label: string;
  };
  parsedAyat?: number;
}

interface AliasEntry {
  surahNomor: number;
  ayatNomor?: number;
  keywords: string[];
  label: string;
}

const POPULAR_ALIASES: AliasEntry[] = [
  {
    surahNomor: 1,
    keywords: ['ummul quran', 'ummul kitab', 'sab ul matsani', 'fatihatul kitab', 'pembuka', 'doa pembuka'],
    label: 'Ummul Qur’an · Pembukaan',
  },
  {
    surahNomor: 2,
    ayatNomor: 255,
    keywords: ['ayat kursi', 'kursi', 'ayatul kursi', 'penjagaan', 'perlindungan diri'],
    label: 'Ayat Kursi (QS. Al-Baqarah : 255)',
  },
  {
    surahNomor: 2,
    ayatNomor: 201,
    keywords: ['sapu jagat', 'doa sapu jagat', 'rabbana atina', 'kebaikan dunia akhirat'],
    label: 'Doa Sapu Jagat (QS. Al-Baqarah : 201)',
  },
  {
    surahNomor: 2,
    ayatNomor: 286,
    keywords: ['akhir baqarah', 'amanarrasul', 'tidak membebani'],
    label: 'Penutup Al-Baqarah (Ayat 286)',
  },
  {
    surahNomor: 2,
    keywords: ['sapi betina', 'fusthaatul quran', 'puasa', 'ramadan', 'ramadhan', 'riba', 'utang piutang'],
    label: 'Pembahasan puasa, riba, & Ayat Kursi',
  },
  {
    surahNomor: 3,
    keywords: ['az zahrawain', 'keluarga imran', 'ali imron', 'imron'],
    label: 'Kisah Keluarga Imran',
  },
  {
    surahNomor: 4,
    keywords: ['perempuan', 'hukum waris', 'warisan', 'anak yatim', 'pernikahan'],
    label: 'Hukum keluarga, wanita, & warisan',
  },
  {
    surahNomor: 12,
    keywords: ['mimpi', 'nabi yusuf', 'zulaikha', 'ketampanan'],
    label: 'Kisah Nabi Yusuf a.s.',
  },
  {
    surahNomor: 13,
    keywords: ['ketenangan hati', 'mengingat allah', 'dzikir', 'petir'],
    label: 'Ketenangan hati dengan mengingat Allah',
  },
  {
    surahNomor: 17,
    keywords: ['bani israil', 'isra miraj', 'orang tua', 'birrul walidain', 'berbakti', 'zina'],
    label: 'Isra Mikraj & adab kepada orang tua',
  },
  {
    surahNomor: 18,
    keywords: ['alkahfi', 'kahfi', 'ashabul kahfi', 'pemuda gua', 'gua', 'jumat', 'dajjal', 'dzulqarnain', 'khidir'],
    label: 'Al-Kahfi · Ashabul Kahfi & hari Jumat',
  },
  {
    surahNomor: 19,
    keywords: ['bunda maryam', 'nabi isa', 'kelahiran isa', 'zakaria'],
    label: 'Kisah Maryam & Nabi Isa a.s.',
  },
  {
    surahNomor: 20,
    ayatNomor: 25,
    keywords: ['rabbisyrahli', 'doa nabi musa', 'lapangkan dada', 'mudahkan urusan'],
    label: 'Doa Nabi Musa (QS. Taha : 25)',
  },
  {
    surahNomor: 21,
    ayatNomor: 87,
    keywords: ['doa nabi yunus', 'la ilaha illa anta', 'subhanaka inni kuntu'],
    label: 'Doa Nabi Yunus (QS. Al-Anbiya : 87)',
  },
  {
    surahNomor: 24,
    ayatNomor: 35,
    keywords: ['ayat cahaya', 'allah nurus samawati', 'cahaya langit'],
    label: 'Ayat Cahaya (QS. An-Nur : 35)',
  },
  {
    surahNomor: 24,
    keywords: ['hijab', 'aurat', 'fitnah', 'berita bohong', 'menundukkan pandangan'],
    label: 'Adab pergaulan & cahaya iman',
  },
  {
    surahNomor: 31,
    keywords: ['nasihat orang tua', 'mendidik anak', 'pendidikan anak', 'syirik'],
    label: 'Nasihat Luqman kepada anaknya',
  },
  {
    surahNomor: 36,
    keywords: ['yaasin', 'ya sin', 'yaseen', 'jantung alquran', 'qolbul quran', 'malam jumat', 'tahlilan'],
    label: 'Yasin · Jantung Al-Qur’an',
  },
  {
    surahNomor: 40,
    keywords: ['al mumin', 'mumin'],
    label: 'Nama lain: Al-Mu’min',
  },
  {
    surahNomor: 41,
    keywords: ['ha mim sajdah', 'hamim sajdah'],
    label: 'Nama lain: Ha Mim As-Sajdah',
  },
  {
    surahNomor: 49,
    keywords: ['akhlak', 'ghibah', 'menggunjing', 'tabayyun', 'prasangka', 'persaudaraan'],
    label: 'Etika sosial, tabayyun, & larangan ghibah',
  },
  {
    surahNomor: 55,
    keywords: ['pengantin alquran', 'nikmat allah', 'fabiayyi ala', 'bersyukur', 'syukur'],
    label: 'Nikmat Allah & rasa syukur',
  },
  {
    surahNomor: 56,
    keywords: ['waqiah', 'wakiah', 'rezeki', 'pembuka rezeki', 'kaya', 'kiamat'],
    label: 'Al-Waqi’ah · Keutamaan rezeki & hari akhir',
  },
  {
    surahNomor: 65,
    ayatNomor: 2,
    keywords: ['ayat seribu dinar', 'seribu dinar', '1000 dinar', 'jalan keluar', 'rezeki tak terduga'],
    label: 'Ayat Seribu Dinar (QS. At-Talaq : 2-3)',
  },
  {
    surahNomor: 67,
    keywords: ['tabarak', 'azab kubur', 'siksa kubur', 'sebelum tidur', 'kerajaan'],
    label: 'Al-Mulk (Tabarak) · Pelindung dari siksa kubur',
  },
  {
    surahNomor: 76,
    keywords: ['ad dahr', 'dahr', 'hal ata'],
    label: 'Nama lain: Ad-Dahr',
  },
  {
    surahNomor: 87,
    keywords: ['sabbihisma', 'al ala'],
    label: 'Sabbihisma · Al-A’la',
  },
  {
    surahNomor: 93,
    keywords: ['dhuha', 'ad dhuha', 'duho', 'pagi', 'sedih', 'tidak meninggalkanmu'],
    label: 'Ad-Duha · Penenang hati saat sedih',
  },
  {
    surahNomor: 94,
    keywords: ['alam nasyrah', 'asy syarh', 'syarh', 'kesulitan kemudahan', 'kelapangan dada', 'tenang'],
    label: 'Alam Nasyrah · Bersama kesulitan ada kemudahan',
  },
  {
    surahNomor: 97,
    keywords: ['lailatul qadar', 'malam kemuliaan', 'seribu bulan', '1000 bulan'],
    label: 'Malam Lailatul Qadar',
  },
  {
    surahNomor: 103,
    keywords: ['waktu', 'ashar', 'sabar', 'nasihat menasihati', 'kerugian'],
    label: 'Al-‘Asr · Pentingnya waktu & kesabaran',
  },
  {
    surahNomor: 108,
    keywords: ['kautsar', 'telaga kautsar', 'nikmat yang banyak', 'kurban'],
    label: 'Al-Kautsar · Nikmat yang berlimpah',
  },
  {
    surahNomor: 111,
    keywords: ['al masad', 'masad', 'abu lahab'],
    label: 'Nama lain: Al-Masad',
  },
  {
    surahNomor: 112,
    keywords: ['qulhu', 'qul huwallahu', 'tauhid', 'keesaan allah', 'tiga qul', '3 qul', 'muawwidzat'],
    label: 'Qulhu · Kemurnian tauhid',
  },
  {
    surahNomor: 113,
    keywords: ['sihir', 'ain', 'penyakit ain', 'perlindungan', 'pagar diri', 'tiga qul', '3 qul', 'muawwidzat'],
    label: 'Perlindungan dari kejahatan & sihir',
  },
  {
    surahNomor: 114,
    keywords: ['waswas', 'bisikan setan', 'perlindungan', 'sebelum tidur', 'tiga qul', '3 qul', 'muawwidzat'],
    label: 'Perlindungan dari bisikan setan',
  },
];

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizePlain(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['‘’`"]/g, '')
    .replace(/[-_./:,;!?()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeArabicPlain(input: string): string {
  return input
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, '')
    .trim();
}

function stripArticlePrefix(word: string): string {
  return word.replace(/^(?:asy|ash|ath|adh|al|ar|as|at|az|ad|an)(?=[a-z]{3,})/, '');
}

export function normalizePhonetic(input: string, stripLeadingArticle = true): string {
  const plain = normalizePlain(input);
  if (!plain) return '';

  const compact = plain.replace(/\s+/g, '');
  const base = stripLeadingArticle ? stripArticlePrefix(compact) : compact;

  return base
    .replace(/tsy/g, 's')
    .replace(/sy|sh|ts/g, 's')
    .replace(/dh/g, 'd')
    .replace(/dz|zh/g, 'z')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'g')
    .replace(/th/g, 't')
    .replace(/q/g, 'k')
    .replace(/oo/g, 'o')
    .replace(/o/g, 'a')
    .replace(/aa+/g, 'a')
    .replace(/ii+/g, 'i')
    .replace(/uu+/g, 'u')
    .replace(/ee+/g, 'e')
    .replace(/([a-z])\1+/g, '$1');
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }
  return prev[b.length];
}

function extractMukadimahSnippet(descPlain: string, tokens: string[]): string | undefined {
  const lower = descPlain.toLowerCase();
  for (const token of tokens) {
    if (token.length < 3) continue;
    const idx = lower.indexOf(token);
    if (idx !== -1) {
      const start = Math.max(0, idx - 26);
      const end = Math.min(descPlain.length, idx + token.length + 42);
      const prefix = start > 0 ? '...' : '';
      const suffix = end < descPlain.length ? '...' : '';
      return `${prefix}${descPlain.slice(start, end).trim()}${suffix}`;
    }
  }
  return undefined;
}

export function runSmartSurahSearch(surahs: SurahSummary[], rawQuery: string): SmartSearchOutput {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return {
      results: surahs.map((surah) => ({ surah, score: 1 })),
    };
  }

  const normalizedQuery = normalizePlain(trimmed);
  const queryClean = normalizedQuery.replace(/^(?:qs|surat|surah)\s+/, '').trim();

  // Handle "juz amma" / "juz 30"
  if (/^juz\s*(?:30|amma)$/.test(queryClean)) {
    const juz30 = surahs
      .filter((s) => s.nomor >= 78)
      .map((surah) => ({
        surah,
        score: 90,
        matchHint: 'Juz 30 (Juz ‘Amma)',
      }));
    return { results: juz30 };
  }

  // Detect explicit "surah:ayat" or "surah ayat N" or "surah N" (e.g. "2:255", "baqarah 255", "kahfi 10")
  let parsedAyat: number | undefined;
  let surahQueryPart = queryClean;

  const colonMatch = trimmed.match(/^(?:qs\.?|surah|surat)?\s*([^:]+?)\s*:\s*(\d{1,3})$/i);
  if (colonMatch) {
    surahQueryPart = normalizePlain(colonMatch[1]);
    parsedAyat = Number(colonMatch[2]);
  } else {
    const spaceAyatMatch = queryClean.match(/^(.+?)\s+(?:ayat\s+)?(\d{1,3})$/);
    if (spaceAyatMatch) {
      surahQueryPart = spaceAyatMatch[1].trim();
      parsedAyat = Number(spaceAyatMatch[2]);
    }
  }

  const plainTarget = surahQueryPart || queryClean;
  const plainCompact = plainTarget.replace(/\s+/g, '');
  const phoneticTarget = normalizePhonetic(plainTarget);
  const tokens = plainTarget.split(' ').filter((t) => t.length >= 2);

  // Check popular shortcut aliases first (e.g. "ayat kursi", "seribu dinar")
  let directShortcut: SmartSearchOutput['directShortcut'];
  for (const alias of POPULAR_ALIASES) {
    if (
      alias.ayatNomor &&
      alias.keywords.some((kw) => {
        const nk = normalizePlain(kw);
        return nk === plainTarget || (plainTarget.length >= 4 && nk.includes(plainTarget));
      })
    ) {
      directShortcut = {
        surahNomor: alias.surahNomor,
        ayatNomor: alias.ayatNomor,
        label: alias.label,
      };
      break;
    }
  }

  const matches: SmartSearchMatch[] = [];

  for (const surah of surahs) {
    let bestScore = 0;
    let matchHint: string | undefined;
    let targetAyat: number | undefined;

    // Validate parsedAyat against surah's verse count
    const validAyat =
      parsedAyat !== undefined && parsedAyat >= 1 && parsedAyat <= surah.jumlahAyat
        ? parsedAyat
        : undefined;

    const plainName = normalizePlain(surah.namaLatin);
    const plainNameCompact = plainName.replace(/\s+/g, '');
    const strippedName = stripArticlePrefix(plainNameCompact);
    const phoneticName = normalizePhonetic(surah.namaLatin);
    const plainArti = normalizePlain(surah.arti);
    const plainTempat = normalizePlain(surah.tempatTurun);
    const descClean = stripHtmlTags(surah.deskripsi);
    const plainDesc = normalizePlain(descClean);

    // 1. Smart surah number match (supports "2", "002", "2:255", and prefix browsing like "1" -> 1, 10..19)
    const numericTarget = /^\d{1,3}$/.test(plainTarget) ? Number.parseInt(plainTarget, 10) : NaN;
    if (!Number.isNaN(numericTarget)) {
      if (surah.nomor === numericTarget) {
        bestScore = Math.max(bestScore, 120);
        if (validAyat) targetAyat = validAyat;
      } else if (
        parsedAyat === undefined &&
        numericTarget >= 1 &&
        String(surah.nomor).startsWith(String(numericTarget))
      ) {
        bestScore = Math.max(bestScore, 84);
      }
    }

    // 2. Arabic script match (diacritic & hamza insensitive)
    const arabicQuery = normalizeArabicPlain(trimmed);
    if (
      surah.nama.includes(trimmed) ||
      (arabicQuery.length >= 2 && normalizeArabicPlain(surah.nama).includes(arabicQuery))
    ) {
      bestScore = Math.max(bestScore, 115);
    }

    // 3. Exact / Prefix / Substring match on normalized Latin name
    if (plainNameCompact === plainCompact || strippedName === plainCompact) {
      bestScore = Math.max(bestScore, 112);
    } else if (
      plainNameCompact.startsWith(plainCompact) ||
      strippedName.startsWith(plainCompact)
    ) {
      bestScore = Math.max(bestScore, 102);
    } else if (plainNameCompact.includes(plainCompact) && plainCompact.length >= 2) {
      bestScore = Math.max(bestScore, 92);
    }

    // 4. Phonetic Indonesian-Arabic match (e.g. "alkahfi" <-> "Al-Kahf", "baqoroh" <-> "Al-Baqarah", "kautsar" <-> "Al-Kausar")
    if (phoneticTarget.length >= 2) {
      if (phoneticName === phoneticTarget) {
        bestScore = Math.max(bestScore, 108);
      } else if (
        phoneticTarget.length >= 3 &&
        phoneticName.length >= 3 &&
        (phoneticName.startsWith(phoneticTarget) || phoneticTarget.startsWith(phoneticName))
      ) {
        bestScore = Math.max(bestScore, 96);
      } else if (
        phoneticTarget.length >= 3 &&
        (phoneticName.includes(phoneticTarget) || phoneticTarget.includes(phoneticName))
      ) {
        bestScore = Math.max(bestScore, 88);
      } else if (phoneticTarget.length >= 4 && Math.abs(phoneticName.length - phoneticTarget.length) <= 2) {
        const dist = levenshtein(phoneticName, phoneticTarget);
        const threshold = phoneticTarget.length >= 6 ? 2 : 1;
        if (dist <= threshold) {
          bestScore = Math.max(bestScore, 82 - dist * 5);
        }
      }
    }

    // 5. Meaning (arti) match
    if (plainArti === plainTarget) {
      bestScore = Math.max(bestScore, 94);
      if (!matchHint) matchHint = `Arti: ${surah.arti}`;
    } else if (plainArti.includes(plainTarget) && plainTarget.length >= 3) {
      bestScore = Math.max(bestScore, 84);
      if (!matchHint) matchHint = `Arti: ${surah.arti}`;
    }

    // 6. Revelation place (Mekah / Makkiyah / Madinah / Madaniyah)
    if (
      (plainTarget.includes('makki') && plainTempat === 'mekah') ||
      (plainTarget.includes('madani') && plainTempat === 'madinah') ||
      (plainTarget.length >= 4 && plainTempat.includes(plainTarget))
    ) {
      bestScore = Math.max(bestScore, 75);
      if (!matchHint) matchHint = `Diturunkan di ${surah.tempatTurun}`;
    }

    // 7. Curated popular aliases, alternate titles, and themes
    for (const alias of POPULAR_ALIASES) {
      if (alias.surahNomor !== surah.nomor) continue;
      for (const kw of alias.keywords) {
        const nk = normalizePlain(kw);
        const pk = normalizePhonetic(kw);
        if (
          nk === plainTarget ||
          pk === phoneticTarget ||
          (plainTarget.length >= 3 && nk.includes(plainTarget)) ||
          (nk.length >= 4 && plainTarget.includes(nk))
        ) {
          const score = nk === plainTarget || pk === phoneticTarget ? 98 : 80;
          if (score > bestScore) {
            bestScore = score;
          }
          if (!matchHint) matchHint = alias.label;
          if (alias.ayatNomor && !targetAyat) {
            targetAyat = alias.ayatNomor;
          }
        }
      }
    }

    // 8. Mukadimah / keterangan surah full-text match
    if (tokens.length > 0 && bestScore < 72) {
      const matchedTokens = tokens.filter((t) => plainDesc.includes(t));
      if (matchedTokens.length === tokens.length) {
        bestScore = Math.max(bestScore, 70);
        if (!matchHint) {
          matchHint = extractMukadimahSnippet(descClean, matchedTokens) ?? 'Terkait dalam keterangan surah';
        }
      } else if (tokens.length > 1 && matchedTokens.length >= Math.ceil(tokens.length * 0.7)) {
        bestScore = Math.max(bestScore, 55);
        if (!matchHint) {
          matchHint = extractMukadimahSnippet(descClean, matchedTokens) ?? 'Terkait dalam keterangan surah';
        }
      }
    }

    if (bestScore > 0) {
      if (validAyat && bestScore >= 75) {
        targetAyat = validAyat;
        matchHint = `Langsung ke Ayat ${validAyat}`;
      }
      matches.push({
        surah,
        score: bestScore,
        targetAyat,
        matchHint,
      });
    }
  }

  matches.sort((a, b) => b.score - a.score || a.surah.nomor - b.surah.nomor);

  return {
    results: matches,
    directShortcut,
    parsedAyat,
  };
}
