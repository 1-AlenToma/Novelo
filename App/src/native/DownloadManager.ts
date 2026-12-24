import { PrimitiveObject } from "react-smart-state";
import { newId, sleep } from "../Methods";
import { IProgress, NovelFile } from "../Types";
import { Book } from "../db";
import ParserWrapper from "../parsers/ParserWrapper";
import EventTrigger from "./EventTrigger";
import HttpHandler from "./HttpHandler";
import { DetailInfo } from "./ParserItems";

export default class DownloadManager extends EventTrigger<IProgress, "Prep" | "Progress", "download" | "prepDownload"> {

  items: Map<string, number> = new Map();
  prepItems: Map<string, { url: string, parserName: string, protected?: boolean, startFromIndex: number }> = new Map();
  change(url: string, name: string) {
    let progress = this.items.get(url);
    context.bgService.updateProgressBar(name, progress);
    if (this.prepItems.has(url)) {
      this.prepItems.delete(url);
      // if (context.appState.inBackground)
      this.trigger("Prep", {
        id: url,
        text: name
      })
    }

    if (context.appState.inBackground)
      return;

    this.trigger("Progress", {
      id: url,
      progress: progress,
      text: name
    })

  }

  stop(url: string) {
    this.items.delete(url);
    this.prepItems.delete(url);
    return this;
  }

  usePrepLoading() {
    const [urls, setUrls] = useState<string[]>([]);
    useEffect(() => {
      return this.use((op, arg: IProgress) => {
        const keys = [...this.prepItems.keys()].filter(x => !this.items.has(x));
        setUrls(() => keys);
      }, "Prep")
    }, [])

    return urls;
  }

  useDownload(parentUrl: string) {
    const state = PrimitiveObject(-1);
    context.useEffect(() => {
      if (!this.items.has(parentUrl) && !this.prepItems.has(parentUrl) && state.value != -1)
        state.value = -1;
    }, "appState.inBackground")
    useEffect(() => {
      const getData = (op, arg: IProgress) => {
        try {
          if (!arg.id || !arg.id.has(parentUrl)) {
            // console.warn("url not found", url, parentUrl)
            return;
          }
          let item = this.items.get(arg.id);
          if (item === undefined) {
            let items = [...this.prepItems.values()];
            items.forEach(x => {
              if (!parentUrl || x.url.has(parentUrl))
                item = this.items.get(x.url) ?? 0.1;
            });
          }

          //  console.log("UUR", url, op, item, "orgProgress", progress)
          if (item == undefined)
            state.value = 0;
          else
            state.value = item;
        } catch (e) {
          console.error(e);
        }

      }
      let off = this.use(getData, "Progress");

      if (state.value == -1)
        getData("", { id: parentUrl });
      return off;
    }, []);

    return state;
  }

  private async downloadImages(html: string, parser: ParserWrapper) {
    // 1. Filter out null/empty values and deduplicate URLs
    const images = [
      ...new Set(
        html.htmlImagesSources()
      ),
    ];

    const htmlImages: NovelFile[] = [];
    const maxRetries = 3;

    for (let i = 0; i < images.length; i++) {
      const img = images[i];

      try {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          const src = await parser.http.imageUrlToBase64(img.decodeURIComponentSafe());

          if (src && src.base64) {
            const isBase64 = img.isBase64String();
            let fileName = !isBase64 ? img.decodeURIComponentSafe() : newId();
            if (fileName?.has(" header"))
              fileName = fileName.substring(0, fileName.indexOf(" header")).trim();
            htmlImages.push({
              type: "Image",
              src: isBase64 ? undefined : img,
              content: src.base64,
              fileName: `${fileName.cleanFileName()}.jpg`,
            });

            // Sleep only if there are more images left to download
            if (i < images.length - 1) {
              await sleep(400, 1100);
            }
            break;
          } else if (src && src.isNetwork?.() && attempt < maxRetries) {
            // Exponential backoff: 10s, 20s, etc. instead of an infinite loop
            console.warn("downloadImages network Error")
            await sleep(10000 * attempt);
          } else {
            // Non-network error (e.g., 404 Not Found) or max retries reached
            //   console.warn("downloadImages network Error 404 Not Found")
            break;
          }
        }
      } catch (e) {
        console.error(`Failed to download image: ${img}`, e);
      }
    }

    return htmlImages;
  }


  async prepDownload(url: string, parserName: string, _protected: boolean, startFromIndex: number = 0) {
    this.prepItems.set(url, { url, parserName, protected: _protected, startFromIndex });
    if (_protected)
      this.download(url, parserName, startFromIndex);
    this.trigger("Prep", {
      id: url,
      parserName
    });
  }

  async download(
    url: string,
    parserName: string,
    startFromIndex?: number
  ) {
    try {
      if (this.items.has(url)) return;
      this.items.set(url, 0.1);

      let parser = context.parser.clone(parserName);
      parser.http = new HttpHandler(true); // to ignore alert
      let novel = await parser.detail(url, undefined, "RenewMemo");
      let book = await context.db.Books.query
        .where.column(x => x.url)
        .equalTo(url)
        .and.column(x => x.parserName)
        .equalTo(parserName)
        .findOrSave(
          Book.n()
            .Url(novel.url)
            .Name(novel.name)
            .ParserName(parserName)
            .ImageBase64(
              await context.imageCache.downloadImage(novel.image, parserName)
            )
        );
      let key = "".fileName(novel.name, parserName);
      let file = await context.files.read(key);
      let savedItem = (file && file.has("{") ? JSON.parse(file) : { ...novel, chapters: [], startFromIndex }) as DetailInfo;
      savedItem.files = savedItem.files ?? []; // as temp for now
      savedItem.startFromIndex = startFromIndex ?? savedItem.startFromIndex ?? 0;
      let index = savedItem.chapters.length;
      let tries = 0;
      if (!file)
        await context.files.write(key, await JSON.stringify(savedItem).encodeAsync());
      this.change(url, novel.name);
      for (let i = 0; i < novel.chapters.length; i++) {

        try {

          let ch = novel.chapters[i];
          let savedChapter = savedItem.chapters.find(x => x.url == ch.url);
          index++;
          if (savedItem.startFromIndex > i) {
            if (!savedChapter) {
              console.info("Skip downloading chapter at index ", i);
              ch.content = "Not Downloaded";
              ch.empty = true;
              savedItem.chapters.push(ch);
            }
            continue;
          }
          if (savedChapter) {
            if (savedChapter.empty) {
              ch = savedChapter;
              ch.empty = false;
              ch.content = undefined;
            } else continue;
          }
          let chapterIndex = i.toString();
          let cn = ch.content;
          if (cn === undefined) {
            cn = (await parser.chapter(ch.url)) as string
            while (parser.getError() && parser.getError()?.isNetwork()) {
              await sleep(10000);
              cn = (await parser.chapter(ch.url)) as string;
            }
          }

          if (!cn || !cn.has()) {
            tries++;
            if (tries >= 5) break;
            continue;
          }
          tries = 0; // reset it as it is not a network issue
          ch.content = cn;
          let images: NovelFile[] = [];
          if (cn && !cn.empty() && savedItem?.type?.isManga()) {
            savedItem.imagePath = folderValidName(savedItem.name);
            const images = (await this.downloadImages(cn, parser)) ?? [];

            const processedImages = images.map(img => {
              const src = img.fileName;
              const target = img.src ?? img.fileName;

              if (ch?.content && target) {
                // Removed 'i' flag to prevent accidental case-insensitive matches on paths
                const pattern = new RegExp(target.escapeRegExp(), "gm");
                console.info("replacing ", target, "with", src)
                ch.content = ch.content.replace(pattern, src);
                console.info("valid src path", target);
              }

              const updatedFileName = savedItem.imagePath
                ? savedItem.imagePath.path(chapterIndex, src).trimEnd("/")
                : img.fileName;

              return { ...img, fileName: updatedFileName };
            });

            savedItem.files.push(...processedImages);
          }

          if (savedChapter == undefined)
            savedItem.chapters.push(ch);
          if (index % 10 === 0 || savedItem.chapters.length == 1 || !this.items.has(savedItem.url)) {
            if (savedItem.files.length > 0) {
              for (let image of savedItem.files) {
                await context.imageCache.write(image.fileName, image.content);
              }
            }
            savedItem.files = [];
            await context.files.write(key, await JSON.stringify(savedItem).encodeAsync());
          }
          if (!this.items.has(savedItem.url))
            break; // stop btn pressed
          this.items.set(url, novel.chapters.length.downloadPercent(savedItem.chapters.length));
          this.change(url, novel.name);
          // so that it gets not to heavy on the website
          await sleep(2000);
        } catch (e) {
          console.error(e);
          break;
        }
      }
    } catch (e) {
      console.error(e);
    }

    this.stop(url);

    this.change(url, "");
  }
}
