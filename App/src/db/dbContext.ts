import { Database, DatabaseDrive, encrypt, decrypt, oEncypt, oDecrypt } from "react-native-ts-sqlite-orm";
import {
  openDatabaseAsync,
  SQLiteDatabase
} from "expo-sqlite";
import RNFS from "react-native-fs-turbo";
import {
  Book,
  Chapter,
  Session,
  TableNames,
  AppSettings
} from "./";
import { AppLocalSettings, DownloadOptions, DbcontextSettings, FilesPath, DBName } from "../Types";
import {
  removeProps,
  joinKeys,
  sleep
} from "../Methods";
import { DetailInfo, ZipBook } from "../native";
import { newId } from "react-native-short-style";
import FileHandler from "../native/FileHandler";
import { GoogleDrive } from "../native";
let db: SQLiteDatabase;
export default class DbContext extends Database<TableNames> {
  databaseName: DBName = "Novelo.sqlite";
  dbCacher = new FileHandler(FilesPath.dbCacher, "File");
  serviceIsOnline?: boolean;
  downloadinProgress?: boolean;
  readonly Books = this.DbSet<Book>(Book);
  readonly Chapters = this.DbSet<Chapter>(Chapter);
  readonly AppSettings = this.DbSet<AppSettings>(AppSettings);

  async uploadDbToServer(slintMode?: boolean, onProgress?: (procent: number) => void) {
    const fileName = "Novelo_Backup.zip";
    const tempZipFolder = RNFS.CachesDirectoryPath;
    let zipPath = `${tempZipFolder}/${fileName}`;

    try {
      // Uses your existing downloadDatabase method to create Novelo_Backup.zip
      zipPath = await context.db.downloadDatabase(tempZipFolder, {
        all: true,
        appSettings: true,
        epubs: true,
        items: [],
      }, fileName, slintMode);
      console.info("fullPath", zipPath)
      const uploaded = await context.googleDrive.addBackupZip(zipPath, onProgress);
      if (uploaded) {
        context.appSettings.lastDataBaseCheck = new Date();
        await context.appSettings.saveChanges();
      }
    } finally {
      if (RNFS.exists(zipPath)) {
        RNFS.unlink(zipPath);
      }
    }

  }

  async downloadDbFromServer() {
    try {
      const downloadedZipPath = await context.googleDrive.getBackupZip();
      if (downloadedZipPath) {
        try {
          // Feeds directly into your existing uploadData method!
          return await context.db.uploadData(downloadedZipPath);
        } finally {
          if (RNFS.exists(downloadedZipPath)) {
            RNFS.unlink(downloadedZipPath);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  }

  constructor() {
    const getDb = async function openAndMigrateNoveloDb() {
      const sqliteDir = `${RNFS.DocumentDirectoryPath}/SQLite`;
      const oldPath = `${sqliteDir}/Novelo`;
      const newPath = `${sqliteDir}/Novelo.sqlite`;

      // If old "Novelo" exists and "Novelo.sqlite" does not, rename all 3 WAL files
      if (RNFS.exists(oldPath) && !RNFS.exists(newPath)) {
        RNFS.moveFile(oldPath, newPath);

        if (RNFS.exists(`${oldPath}-wal`)) {
          RNFS.moveFile(`${oldPath}-wal`, `${newPath}-wal`);
        }
        if (RNFS.exists(`${oldPath}-shm`)) {
          RNFS.moveFile(`${oldPath}-shm`, `${newPath}-shm`);
        }
      }

      return await openDatabaseAsync("Novelo.sqlite");
    }
    super(
      async () => {
        db = db ?? await getDb();
        let driver: DatabaseDrive = {
          close: async () => {
            console.warn("closing db");
            db.closeSync()
            db = undefined;
          },
          executeSql: async (sql, args, operation) => {
            console.info("Sql Operation", operation);
            while (this.downloadinProgress)
              await methods.sleep(100);
            switch (operation) {
              case "Bulk":
                await db.execAsync(sql);
                break;
              case "READ":
                return await db.getAllAsync(sql, args);
              case "WRITE":
                let item = await db.runAsync(sql, args);
                return item?.lastInsertRowId;

            }
            return undefined;
          },
        }
        return driver;
      },
      async db => {
        db.startRefresher(3600000);
      },
      {
        disableLog: false,
        journal_mode: "WAL",
        cache_size: -8000,
        synchronous: "NORMAL",
        temp_store: "MEMORY"
      }
    );

    this.addTables(Session)
  }

  downloadDatabase = async (
    folder: string,
    options: DownloadOptions,
    fileName?: string,
    slintMode?: boolean
  ) => {
    try {
      context.zip.beginNew();
      let item = {
        appSettings: undefined as AppSettings | undefined,
        books: [] as Book[],
        epubs: [] as any[]
      };

      if (options.appSettings) {
        item.appSettings = context.appSettings;
      }

      if (options.all) {
        item.books = await this.Books.query.load("chapterSettings").where.column(x => x.favorit).equalTo(true).toList();
      } else if (options.items.length > 0) {
        item.books = await this.Books.query.load("chapterSettings")
          .where
          .column(x => x.favorit).equalTo(true)
          .and
          .column(x => x.url).in(options.items.map(x => x.url))
          .and
          .column(x => x.parserName)
          .in(options.items.map(x => x.parserName))
          .toList();
      }
      let bookImages = item.books.map(x => {
        if (x.imageBase64 && !x.imageBase64.isBase64Url() && x.imageBase64.isLocalPath())
          return context.imageCache.dir.path(x.imageBase64)
        return undefined
      }).filter(x => x != undefined)
      context.zip.files(...bookImages)
      if (options.epubs) {
        let files = await context.files.allFiles();
        let images = await context.imageCache.allFiles();
        let cleanedImages = images.filter(x => !x.has("db/"));
        context.zip.appendFiles(...files, ...cleanedImages);

        for (let file of files) {
          let novel: ZipBook = JSON.parse(
            await context.files.read(file) ?? "{}"
          );
          novel.fileName = file;

          let book = await this.Books.query.load("chapterSettings")
            .where
            .column(x => x.url).equalTo(novel.url)
            .firstOrDefault();

          if (book) {
            item.epubs.push(novel);
            if (book.parserName == "epub" && book.imageBase64 && !book.imageBase64.isBase64Url() && book.imageBase64.has("db/")) {
              if (!cleanedImages.some(x => x.endsWith(book.imageBase64))) {
                let img = images.find(x => x.endsWith(book.imageBase64));
                if (img)
                  context.zip.appendFiles(img);
              }
            }
            item.books.push(book);
          }
        }
      }
      item = removeProps(
        item,
        "id",
        "parent_Id",
        "tableName"
      );
      context.zip.data({ content: await JSON.stringify(item), path: "Novelo_Backup.json" });
      if (fileName)
        context.zip.name = fileName;
      await context.zip.zipFiles(folder, context.appSettings.filesDataLocation ?? context.files.DocumentDirectoryPath, slintMode);
      return context.zip._fullPath;
    } catch (e) {
      console.error("DownloadDatabase", e);
      return e.message;
    }
  };

  uploadData = async (uri: string) => {

    let total = 0;
    let index = 0;
    const calc = async (finished?: boolean, filePath?: string) => {
      index++;
      let p = total.procent(index)
      if (finished) p = 100;
      context.zip.trigger("CopyProgress", { progress: p, filePath: filePath ?? "Copy content", color: "green" });
      if (index % 30 === 0) await sleep(10);
    };
    try {
      context.zip.beginNew();
      await context.zip.unzip(uri, context.appSettings.filesDataLocation ?? context.files.DocumentDirectoryPath, "Novelo_Backup")
      let Novelo_BackupFile = context.zip._data.find(x => x.path.has("Novelo_Backup"))?.content;
      if (!Novelo_BackupFile) {
        console.error("Could not find Novel_Backup file")
        return;
      }
      context.zip.loading = true;
      Novelo_BackupFile = await Novelo_BackupFile.decodeAsync();
      await this.disableWatchers();
      await this.disableHooks();
      await this.beginTransaction();
      context.files.disable();
      let item = JSON.parse(Novelo_BackupFile) as {
        appSettings: AppSettings | undefined,
        books: Book[],
        epubs: any[]
      };
      if (item) {
        total =
          item.books.length +
          item.epubs.length +
          1;
        await calc();
        await sleep(30);
        if (item.appSettings) {
          joinKeys(
            context.appSettings,
            item.appSettings,
            "id",
            "lastDataBaseCheck"
          );
          await context.appSettings.saveChanges();
        }

        for (let book of item.books ?? []) {
          let b = await this.Books.query.load("chapterSettings")
            .where.column(x => x.url).equalTo(book.url)
            .and
            .column(x => x.parserName)
            .equalTo(book.parserName)
            .firstOrDefault();
          if (b) {
            joinKeys(b, book, "chapterSettings", "id", "saveChanges");
            b.chapterSettings = [
              ...b.chapterSettings,
              ...book.chapterSettings.filter(
                x =>
                  !b.chapterSettings.find(
                    c => c.url === x.url
                  )
              )
            ];

            book = b;
          }

          book.tableName = "Books";
          await this.save(book);
          total += book.chapterSettings.length;
          const chapterBulk = await this.bulkSave<Chapter>("Chapters")
          for (let ch of book.chapterSettings) {
            ch.tableName = "Chapters";
            ch.parent_Id = book.id;
            await calc(false, book.name);
            chapterBulk.insertOrUpdate(ch, "id", "parent_Id", "url");
            //await this.save(ch, undefined, "Chapters", true);
          }
          await chapterBulk.execute();
          await calc(false, book.name);
        }
      }

      await this.commitTransaction();
    } catch (e) {
      await this.rollbackTransaction();
      console.error(e);
      return e.message;
    } finally {
      await this.enableHooks();
      await this.enableWatchers();
      context.files.enable();
      context.zip.loading = false;
      calc(true);
    }
  };

  async deleteBook(id: number) {
    console.info("Deleting book with id", id);
    let book = await this.Books.byId(id);
    await this.Books.query
      .where
      .column(x => x.id)
      .equalTo(id)
      .delete();

    if (book && book.imageBase64 && !book.imageBase64.isBase64String() && book.imageBase64.isLocalPath(false)) {
      await context.imageCache.delete(book.imageBase64)
    }

    if (context.player && context.player.book?.id == id) {
      await context.player.stop();
      context.player = undefined;
    }
  }
}
