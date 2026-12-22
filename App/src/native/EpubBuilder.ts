import { AlertDialog, newId } from "react-native-short-style";
import { Book } from "../db";
import { DetailInfo } from "./ParserItems";
import RNFS from 'react-native-fs-turbo';
import IDOMParser from "advanced-html-parser";
import Player from "./Player";
import { FilesPath, ZipFileItem, OPFContent } from "../Types";
import { unzip, subscribe, BEST_COMPRESSION } from 'react-native-zip-archive';
import FileHandler from "./FileHandler";
import EventTrigger from "./EventTrigger";
import buildState from "react-smart-state";
import { useTimer } from "../hooks";


class ZipBase {
  name: string = "";
  url: string = newId();
  fileName?: string; // used only in dbContext
  epub: boolean = true;
  playOrder: number = 0;
  id?: string;
  text?: string;
}
class ZipFile extends ZipBase {
  content: string;
  type: "Image" | "CSS" | "HTML" | "None"
}
export class ZipBook extends ZipBase {
  chapters: ZipFile[] = [];
  epub: boolean = true;
  imagePath?: string;
  decription: string = "";
  type: string;
  identifier: string = "";
}

type IProgress = {
  progress: number;
  text: string;
  id?: string;
}



function extractBase64(rawDataUrl: string): string {
  if (rawDataUrl.isBase64Url()) {
    const match = rawDataUrl.match(/^data:image\/[^;]+;base64,(.*)$/);
    return match ? match[1] : rawDataUrl;
  }
  return rawDataUrl;
}

export class EpubBuilder extends EventTrigger<IProgress, "ReadProgress" | "WriteProgress"> {
  useReadEpub() {
    const state = buildState({
      item: undefined as IProgress | undefined
    }).ignore("item").build();
    const timer = useTimer(500);

    useEffect(() => {
      let off = this.use((key, item: IProgress) => {
        timer.clear();
        state.item = item;
        if (item.progress >= 100)
          timer(() => state.item = undefined);
      }, "ReadProgress");

      return off;
    }, []);

    return state.item;
  }


  useCreateEpub(novelUri: string) {
    const state = buildState({
      item: undefined as IProgress | undefined
    }).ignore("item").build();
    const timer = useTimer(500);

    useEffect(() => {
      let off = this.use((key, item: IProgress) => {
        if (item.id == novelUri) {
          state.item = item;
          if (item.progress >= 100)
            timer(() => state.item = undefined);

        }
      }, "WriteProgress");

      return off;
    }, []);

    return state.item;
  }

  async readEpub(uri: string, epubType: "" | "Unknown" | "Novel" | "Manga") {
    const event = subscribe(({ progress, filePath }) => {
      this.trigger("ReadProgress", {
        progress: progress * 100,
        text: "Parsing the epub File",
        id: uri
      });
    });

    const tempPath = RNFS.CachesDirectoryPath.join(FilesPath.Temp, newId());
    const fileHandler = new FileHandler(tempPath);
    const book = new ZipBook();
    try {
      await context.db.disableHooks();
      await context.db.disableWatchers();
      context.files.disable();

      const zip = {
        files: {} as {
          [key: string]: ZipFileItem
        },
        file: (filePath: string, content: string, base64: boolean = false) => {
          const type = filePath.isImage() ? "base64" : undefined;
          zip.files[filePath] = {
            path: filePath,
            content,
            base64,
            load: async () => await fileHandler.read(filePath, type),
            write: async () => {
              let content = await zip.files[filePath].load();
              if (filePath.isImage() && book.imagePath) {
                await context.imageCache.write(book.imagePath.path(filePath.safeSplit("/", -1)), content)
              }
            }
          } as ZipFileItem;
        }
      }

      let cleanNames = (n: string) => {
        n = n.split("\\").reverse()[0];
        if (/\..*$/.test(n))
          n = n
            .split(".")
            .skip(-1)
            .join(".");
        return n;
      };

      const search = (name: string) => {
        let item = Object.keys(zip.files).find(x => x.toLowerCase().endsWith(name.trimStr("..", "../").toLowerCase()));
        if (item) {
          return zip.files[item];
        }

        console.warn(name, "could not be found");
        return undefined;
      }

      await fileHandler.checkDir();
      console.info("unziping ")
      await unzip(uri, tempPath);
      console.info("finished unziping ")
      for (let file of await fileHandler.allFilesInfos(true)) {
        zip.file(file.path, "");
      }

      let opfFile = search(".opf");
      let tocFile = search(".ncx")
      if (!opfFile) {
        return undefined;

      }
      const opfHtml = (await opfFile.load()).html();
      const navMap = [] as { src: string; text: string }[];
      if (tocFile) {
        let tocHtml = (await tocFile.load()).html();
        tocHtml.find("navpoint").forEach(x => {
          let item = { src: x.find("content").attr("src"), text: x.find("text").text };
          navMap.push(item);

        })
      }

      let oPFContent = { manifest: {}, spine: {} } as OPFContent;
      oPFContent.title = opfHtml.find("metadata").byTag("dc:title").text;
      oPFContent.creator = opfHtml.find("metadata").byTag("dc:creator").text;
      oPFContent.description = book.decription = opfHtml.find("metadata").byTag("dc:description").text;
      oPFContent.identifier = book.identifier = opfHtml.find("metadata").byTag("dc:identifier").text;
      oPFContent.novelType = opfHtml.find("metadata").byTag("dc:noveltype").text;
      oPFContent.manifest.item = opfHtml.find("manifest item").filter(x => x.attr("href")?.has(".html") || x.attr("href")?.has(".xhtml")).map(x => ({
        id: x.attr("id"),
        href: x.attr("href"),
        mediaType: x.attr("media-type")
      }));
      oPFContent.spine.itemref = opfHtml.find("spine itemref").map(x => ({
        idref: x.attr("idref")
      }));
      oPFContent.coverImage = oPFContent.manifest.item.find(x => opfHtml.find('meta[name="cover"]').attr("content").has(x.id))?.href;
      let cover = "";
      if (oPFContent.coverImage) {
        let coverFile = search(oPFContent.coverImage);
        if (coverFile && coverFile.path.isImage())
          cover = (await coverFile.load()).toBase64Url();
      }
      if (!cover || !cover.has()) { // Find any image and set it as cover.
        let coverFile = Object.keys(zip.files).map(x => zip.files[x]).find(x => x.path.isImage());
        if (coverFile)
          cover = (await coverFile.load()).toBase64Url();
      }
      const length = Object.keys(zip.files).length * 2;
      let index = 0;
      book.type = oPFContent.novelType && oPFContent.novelType.has() ? oPFContent.novelType : epubType ?? "Unknown";
      book.name = oPFContent.title && oPFContent.title.has() ? oPFContent.title : cleanNames(uri);
      book.fileName = "".fileName(book.name, "epub");
      if (await context.files.exists(book.fileName))
        throw "The current Epub Already exists, please remove the existing one to upload the current one";
      book.imagePath = folderValidName(book.name);

      console.info("reading itemref")
      await methods.parallelRun(
        oPFContent.spine.itemref,
        async (ch) => {
          let href = oPFContent.manifest.item.find(x => x.id == ch.idref);
          if (href) {
            if (href.href.toLowerCase().endsWith("xhtml") || href.href.toLowerCase().endsWith("html")) {
              let file = search(href.href);
              if (file) {
                let zipFile = new ZipFile();
                zipFile.type = "HTML";
                zipFile.content = (await file.load()).html().find("body").html
                let nav = navMap.find(x => x.src?.toLowerCase().indexOf(href.href.trimStr("..", "../", "/").toLowerCase().trim()) !== -1);
                if (!nav || (nav.text?.empty() ?? true)) {
                  zipFile.name = href.href.trimStr("..", "../").split("/").lastOrDefault()?.toString().split(".").reverse().filter((_, i) => i > 0).reverse().join(".")
                } else zipFile.name = nav.text;
                book.chapters.push(zipFile);
              } else console.warn(href, "Could not be found, will skip it");
            }
          }
          index++;
        },
        {
          concurrency: 6,
          onProgress: (progress) => {
            this.trigger("ReadProgress", {
              progress: length.procent(index),
              text: "Reading Chapter",
              id: uri
            });
          },
        }
      );

      console.info("finished reading itemref")
      console.info("reading files")
      await methods.parallelRun(
        Object.values(zip.files),
        async (file) => {
          await file.write();
          index++;
        },
        {
          concurrency: 6,
          onProgress: (progress) => {
            this.trigger("ReadProgress", {
              progress: length.procent(index),
              text: "Writing Images",
              id: uri
            });
          },
        }
      );

      console.info("finished reading files")

      await context.files.write(book.fileName, JSON.stringify(book));
      if (cover && cover.isBase64Url()) {
        let path = "db".join("epub", newId() + ".jpg");
        cover = (await context.imageCache.write(path, cover)) ?? path;
        console.info("new cover path", cover)

      }
      let dbBook = Book.n()
        .Name(book.name)
        .Url(book.url)
        .Favorit(false)
        .InlineStyle("")
        .ImageBase64(cover ?? "")
        .ParserName("epub");
      await context.db.Books.save(dbBook);

    } catch (e) {
      if (book.imagePath) {
        await context.imageCache.deleteDir(book.imagePath);
      }

      if (book.fileName)
        await context.files.delete(book.fileName);
      if (book.url) {
        await context.db.Books.query.where.column(x => x.url).equalTo(book.url).delete();
      }
      console.error(e);
    } finally {
      await fileHandler.deleteDir();
      event?.remove();
      context.db.enableWatchers();
      context.db.enableHooks();
      context.files.enable();
      this.trigger("ReadProgress", {
        progress: 100,
        text: "Wring Images",
        id: uri
      });
    }
  }

  async createEpub(novel: DetailInfo, book: Book, targetDir: string) {
    const safeTitle = novel.name.replace(/[:<>"/\\|?*]/g, "_");
    const finalEpubPath = targetDir.path(`${safeTitle}.epub`);
    const fileExist = await RNFS.exists(finalEpubPath);
    // 1. Check file existence BEFORE doing heavy work
    if (fileExist) {
      const overwrite = await context.alertDialog.confirm({
        message: "A file with the same name already exists, should I overwrite it?",
        title: "Attention"
      });
      if (!overwrite) return;
    }

    const folder = RNFS.CachesDirectoryPath.path(newId());
    const fileHandler = new FileHandler(folder);
    const novelChapters = novel.chapters.filter((x) => book.parserName !== "epub" || x.name !== "cover_page");

    // Helper to write directly to the temp directory
    const writeToTemp = async (relPath: string, content: string, isBase64 = false) => {
      await fileHandler.write(
        relPath,
        content,
        isBase64 ? "base64" : undefined
      );
    };

    try {
      const player = new Player(novel, book, true);
      let cover = book.imageBase64 || undefined;
      const escapedTitle = novel.name;
      const escapedDesc = novel.decription;

      // 2. Write Cover & Cover Page directly to disk
      if (cover) {
        if (cover.isLocalPath(true)) {
          cover = await context.imageCache.read(cover);
        }
        await writeToTemp("OEBPS/images/cover.jpg", extractBase64(cover), true);

        const coverPage = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
  <head><title>${escapedTitle} Cover</title></head>
  <body style="margin: 0; padding: 0;">
    <div style="text-align: center;">
      <img src="../images/cover.jpg" alt="Cover" style="max-width: 100%; height: auto;"/>
    </div>
    <div>
      <h2>Description</h2>
      ${escapedDesc}
    </div>
  </body>
</html>`.trim();

        await writeToTemp("OEBPS/chapters/cover.xhtml", coverPage);
      }

      // 3. Write Static Files (CSS, Container, TOC)
      const cssContent = `
body { font-family: serif; margin: 1em; line-height: 1.5; color: #333; }
h1 { font-size: 2em; color: #4A90E2; }
p { font-size: 1em; }
body img { max-width: 98%; }
.Manga img { margin: auto; margin-bottom: 5px; display: block; }
br { display: none; }
strong { font-weight: bold !important; }
.italic, i { display: inline !important; font-style: italic !important; }`.trim();

      await writeToTemp("OEBPS/style.css", cssContent);

      await writeToTemp(
        "META-INF/container.xml",
        `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`.trim()
      );

      const tocItems = [
        ...(cover ? [{ title: "Cover", filename: "chapters/cover.xhtml" }] : []),
        ...novelChapters.map((x, index) => ({
          title: x.name,
          filename: `chapters/${index}.xhtml`
        }))
      ];

      const tocContent = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE ncx PUBLIC "-//NISO//DTD ncx 2005-1//EN" "http://www.daisy.org/z3986/2005/ncx-2005-1.dtd">
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="book-id"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${escapedTitle}</text></docTitle>
  <navMap>
    ${tocItems
          .map(
            (ch, i) => `
    <navPoint id="navPoint-${i + 1}" playOrder="${i + 1}">
      <navLabel><text>${ch.title}</text></navLabel>
      <content src="${ch.filename}"/>
    </navPoint>`
          )
          .join("")}
  </navMap>
</ncx>`.trim();

      await writeToTemp("OEBPS/toc.ncx", tocContent);

      // 4. Process Chapters & Stream Images directly to disk
      let imageIndex = 0;
      const generatedImages: string[] = [];

      const processChapterImages = async (content: string, chapterIndex: number) => {
        if (!content || content.empty()) return "";

        const doc = IDOMParser.parse(`<div>${content}</div>`, {
          errorHandler: {
            error: () => { },
            warning: () => { },
            fatalError: console.error
          }
        }).documentElement;

        for (const item of [...doc.querySelectorAll("img")]) {
          try {
            const src = item.getAttribute("src");
            if (src && src.isLocalPath()) {
              const img: string = (
                await player.getImage({ chapterIndex, id: "", src })
              ).firstOrDefault("cn");

              if (img) {
                const filename = `image_${imageIndex++}.jpg`;
                // Write image immediately so JS garbage-collects the base64 string
                await writeToTemp(`OEBPS/images/${filename}`, extractBase64(img), true);
                generatedImages.push(`images/${filename}`);
                item.setAttribute("src", `../images/${filename}`);
              }
            }
          } catch (e) {
            console.log("Image error:", e);
          }
        }
        return doc.innerHTML;
      };

      // Allocate 0% -> 85% progress for chapter/image disk writes
      const totalChapters = novelChapters.length;
      for (let i = 0; i < totalChapters; i++) {
        const chapter = novelChapters[i];
        const cleanedHtml = await processChapterImages(chapter.content, i);

        const chapterXhtml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <title>${escapedTitle}</title>
    <link href="../style.css" rel="stylesheet" type="text/css"/>
  </head>
  <body class="${novel.type}">
    ${cleanedHtml}
  </body>
</html>`.trim();

        await writeToTemp(`OEBPS/chapters/${i}.xhtml`, chapterXhtml);

        this.trigger("WriteProgress", {
          progress: Math.round((i / totalChapters) * 85),
          text: `Writing Chapter (${chapter.name})`,
          id: novel.url
        });

        if (i % 5 === 0) await methods.sleep(10);
      }

      // 5. Write content.opf now that all generatedImages are known
      const opfContent = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="BookId">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${escapedTitle}</dc:title>
    <dc:language>en</dc:language>
    <dc:identifier id="BookId">${novel.url}</dc:identifier>
    <dc:description>${escapedDesc}</dc:description>
    <meta name="noveltype" content="${novel.type}"/>
    ${cover ? `<meta name="cover" content="cover-image"/>` : ""}
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="style" href="style.css" media-type="text/css"/>
    ${cover ? `<item id="cover-image" href="images/cover.jpg" media-type="image/jpeg"/>` : ""}
    ${cover ? `<item id="cover-page" href="chapters/cover.xhtml" media-type="application/xhtml+xml"/>` : ""}
    ${novelChapters.map((_, index) => `<item id="chapter${index}" href="chapters/${index}.xhtml" media-type="application/xhtml+xml"/>`).join("\n    ")}
    ${generatedImages.map((imgPath, index) => `<item id="img${index}" href="${imgPath}" media-type="image/jpeg"/>`).join("\n    ")}
  </manifest>
  <spine toc="ncx">
    ${cover ? `<itemref idref="cover-page"/>` : ""}
    ${novelChapters.map((_, index) => `<itemref idref="chapter${index}"/>`).join("\n    ")}
  </spine>
</package>`.trim();

      await writeToTemp("OEBPS/content.opf", opfContent);

      // 6. Zip the folder natively and clean up
      this.trigger("WriteProgress", {
        progress: 90,
        text: `Packaging EPUB`,
        id: novel.url
      });

      if (fileExist)
        await RNFS.unlink(finalEpubPath);
      await methods.EpubModule.zipEpubFolder(folder, finalEpubPath);
      await fileHandler.deleteDir();

      this.trigger("WriteProgress", {
        progress: 100,
        text: `Done`,
        id: novel.url
      });

      context.alertDialog.alert({
        message: `File created at ${finalEpubPath}`,
        title: "Epub Download"
      });
      console.log("EPUB saved at:", finalEpubPath);

    } catch (e) {
      await fileHandler.deleteDir();
      console.error("Failed to create EPUB:", e);
    }
  }
}
