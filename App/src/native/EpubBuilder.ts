import { AlertDialog, newId } from "react-native-short-style";
import { Book } from "../db";
import { DetailInfo } from "./ParserItems";
import RNFS from 'react-native-fs-turbo';
import IDOMParser from "advanced-html-parser";
import { Element } from "advanced-html-parser/types";
import Player from "./Player";
import { FilesPath, ZipFileItem, OPFContent, SyncTask, IProgress } from "../Types";
import { unzip, subscribe, BEST_COMPRESSION } from 'react-native-zip-archive';
import FileHandler from "./FileHandler";
import EventTrigger from "./EventTrigger";
import buildState from "react-smart-state";
import { useTimer } from "../hooks";
import { keyBuilder } from "../assets/EpubAssets";

/**
 * Escapes special XML characters for safely writing text nodes and attribute values.
 * Prevents double-escaping already valid XML entities (e.g., &amp;, &#123;, &#x1A;).
 */
export function escapeXml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Unescapes XML entities (named, decimal, and hex) back into plain characters when reading.
 */
export function unescapeXml(str: string): string {
  if (!str) return "";
  const entities: Record<string, string> = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&apos;": "'",
  };

  return str.replace(
    /&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);/g,
    (match, entity) => {
      if (entity.startsWith("#x")) {
        return String.fromCodePoint(parseInt(entity.slice(2), 16));
      }
      if (entity.startsWith("#")) {
        return String.fromCodePoint(parseInt(entity.slice(1), 10));
      }
      return entities[match] ?? match;
    }
  );
}

function cleanChapterForEpub2(container: Element) {
  console.info("1. Remove unwanted/non-XHTML 1.1 elements");
  [...container.querySelectorAll("script, button, iframe, style, input, label, section, footer, novelsnext, nav, form, aside")]
    .forEach(el => el.remove());

  console.info("2. Remove empty lists (fixes 'ul incomplete; missing required element li')");
  [...container.querySelectorAll("ul, ol")].forEach(list => {
    if (!list.querySelector("li")) list.remove();
  });

  console.info("3. Unwrap external or broken <a> tags (fixes RSC-007 and RSC-026)");
  [...container.querySelectorAll("a")].forEach(a => {
    const href = a.getAttribute("href") || "";
    // Keep only internal fragment anchors (#note1), replace everything else with its text
    if (!href.startsWith("#")) {
      a.setAttribute("href", "#");
    }
  });

  console.info("4. Strip invalid XHTML 1.1 attributes (data-*, aria-*, role, etc.)");
  const allowedAttrs = new Set(["id", "class", "style", "title", "src", "alt", "href"]);
  container.querySelectorAll("*").forEach(el => {
    const attrs = el.attributes;
    if (!attrs) return;

    // Collect names via index loop (safe in advanced-html-parser & Hermes)
    const namesToRemove: string[] = [];
    for (let i = 0; i < attrs.length; i++) {
      const attr = attrs[i];
      if (attr && !allowedAttrs.has(attr.name.toLowerCase())) {
        namesToRemove.push(attr.name);
      }
    }

    namesToRemove.forEach(name => el.removeAttribute(name));
  });

  /* console.info("5. Fix block tags nested inside <p> (fixes 'div/hr/p not allowed inside p')");
   [...container.querySelectorAll("p div, p hr, p p, p blockquote")].forEach(nested => {
     const parentP = nested.closest("p");
     if (parentP && parentP.parentNode) {
       parentP.parentNode.insertBefore(nested, parentP.nextSibling);
     }
   });*/

  return container;
}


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



function extractBase64(rawDataUrl: string): string {
  if (rawDataUrl.isBase64Url()) {
    const match = rawDataUrl.match(/^data:image\/[^;]+;base64,(.*)$/);
    return match ? match[1] : rawDataUrl;
  }
  return rawDataUrl;
}

type EpubSyncTask =
  | SyncTask<"ReadProgress", EpubBuilder, "readEpub">
  | SyncTask<"WriteProgress", EpubBuilder, "createEpub">;

export class EpubBuilder extends EventTrigger<IProgress, "ReadProgress" | "WriteProgress" | "DisableWhenInBackground", "readEpub" | "createEpub"> {
  constructor() {
    super({
      type: "ReadProgress",
      toast: "EPUB sync queued. Please wait a moment.",
      data: "readEpub"
    }, {
      type: "WriteProgress",
      toast: "Download will begin shortly. Please wait a moment.",
      data: "createEpub"
    })
  }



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
      }, "ReadProgress", "DisableWhenInBackground");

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
      }, "WriteProgress", "DisableWhenInBackground");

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
      oPFContent.description = book.decription = unescapeXml(opfHtml.find("metadata").byTag("dc:description").text);
      oPFContent.identifier = book.identifier = opfHtml.find("metadata").byTag("dc:identifier").text;
      oPFContent.novelType = opfHtml.find("metadata").byTag("dc:type").text;
      if (oPFContent.novelType !== "Novel" && oPFContent.novelType !== "Manga")
        oPFContent.novelType = "";
      const manafetsItems = opfHtml.find("manifest item")
        .map(x => ({
          id: x.attr("id"),
          href: x.attr("href"),
          mediaType: x.attr("media-type")
        }));
      oPFContent.manifest.item = manafetsItems.filter(x => x.href?.has(".html") || x.href?.has(".xhtml"))
      oPFContent.spine.itemref = opfHtml.find("spine itemref").map(x => ({
        idref: x.attr("idref")
      }));
      oPFContent.coverImage = manafetsItems.find(x => opfHtml.find('meta[name="cover"]').attr("content").has(x.id))?.href;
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
              text: "Writing Data",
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
      context.alertDialog.alert(e?.toString() ?? "");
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
      await fileHandler.writeFileChunk(
        relPath,
        content,
        isBase64 ? "base64" : undefined
      );
    };

    try {
      const player = new Player(novel, book, true);
      let cover = book.imageBase64 || undefined;
      const escapedTitle = escapeXml(novel.name);
      const escapedDesc = escapeXml(novel.decription);

      // 2. Write Cover & Cover Page directly to disk
      if (cover) {
        if (cover.isLocalPath(true)) {
          cover = await context.imageCache.read(cover);
        }
        await writeToTemp("OEBPS/images/cover.jpg", extractBase64(cover), true);

        const coverPage = keyBuilder("coverXhtml")
          .key("title", escapedTitle)
          .key("description", escapedDesc)
          .get();

        await writeToTemp("OEBPS/chapters/cover.xhtml", coverPage);
      }

      // 3. Write Static Files (CSS, Container, TOC)
      const cssContent = keyBuilder("styleCss").get();

      await writeToTemp("OEBPS/style.css", cssContent);

      await writeToTemp(
        "META-INF/container.xml",
        keyBuilder("containerXml").get()
      );

      const tocItems = [
        ...(cover ? [{ title: "Cover", filename: "chapters/cover.xhtml" }] : []),
        ...novelChapters.map((x, index) => ({
          title: escapeXml(x.name) + (x.empty === true ? " [Not Downloaded]" : ""),
          filename: `chapters/${index}.xhtml`
        }))
      ];

      const tocContent = keyBuilder("tocNcx")
        .key("identifier", escapeXml(novel.url))
        .key("title", escapedTitle)
        .key("tocItems", tocItems)
        .get();

      await writeToTemp("OEBPS/toc.ncx", tocContent);

      // 4. Process Chapters & Stream Images directly to disk
      let imageIndex = 0;
      const generatedImages: string[] = [];

      const processChapterImages = async (content: string, chapterIndex: number) => {
        if (!content || content.empty()) return "";

        const doc = cleanChapterForEpub2(IDOMParser.parse(`<div>${content}</div>`, {
          errorHandler: {
            error: () => { },
            warning: () => { },
            fatalError: console.error
          }
        }).documentElement);
        for (const item of [...doc.querySelectorAll("img")]) {
          try {
            const src = item.getAttribute("src");
            if (src && src.isLocalPath()) {
              const img: string = (await player.getImage({ chapterIndex, id: "", src })).firstOrDefault("cn");

              if (img) {
                const filename = `image_${imageIndex++}.jpg`;
                const imageInfo = context.imageTempCache.info(extractBase64(img));
                if (imageInfo.dimensions) {
                  item.setAttribute("width", imageInfo.dimensions.width?.toString() ?? "");
                  item.setAttribute("height", imageInfo.dimensions.height?.toString() ?? "");
                }
                // Write image immediately so JS garbage-collects the base64 string
                await writeToTemp(`OEBPS/images/${filename}`, imageInfo.base64, true);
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

        const chapterXhtml = keyBuilder("chapterXhtml")
          .key("title", escapedTitle)
          .key("novelType", novel.type)
          .key("cleanedHtml", cleanedHtml)
          .get();

        await writeToTemp(`OEBPS/chapters/${i}.xhtml`, chapterXhtml);



        if (i % 10 === 0 || i <= 5) {
          this.trigger("WriteProgress", {
            progress: Math.round((i / totalChapters) * 85),
            text: `Writing Chapter (${chapter.name})`,
            id: novel.url
          });
          await methods.sleep(1);
        }
      }
      this.trigger("WriteProgress", {
        progress: Math.round((totalChapters / totalChapters) * 85),
        text: `Done Writing Chapters`,
        id: novel.url
      });
      const parsedDate = novel.lastUpdated ? new Date(novel.lastUpdated) : new Date();
      const isoDate = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString().slice(0, 10)
        : parsedDate.toISOString().slice(0, 10);
      // 5. Write content.opf now that all generatedImages are known
      const opfContent = keyBuilder("contentOpf")
        .key("description", escapedDesc)
        .key("identifier", escapeXml(novel.url))
        .key("metaCover", cover != undefined)
        .key("novelType", novel.type)
        .key("title", escapedTitle)
        .key("generatedImages", generatedImages)
        .key("novelChapters", novelChapters)
        .key("author", escapeXml(novel.author))
        .key("sourceUrl", escapeXml(novel.url))
        .key("date", isoDate)
        .key("genres", novel.genre?.map(x => escapeXml(x)) ?? [])
        .get();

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
      await context.notification.push("Epub Downloaded", `File created at ${finalEpubPath}`, {
        data: finalEpubPath,
        type: "File"
      });
      /*  context.alertDialog.alert({
          message: `File created at ${finalEpubPath}`,
          title: "Epub Download"
        });*/
      console.log("EPUB saved at:", finalEpubPath);

    } catch (e) {
      await fileHandler.deleteDir();
      console.error("Failed to create EPUB:", e);
    }
  }
}
