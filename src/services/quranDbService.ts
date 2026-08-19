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
    const startTime = Date.now();
    console.log('--------------------------------------------------');
    console.log('[QURAN_DB] 🚀 initializeDatabase() triggered');

    if (this.privateDbInstance) {
      console.log('[QURAN_DB] ⚡ Returned existing active DB instance in memory (0ms)');
      return this.privateDbInstance;
    }

    if (this.initPromise) {
      console.log('[QURAN_DB] ⏳ Initialization already in progress, awaiting promise...');
      return this.initPromise;
    }

    this.initPromise = (async () => {
      try {
        // Step 1: Resolve native DB path
        console.log('[QURAN_DB] 🔍 Step 1: Resolving OS native database path...');
        const exactTargetDbPath = await this.resolveNativeDbPath();
        console.log(`[QURAN_DB] 📍 Resolved Path: "${exactTargetDbPath}"`);

        // Step 2: Check disk & storage state
        const targetDbExists = await FS.exists(exactTargetDbPath);
        let dbFileSize = 0;
        if (targetDbExists) {
          const stat = await FS.stat(exactTargetDbPath);
          dbFileSize = stat.size;
        }

        const isInstalled = storage.contains(INSTALLED_DB_HASH_KEY);
        const storedHash = storage.getString(INSTALLED_DB_HASH_KEY);

        console.log('[QURAN_DB] 📊 Step 2: Checking storage state:');
        console.log(`   - File Exists on Disk: ${targetDbExists} (${dbFileSize} bytes)`);
        console.log(`   - MMKV Installed Key Present: ${isInstalled}`);
        console.log(`   - Stored Hash Value: "${storedHash ?? 'NONE'}"`);

        // ⚡ FAST PATH: File exists on disk AND has been registered in MMKV
        if (targetDbExists && isInstalled && dbFileSize > 0) {
          console.log(`[QURAN_DB] ⚡ FAST PATH TRIGGERED: Database is ready on disk. Opening connection directly...`);
          const db = this.connectToDatabase();
          console.log(`[QURAN_DB] ✅ FAST PATH SUCCESS! Total time: ${Date.now() - startTime}ms`);
          console.log('--------------------------------------------------');
          return db;
        }

        // 🐢 SLOW PATH: First launch, fresh install, or missing/corrupted file
        console.log('[QURAN_DB] 🐢 SLOW PATH TRIGGERED: Database missing or unregistered. Starting extraction...');
        const tempArchivePath = `${FS.CachesDirectoryPath}/${ARCHIVE_NAME}`;

        // Step 3: Copy asset to cache
        console.log(`[QURAN_DB] 📦 Step 3: Copying bundled "${ARCHIVE_NAME}" to temporary cache...`);
        const copyStartTime = Date.now();
        if (Platform.OS === 'android') {
          await FS.copyFileAssets(ARCHIVE_NAME, tempArchivePath);
        } else {
          await FS.copyFile(`${FS.MainBundlePath}/${ARCHIVE_NAME}`, tempArchivePath);
        }
        console.log(`[QURAN_DB] ⏱️ Asset staged to cache in ${Date.now() - copyStartTime}ms`);

        // Step 4: Compute Hash
        console.log('[QURAN_DB] 🔐 Step 4: Computing SHA-256 hash of bundled asset...');
        const hashStartTime = Date.now();
        const bundledAssetHash = await FS.hash(tempArchivePath, 'sha256');
        console.log(`[QURAN_DB] 🔑 Asset Hash: "${bundledAssetHash}" (computed in ${Date.now() - hashStartTime}ms)`);

        // Step 5: Extract DB
        console.log('[QURAN_DB] 📂 Step 5: Extracting database archive...');
        await this.extractFreshDatabase(tempArchivePath, exactTargetDbPath);

        // Step 6: Verify Structure
        console.log('[QURAN_DB] 🧪 Step 6: Verifying structural integrity...');
        const isHealthy = await this.verifyDatabaseStructure();
        if (!isHealthy) {
          throw new Error('Quran DB structural verification failed after extraction.');
        }

        // Step 7: Persist State
        console.log('[QURAN_DB] 💾 Step 7: Persisting hash key to MMKV storage...');
        storage.set(INSTALLED_DB_HASH_KEY, bundledAssetHash);
        console.log(`[QURAN_DB] 🔑 Saved key "${INSTALLED_DB_HASH_KEY}" = "${bundledAssetHash}"`);

        console.log(`[QURAN_DB] 🎉 SLOW PATH COMPLETE! Total time: ${Date.now() - startTime}ms`);
        console.log('--------------------------------------------------');
        return this.privateDbInstance!;

      } catch (error) {
        this.initPromise = null;
        console.error('[QURAN_DB_INIT_ERROR] ❌ Initialization failed:', error);
        console.log('--------------------------------------------------');
        throw error;
      }
    })();

    return this.initPromise;
  },

  async resolveNativeDbPath(): Promise<string> {
    if (this.privateDbInstance) {
      return this.privateDbInstance.getDbPath ? this.privateDbInstance.getDbPath() : TARGET_DB_PATH;
    }

    // Open temporary instance to let op-sqlite resolve the platform-specific path
    const tempDb = open({ name: DB_NAME, location: 'default' });
    const resolvedPath = tempDb.getDbPath ? tempDb.getDbPath() : TARGET_DB_PATH;
    tempDb.close();

    return resolvedPath;
  },

  async extractFreshDatabase(tempArchivePath: string, exactTargetDbPath: string): Promise<void> {
    const extractStartTime = Date.now();
    const tempExtractDir = `${FS.CachesDirectoryPath}/quran_temp_extracted`;

    try {
      console.log(`[QURAN_DB_EXTRACT] 🧹 Cleaning target path and sidecars...`);
      this.closeDatabase();
      await this.safeUnlink(exactTargetDbPath);
      await this.safeUnlink(`${exactTargetDbPath}-wal`);
      await this.safeUnlink(`${exactTargetDbPath}-shm`);

      if (await FS.exists(tempExtractDir)) await FS.unlink(tempExtractDir);
      await FS.mkdir(tempExtractDir);

      console.log(`[QURAN_DB_EXTRACT] 🗜️ Unzipping archive...`);
      await unzip(tempArchivePath, tempExtractDir);

      const files = await FS.readDir(tempExtractDir);
      const dbFile = files.find(f => f.name.toLowerCase() === DB_NAME);

      if (!dbFile) {
        throw new Error(`Unzipped bundle archive does not contain a valid ${DB_NAME} file.`);
      }

      console.log(`[QURAN_DB_EXTRACT] 📄 Extracted file found: "${dbFile.name}" (${dbFile.size} bytes)`);

      const targetDir = exactTargetDbPath.substring(0, exactTargetDbPath.lastIndexOf('/'));
      if (!(await FS.exists(targetDir))) {
        await FS.mkdir(targetDir, { intermediates: true } as any);
      }

      console.log(`[QURAN_DB_EXTRACT] 🚚 Moving database file to final destination...`);
      await FS.moveFile(dbFile.path, exactTargetDbPath);
      console.log(`[QURAN_DB_EXTRACT] ✅ Extraction completed in ${Date.now() - extractStartTime}ms`);

    } catch (err) {
      console.error('[QURAN_DB_EXTRACTION_FAILED] ❌ Extraction error:', err);
      throw err;
    } finally {
      console.log(`[QURAN_DB_EXTRACT] 🧹 Cleaning up temporary cache zip and folders...`);
      if (await FS.exists(tempExtractDir)) {
        await FS.unlink(tempExtractDir).catch(() => {});
      }
      await this.safeUnlink(tempArchivePath);
    }
  },

  async verifyDatabaseStructure(): Promise<boolean> {
    try {
      console.log(`[QURAN_DB_VERIFY] 🔎 Running health check on database...`);
      const db = this.connectToDatabase();

      const tablesResult = await db.execute(`
        SELECT name FROM sqlite_master WHERE type='table' AND name='quran';
      `);

      if (!tablesResult.rows || tablesResult.rows.length === 0) {
        const allTables = await db.execute(`SELECT name FROM sqlite_master WHERE type='table';`);
        const tableNames = allTables.rows ? Array.from(allTables.rows).map((r: any) => r.name) : [];
        console.error('[QURAN_DB_VERIFY] ❌ "quran" table missing. Found tables:', tableNames);
        return false;
      }

      const result = await db.execute(`
        SELECT COUNT(*) AS total_count FROM quran;
      `);

      if (!result.rows || result.rows.length === 0) {
        console.error('[QURAN_DB_VERIFY] ❌ Ayah count query returned empty rows.');
        return false;
      }

      const rawRow = result.rows[0] as any;
      const count = Number(rawRow?.total_count ?? rawRow?.count ?? 0);
      console.log(`[QURAN_DB_VERIFY] 🔢 Ayah row count in table 'quran': ${count}`);

      const isValid = count === 6236;
      if (isValid) {
        console.log(`[QURAN_DB_VERIFY] ✅ Structure check PASSED! (6,236 Ayahs verified)`);
      } else {
        console.error(`[QURAN_DB_VERIFY] ❌ Row count mismatch! Expected 6,236 but got ${count}`);
      }

      return isValid;
    } catch (error) {
      console.error('[QURAN_DB_VERIFY_ERROR] ❌ Error during structure verification:', error);
      return false;
    }
  },

  connectToDatabase(): DB {
    if (this.privateDbInstance) {
      return this.privateDbInstance;
    }

    console.log(`[QURAN_DB_CONNECT] 🔌 Opening SQLite database connection ("${DB_NAME}")...`);
    this.privateDbInstance = open({
      name: DB_NAME,
      location: 'default',
    });

    return this.privateDbInstance;
  },

  closeDatabase(): void {
    if (this.privateDbInstance) {
      try {
        console.log(`[QURAN_DB_CLOSE] 🔒 Closing SQLite database handle...`);
        this.privateDbInstance.close();
      } catch (e) {
        console.warn('[QURAN_DB_CLOSE_WARN] Warning closing DB:', e);
      }
      this.privateDbInstance = null;
    }
  },

  async safeUnlink(path: string): Promise<void> {
    if (await FS.exists(path)) {
      try {
        await FS.unlink(path);
      } catch (e) {
        console.warn('[QURAN_DB_UNLINK_WARN] Unlink warning:', e);
      }
    }
  },
};
