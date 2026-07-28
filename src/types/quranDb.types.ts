export interface ReaderAyah {
  id: number;
  jozz: number;
  surah_id: number;
  surah_name_ar: string;
  surah_name_en: string;
  page: number;
  number_in_surah: number; // mapped from aya_no
  text: string;            // mapped from aya_text
  translation: string;     // mapped from maany_aya
}

export interface ReaderPage {
  pageNumber: number;
  verses: ReaderAyah[];
}