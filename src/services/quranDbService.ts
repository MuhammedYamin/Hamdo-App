import * as FS from '@dr.pogodin/react-native-fs';
import { unzip } from 'react-native-zip-archive';
import { open } from '@op-engineering/op-sqlite';

const DB_NAME = 'quran.db';
const ARCHIVE_NAME = 'quran.db.zip';

const PACKAGE_NAME = 'com.hamdoapp';

const TARGET_DB_DIR = `/data/data/${PACKAGE_NAME}/databases/default`;
const TARGET_DB_PATH = `${TARGET_DB_DIR}/${DB_NAME}`;

export const quranDbService = {
  async initializeDatabase() {
    try {
      const isValid = await this.isDatabaseValid();

      if (isValid) {
        return this.connectToDatabase();
      }

      await this.extractFreshDatabase();

      const validated = await this.isDatabaseValid();

      if (!validated) {
        throw new Error(
          'Database extraction completed but validation failed.'
        );
      }

      return this.connectToDatabase();
    } catch (error) {
      console.error('[QURAN_DB_INIT_ERROR]', error);
      throw error;
    }
  },

  async extractFreshDatabase() {
    const dirExists = await FS.exists(TARGET_DB_DIR);

    if (!dirExists) {
      await FS.mkdir(TARGET_DB_DIR);
    }

    const dbExists = await FS.exists(TARGET_DB_PATH);

    if (dbExists) {
      await FS.unlink(TARGET_DB_PATH);
    }

    const tempArchivePath =
      `${FS.CachesDirectoryPath}/${ARCHIVE_NAME}`;

    await FS.copyFileAssets(
      ARCHIVE_NAME,
      tempArchivePath
    );

    await unzip(
      tempArchivePath,
      TARGET_DB_DIR
    );

    if (await FS.exists(tempArchivePath)) {
      await FS.unlink(tempArchivePath);
    }
  },

  async isDatabaseValid(): Promise<boolean> {
    try {
      const exists = await FS.exists(TARGET_DB_PATH);

      if (!exists) {
        return false;
      }

      const db = this.connectToDatabase();

      const tables = await db.execute(`
        SELECT name
        FROM sqlite_master
        WHERE type='table'
        AND name='surahs';
      `);

      if (!tables.rows?.length) {
        return false;
      }

      const result = await db.execute(`
        SELECT COUNT(*) AS count
        FROM surahs;
      `);

      const count =
        Number(
          (result.rows as any)?.[0]?.count ??
          (result.rows as any)?.item?.(0)?.count ??
          0
        );

      return count === 114;
    } catch {
      return false;
    }
  },

  connectToDatabase() {
    return open({
      name: DB_NAME,
      location: 'default',
    });
  },
};