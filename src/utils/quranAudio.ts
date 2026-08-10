// utils/quranAudio.ts

export interface Reciter {
  id: string;
  name: string;
  path: string; // EveryAyah folder path
  serverUrl?: string; // MP3Quran base URL (Full Surah Audio)
}

export const RECITERS: Reciter[] = [
  { id: 'alafasy', name: 'Mishary Rashid Alafasy', path: 'Alafasy_128kbps', serverUrl: 'https://server8.mp3quran.net/afs' },
  { id: 'dussary', name: 'Yasser Ad-Dussary', path: 'Yasser_Ad-Dussary_128kbps', serverUrl: 'https://server11.mp3quran.net/yasser' },
  { id: 'sudais', name: 'Abdur-Rahman As-Sudais', path: 'Abdurrahmaan_As-Sudais_192kbps', serverUrl: 'https://server11.mp3quran.net/sds' },
  { id: 'husary', name: 'Mahmoud Khalil Al-Husary', path: 'Husary_128kbps', serverUrl: 'https://server13.mp3quran.net/hssr' },
  { id: 'minshawi', name: 'Mohamed Siddiq El-Minshawi', path: 'Minshawy_Murattal_128kbps', serverUrl: 'https://server10.mp3quran.net/minsh' },
  { id: 'abdulbaset', name: 'AbdulBaset AbdulSamad (Murattal)', path: 'Abdul_Basit_Murattal_192kbps', serverUrl: 'https://server7.mp3quran.net/basit' },
  { id: 'shuraym', name: 'Saood Ash-Shuraym', path: 'Saood_ash-Shuraym_128kbps', serverUrl: 'https://server7.mp3quran.net/shur' },
  { id: 'maher', name: 'Maher Al Muaiqly', path: 'MaherAlMuaiqly128kbps', serverUrl: 'https://server12.mp3quran.net/maher' },
  { id: 'ghamadi', name: 'Saad El Ghamidi', path: 'Ghamadi_40kbps', serverUrl: 'https://server7.mp3quran.net/s_gmd' },
  { id: 'abdulbaset_mujawwad', name: 'AbdulBaset AbdulSamad (Mujawwad)', path: 'Abdul_Basit_Mujawwad_128kbps', serverUrl: 'https://server7.mp3quran.net/basit_mjwd' },
  { id: 'minshawi_mujawwad', name: 'Mohamed Siddiq El-Minshawi (Mujawwad)', path: 'Minshawy_Mujawwad_192kbps', serverUrl: 'https://server10.mp3quran.net/minsh_mjwd' },
  { id: 'husary_mujawwad', name: 'Mahmoud Khalil Al-Husary (Mujawwad)', path: 'Husary_128kbps_Mujawwad', serverUrl: 'https://server13.mp3quran.net/hssr_mjwd' },
  { id: 'tablawi', name: 'Mohammad Al Tablaway', path: 'Mohammad_al_Tablaway_128kbps', serverUrl: 'https://server12.mp3quran.net/tblba' },
  { id: 'banna', name: 'Mahmud Ali Al Banna', path: 'Mahmoud_Ali_Al_Banna_32kbps', serverUrl: 'https://server8.mp3quran.net/bna' },
  { id: 'ajamy', name: 'Ahmed ibn Ali Al-Ajamy', path: 'ahmed_ibn_ali_al_ajamy_128kbps', serverUrl: 'https://server10.mp3quran.net/ajm' },
  { id: 'hudhaify', name: 'Ali Al-Hudhaify', path: 'Hudhaify_128kbps', serverUrl: 'https://server9.mp3quran.net/hthfi' },
  { id: 'qahtani', name: 'Khaalid Abdullaah Al-Qahtanee', path: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', serverUrl: 'https://server10.mp3quran.net/qht' },
  { id: 'muhammad_ayyoub', name: 'Muhammad Ayyoub', path: 'Muhammad_Ayyoub_128kbps', serverUrl: 'https://server8.mp3quran.net/ayoob' },
  { id: 'jibreel', name: 'Muhammad Jibreel', path: 'Muhammad_Jibreel_128kbps', serverUrl: 'https://server8.mp3quran.net/jbrl' },
  { id: 'bukhatir', name: 'Salah Bukhatir', path: 'Salah_Bukhatir_128kbps', serverUrl: 'https://server8.mp3quran.net/bu_khtr' },
  { id: 'badair', name: 'Salah Al-Budair', path: 'Salah_Al_Budair_128kbps', serverUrl: 'https://server6.mp3quran.net/s_bdr' },
  { id: 'basfar', name: 'Abdullah Basfar', path: 'Abdullah_Basfar_192kbps', serverUrl: 'https://server6.mp3quran.net/bsfr' },
  { id: 'shatri', name: 'Abu Bakr Ash-Shatri', path: 'Abu_Bakr_Ash-Shaatree_128kbps', serverUrl: 'https://server11.mp3quran.net/shatri' },
  { id: 'rifai', name: 'Hani Ar-Rifai', path: 'Hani_Rifai_192kbps', serverUrl: 'https://server8.mp3quran.net/hrefe' },
  { id: 'tunaiji', name: 'Khalefa Al-Tunaiji', path: 'Khalefa_Al_Tunaiji_64kbps', serverUrl: 'https://server12.mp3quran.net/tnaij' },
];

export function getAyahAudioUrl(
  surah: number,
  ayah: number,
  reciterPath: string
): string {
  const surahPad = String(surah).padStart(3, '0');
  const ayahPad = String(ayah).padStart(3, '0');
  return `https://www.everyayah.com/data/${reciterPath}/${surahPad}${ayahPad}.mp3`;
}

export function getSurahAudioUrl(
  surah: number,
  serverUrl?: string
): string {
  const defaultServer = 'https://server8.mp3quran.net/afs';
  const base = serverUrl || defaultServer;
  const surahPad = String(surah).padStart(3, '0');
  return `${base}/${surahPad}.mp3`;
}

/** Formats seconds into MM:SS string (e.g. 134 -> "02:14") */
export function formatAudioTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
