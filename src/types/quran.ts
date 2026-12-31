export type QariCode = '01' | '02' | '03' | '04' | '05' | '06';

export interface QariOption {
  code: QariCode;
  name: string;
}

export const QARI_OPTIONS: QariOption[] = [
  { code: '05', name: 'Misyari Rasyid Al-Afasi' },
  { code: '03', name: 'Abdurrahman As-Sudais' },
  { code: '06', name: 'Yasser Al-Dosari' },
  { code: '01', name: 'Abdullah Al-Juhany' },
  { code: '02', name: 'Abdul Muhsin Al-Qasim' },
  { code: '04', name: 'Ibrahim Al-Dossari' },
];

export interface SurahSummary {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
  deskripsi: string;
  audioFull: Record<QariCode, string>;
}

export interface AyatItem {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio: Record<QariCode, string>;
}

export interface SurahRef {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
}

export interface SurahDetail extends SurahSummary {
  ayat: AyatItem[];
  suratSelanjutnya: SurahRef | false;
  suratSebelumnya: SurahRef | false;
}

export interface TafsirItem {
  ayat: number;
  teks: string;
}

export interface SurahTafsirResponse {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: string;
  arti: string;
  deskripsi: string;
  tafsir: TafsirItem[];
}

export interface BookmarkItem {
  id: string;
  surahNomor: number;
  surahName: string;
  surahArabic: string;
  ayatNomor: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  savedAt: number;
}

export interface LastReadState {
  surahNomor: number;
  surahName: string;
  surahArabic: string;
  ayatNomor: number;
  updatedAt: number;
}

export type TafsirType = 'wajiz' | 'tahlili';

export type AudioPlaybackRate = 0.8 | 1 | 1.5;

export interface ReadingPreferences {
  showLatin: boolean;
  showTranslation: boolean;
  enableTafsir: boolean;
  enableTajwid: boolean;
  tafsirType: TafsirType;
  arabicFontSize: number;
  qari: QariCode;
  audioPlaybackRate: AudioPlaybackRate;
  audioAutoAdvance: boolean;
  theme: 'light' | 'dark';
}
