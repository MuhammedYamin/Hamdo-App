// Quran Reader Repository
// This module provides functions to fetch Quran reader data from the database, including verses and their translations.

import { quranDbService } from '../../services/quranDbService';
import { ReaderAyah } from '../../types/quranDb.types';

export const fetchReaderVerses = async (
    mode: 'surah' | 'juz' | 'page',
    targetId: number,
    editionIdentifier: string = 'en.sahih'
): Promise<ReaderAyah[]> => {
    try {
        const db = quranDbService.connectToDatabase();

        let query = '';
        let params: any[] = [];

        const baseSelect = `
        SELECT 
                id,
                jozz,
                sora AS surah_id,
                sora_name_ar AS surah_name_ar,
                sora_name_en AS surah_name_en,
                page,
                aya_no AS number_in_surah,
                aya_text AS text,
                maany_aya AS translation
            FROM quran
        `;


       if (mode === 'surah') {
            query = `${baseSelect} WHERE sora = ? ORDER BY aya_no ASC;`;
            params.push(targetId);
        } else if (mode === 'juz') {
            query = `${baseSelect} WHERE jozz = ? ORDER BY id ASC;`;
            params.push(targetId);
        } else if (mode === 'page') {
            query = `${baseSelect} WHERE page = ? ORDER BY id ASC;`;
            params.push(targetId);
        }

       const result = await db.execute(query, params);
        
        // Extract raw data from items structure to standard array
      return (result?.rows || []) as unknown as ReaderAyah[];
    } catch (error) {
        console.error('[ReaderRepository Error]', error);
        return [];
    }
};

export const fetchReaderContent = async (
  mode: 'surah' | 'juz' | 'page',
  targetId: number
) => {
  const verses = await fetchReaderVerses(mode, targetId);

  const pages = new Map<number, ReaderAyah[]>();

  for (const verse of verses) {
    if (!pages.has(verse.page)) {
      pages.set(verse.page, []);
    }
    pages.get(verse.page)!.push(verse);
  }

  return [...pages.entries()].map(([pageNumber, verses]) => ({
    pageNumber,
    verses,
  }));
};