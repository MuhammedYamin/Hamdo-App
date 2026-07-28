import { Platform } from 'react-native';

export const DB_NAME = 'quran.db';
export const ARCHIVE_NAME = 'quran.db.zip';
export const INSTALLED_DB_HASH_KEY = 'installed_quran_db_hash';

export const TARGET_DB_DIR = Platform.select({
  android: '/data/data/com.hamdoapp/databases',
  ios: `${require('@dr.pogodin/react-native-fs').LibraryDirectoryPath}/LocalDatabase`,
  default: `${require('@dr.pogodin/react-native-fs').DocumentDirectoryPath}/databases`,
});

export const TARGET_DB_PATH = `${TARGET_DB_DIR}/${DB_NAME}`;