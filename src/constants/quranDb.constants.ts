import { Platform } from 'react-native';
import * as FS from '@dr.pogodin/react-native-fs';

export const DB_NAME = 'quran.db';
export const ARCHIVE_NAME = 'quran.db.zip';
export const INSTALLED_DB_HASH_KEY = 'installed_quran_db_hash';

export const FALLBACK_DB_DIR = Platform.select({
  android: FS.DocumentDirectoryPath,
  ios: `${FS.LibraryDirectoryPath}/LocalDatabase`,
  default: FS.DocumentDirectoryPath,
})!;

export const TARGET_DB_PATH = `${FALLBACK_DB_DIR}/${DB_NAME}`;
