// Quran Database Service
// This module provides functions to manage the Quran database, including connecting to it, initializing it, and ensuring its integrity.

import { Platform } from 'react-native';
import * as FS from '@dr.pogodin/react-native-fs';
import { unzip } from 'react-native-zip-archive';
import { open, DB } from '@op-engineering/op-sqlite';
import { MMKV } from 'react-native-mmkv';
import {
  DB_NAME,
  ARCHIVE_NAME,
  INSTALLED_DB_HASH_KEY,
  TARGET_DB_PATH
} from '../constants/quranDb.constants';

const storage = new MMKV();


export const quranDbService = {
  privateDbInstance: null as DB | null,
  initPromise: null as Promise<DB> | null,

  async initializeDatabase(): Promise<DB> {
    if (this.privateDbInstance) return this.privateDbInstance;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        const tempArchivePath = `${FS.CachesDirectoryPath}/${ARCHIVE_NAME}`;

        // 1. Stage the asset into cache
        if (Platform.OS === 'android') {
          await FS.copyFileAssets(ARCHIVE_NAME, tempArchivePath);
        } else {
          await FS.copyFile(`${FS.MainBundlePath}/${ARCHIVE_NAME}`, tempArchivePath);
        }

        // 2. Open an initial connection to let op-sqlite safely resolve/create its true path
        const dbInstance = this.connectToDatabase();

        //  GET THE REAL PATH NATIVELY FROM OP-SQLITE
        // op-sqlite databases live at: /data/user/0/com.hamdoapp/files/op-sqlite/quran.db or similar depending on configuration
        const dbMetadata = dbInstance.getDbPath ? dbInstance.getDbPath() : null;
        const trueNativePath = dbMetadata || TARGET_DB_PATH;

        // 3. Compute hash of the bundled asset
        const bundledAssetHash = await FS.hash(tempArchivePath, 'sha256');
        const lastInstalledHash = storage.getString(INSTALLED_DB_HASH_KEY);
        const targetDbExists = await FS.exists(trueNativePath);

        if (targetDbExists && lastInstalledHash === bundledAssetHash) {
          await this.safeUnlink(tempArchivePath);

          const isHealthy = await this.verifyDatabaseStructure();
          if (isHealthy) {
            return this.privateDbInstance!;
          }
          console.warn('[QURAN_DB] Hash matched, but structure failed. Re-extracting...');
        }

        // 4. Extract DB directly into the discovered true path
        await this.extractFreshDatabase(tempArchivePath, trueNativePath);

        // 5. Verify structure
        const isPostExtractHealthy = await this.verifyDatabaseStructure();
        if (!isPostExtractHealthy) {
          throw new Error('Database structural verification failed post-extraction.');
        }

        // 6. Save hash
        storage.set(INSTALLED_DB_HASH_KEY, bundledAssetHash);

        return this.privateDbInstance!;
      } catch (error) {
        this.initPromise = null;
        console.error('[QURAN_DB_INIT_ERROR]', error);
        throw error;
      }
    })();

    return this.initPromise;
  },

  async extractFreshDatabase(tempArchivePath: string, exactTargetDbPath: string): Promise<void> {
    const tempExtractDir = `${FS.CachesDirectoryPath}/quran_temp_extracted`;
    try {
      if (await FS.exists(tempExtractDir)) await FS.unlink(tempExtractDir);
      await FS.mkdir(tempExtractDir);

      // Close open active database handles before replacing the file
      if (this.privateDbInstance) {
        try {
          this.privateDbInstance.close();
        } catch (e) { }
        this.privateDbInstance = null;
      }

      // Clean out the old destination file at the exact path
      if (await FS.exists(exactTargetDbPath)) {
        await FS.unlink(exactTargetDbPath);
      }

      // Extract into temporary cache folder
      await unzip(tempArchivePath, tempExtractDir);

      // Scan and locate the unzipped database file
      const files = await FS.readDir(tempExtractDir);
      const dbFile = files.find(f => f.name.toLowerCase() === 'quran.db');

      if (!dbFile) {
        throw new Error('Unzipped bundle archive does not contain a valid quran.db file.');
      }

      // Ensure target directory exists right before moving
      const targetDir = exactTargetDbPath.substring(0, exactTargetDbPath.lastIndexOf('/'));
      if (!(await FS.exists(targetDir))) {
        await FS.mkdir(targetDir);
      }

      // Move the file directly to the exact native path op-sqlite pointed to
      await FS.moveFile(dbFile.path, exactTargetDbPath);

    } catch (err) {
      console.error('[QURAN_DB_EXTRACTION_FAILED]', err);
      throw err;
    } finally {
      if (await FS.exists(tempExtractDir)) {
        await FS.unlink(tempExtractDir).catch(() => { });
      }
      await this.safeUnlink(tempArchivePath);
    }
  },

  async verifyDatabaseStructure(): Promise<boolean> {
    try {
      const db = this.connectToDatabase(true);

      // Look for your newly optimized 'quran' table name
      const tables = await db.execute(`
        SELECT name FROM sqlite_master WHERE type='table' AND name='quran';
      `);

      if (!tables.rows || tables.rows.length === 0) {
        console.error('[QURAN_DB] "quran" table does not exist in master catalog.');
        return false;
      }

      // Check the total count of absolute verses to confirm integrity
      const result = await db.execute(`
        SELECT COUNT(*) AS total_count FROM quran;
      `);

      if (!result.rows || result.rows.length === 0) {
        return false;
      }

      // Safely access row properties via op-sqlite item catalog map helper
      const rawRow = result.rows[0];
      const count = Number(rawRow?.total_count ?? rawRow?.count ?? 0);

      // Complete Quran has exactly 6236 ayahs
      return count === 6236;
    } catch (error) {
      console.error('[QURAN_DB_VERIFY_ERROR]', error);
      return false;
    }
  },

  connectToDatabase(forceNewConnection = false): DB {
    if (this.privateDbInstance && !forceNewConnection) {
      return this.privateDbInstance;
    }

    if (this.privateDbInstance && forceNewConnection) {
      try {
        this.privateDbInstance.close();
      } catch (e) {
        console.log('[QURAN_DB] Quietly closing old link:', e);
      }
      this.privateDbInstance = null;
    }

    this.privateDbInstance = open({
      name: DB_NAME,
      location: 'default',
    });

    return this.privateDbInstance;
  },

  async safeUnlink(path: string): Promise<void> {
    if (await FS.exists(path)) {
      try {
        await FS.unlink(path);
      } catch (e) {
        console.warn('[QURAN_DB_UNLINK_WARN]', e);
      }
    }
  },
};
