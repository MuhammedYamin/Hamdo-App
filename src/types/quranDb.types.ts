export interface ReaderAyah {
  id: number;
  jozz: number;
  surah_id: number;
  surah_name_ar: string;
  surah_name_en: string;
  page: number;
  number_in_surah: number;
  text: string;
  translation: string;
}

export interface ReaderPage {
  pageNumber: number;
  verses: ReaderAyah[];
}
