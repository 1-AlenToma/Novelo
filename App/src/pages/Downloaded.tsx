import {
  useLoader,
  Image,
  ItemList,
  FoldableItem
} from "../components";
import {
  Text,
  View,
  TouchableOpacity,
  Icon,
  ProgressBar,
  useTimer,
  Modal,
  ButtonGroup
} from "react-native-short-style/mems";
import Header from "./Header";
import * as React from "react";
import {
  useView
} from "../hooks";
import { Book } from "../db";
import {
  DetailInfo
} from "../native";
import FileHandler from "../native/FileHandler"
import { IReadDirItem } from "../Types";
import { useKeepAwake } from "expo-keep-awake";

const EpubHandler = ({
  parentState
}: any) => {
  const { locMem } = useFunc();
  const [render, state, loader] = useView({
    component: false,
    stateTimeOut: 2,
    ignore: ["progress"],
    state: {
      skipImages: false,
      loadedEpubPath: undefined as IReadDirItem,
      loadedEpubType: "Unknown"
    }
  });

  const readProgress = context.epubBuilder.useProgress("readEpub");
  const loadEpub = async (item: IReadDirItem) => {
    loader.show();
    try {
      await context.epubBuilder.runToFinishTask(item.path, { type: "readEpub", data: [item.path, state.loadedEpubType as any] });
    } catch (e) {
      context.alertDialog.alert(e?.toString() ?? "");
      console.error(e);
    } finally {
      loader.hide();
    }

  };
  const types = ["Unknown", "Novel", "Manga"];
  const progress = readProgress?.progress;
  return render(
    <>
      <View
        ifTrue={progress !== undefined}
        css="absolute clearboth zi:500 clb">
        <View css="clearboth he:80 zi:500 juc:center ali:center absolute le:0 to:40% clb">
          {loader.elem}
          <ProgressBar css="_abc he-100% bac-red wi-80%"
            ifTrue={progress !== undefined}
            value={(progress ?? 0) / 100}>
            <Text css="fos-12 bold co-#FFFFFF">{readProgress?.text}</Text>
          </ProgressBar>
        </View>
      </View>
      <Modal
        addCloser={true}
        css="wi-90% he-200"
        isVisible={state.loadedEpubPath != undefined}
        disableBlurClick={true}
        header={<Text css="co-red fow-bold">Please choose how should the epub be treated as</Text>}
        onHide={locMem(() => { state.loadedEpubPath = undefined })}>
        <ButtonGroup selectedIndex={[types.findIndex(x => x == state.loadedEpubType)]} buttons={types} onPress={(x) => {
          state.loadedEpubType = types[x[0]];
          loadEpub({ ...state.loadedEpubPath })
          state.loadedEpubPath = undefined;
        }} />
      </Modal>

      <Header
        buttons={locMem([
          {
            text: locMem(() => (
              <Icon
                size={35}
                name="file-directory"
                type="Octicons"
              />
            )),
            press: locMem(async () => {
              let uri = await context.browser.pickFile(["epub"], "Select Epub file");
              if (uri)
                state.loadedEpubPath = uri;
              //  loadEpub(uri)
            })
          }
        ])}
        value={parentState.text}
        inputEnabled={true}
        onInputChange={locMem(txt => {
          parentState.text = txt ?? "";
        })}
      />
    </>
  );
};

const PrepItem = React.memo(({ item }: { item: string }) => {
  const timer = useTimer(1000);
  const [progress, setProgress] = useState(0.1);
  const duration = 30;
  if (progress < 1)
    timer(() => {
      setProgress((prev) => {
        const next = prev + 1 / duration;
        return next >= 1 ? 1 : next;
      });
    })
  return (
    <View
      css="clearwidth bor:5 pa-0 he:60 ali-center juc-center invert">
      <ProgressBar css="_abc he-100% bac-red" value={progress}>
        <Text css="fos-12 bold co-#FFFFFF">Loading Please wait...</Text>
      </ProgressBar>
    </View>
  )
});

const ItemRender = React.memo(({
  name,
  parserName,
  url,
  __fileName
}: {
  name: string;
  parserName: string;
  url: string;
  __fileName?: string;
}) => {
  if (!name || !parserName || !url) return null;
  const { locMem, locMemo } = useFunc();
  let item: Book = { name, parserName, url } as any;
  context.useHook("parser.all", "appState.inBackground");
  const [books, dataIsLoading] = context.db.Books.useQuery(
    context.db.Books.query.load("chapterSettings").where.column(x => x.url).equalTo(item.url),
    (items, op) => {
      return (
        items.find(x => x.url == item.url) != undefined
      )
    }
  );
  const { fileItems, elem } = context.files.useFile<DetailInfo>("json", x => {
    return x == __fileName || x.has(
      "".fileName(
        item.name,
        item.parserName
      )
    );
  });
  const loader = useLoader(true);
  const downloadProgress = context.downloadManager().useDownload(item.url);

  const itemState = buildState(() =>
  ({
    info: undefined as string | undefined,
  })).build();

  useEffect(() => {
    getInfo(books.find(x => x.url === item.url) ?? item);
  }, [books, fileItems]);

  let getInfo = locMem(async (b: any) => {
    loader.show();
    let novel = fileItems.find(
      x => x.url == b.url
    );
    if (novel) {
      itemState.info = `(${b.selectedChapterIndex + 1}/${novel.chapters.filter(x => x.content && x.content.has()).length})`;
    }
    loader.hide();
  }, books, fileItems)

  item = locMemo(() => books.find(x => x.url === item.url) ?? item, books);
  const epubWriteProgress = context.epubBuilder.useProgress("createEpub", item.url)

  const downloadEpub = locMem(async () => {
    let file = fileItems.find(
      x => x.url === item.url
    );
    if (file) {
      const path = await context.browser.pickFolder("Choose where to save the file", ["epub"]);
      if (path) {
        loader.show();
        try {
          await context.epubBuilder.addTask(item.url + file.url, { type: "createEpub", data: [file, item, path.path] });
          //await context.epubBuilder.createEpub(file, item, path.path);
        } finally {
          loader.hide();
        }
      }


    }
  }, books, fileItems)


  const novelInfo = locMemo(() => fileItems?.find(x => x.url === item.url || __fileName === x.__fileName), fileItems, item);
  const chapterLength = (novelInfo?.chapters.length ?? 0);
  return (
    <FoldableItem
      single={true}
      enabled={chapterLength > 0 && downloadProgress.value <= 0}
      css="wi:98% overflow"
      buttons={locMemo(() => [
        {
          icon: (
            <Icon
              name="file-download"
              type="MaterialIcons"
              css="invertco"
            />
          ),
          text: "Download",
          ifTrue: () => downloadProgress.value <= 0,
          onPress: () => {
            downloadEpub();
            return true;
          }
        },
        {
          ifTrue: () =>
            item.parserName !== "epub" && item.isOnline?.() && !context.downloadManager().items.has(item.url ?? "") && downloadProgress.value <= 0,
          icon: (
            <Icon
              name="update"
              type="MaterialIcons"
              css="invertco"
            />
          ),
          text: "Update",
          onPress: () => {
            (async () => {
              loader.show();
              await context.downloadManager().addTask(item.url, {
                type: "download",
                executeAndForget: true,
                data: [item.url, item.parserName, novelInfo.startFromIndex ?? 0]
              });
              loader.hide();
            })();
            return true;
          }
        },
        {
          text: downloadProgress.value > 0 ? "Stop" : "Delete",
          icon: (
            <Icon
              name={downloadProgress.value > 0 ? "controller-stop" : "delete"}
              type={downloadProgress.value > 0 ? "Entypo" : "MaterialIcons"}
              css="invertco"
            />
          ),
          onPress: async () => {
            // stop it if its downloading
            if (downloadProgress.value > 0) {
              loader.show();
              context.downloadManager().stop(item.url)
              await methods.sleep(3000);
              loader.hide();
              return;
            }
            context.alertDialog
              .confirm(
                {
                  message: `You will be deleting ${item.name}.\n\nAre you sure?`,
                  title: "Please Confirm"
                }
              )
              .then(async answer => {
                loader.show();
                if (answer) {
                  try {

                    if (item && (novelInfo || __fileName)) {
                      if (item.parserName == "epub" || !item.favorit) {
                        await context.db.deleteBook(item.id);
                      }

                      if (novelInfo)
                        await novelInfo.deleteFile();
                      else if (__fileName) // broken file 
                        await context.files.delete(__fileName);

                      if (context.player && context.player.novel.url === item.url) {
                        await context.player.stop();
                        context.player = undefined;
                      }

                      if (context.appSettings.currentNovel && context.appSettings.currentNovel.url == item.url) {
                        context.appSettings.currentNovel = {} as any;
                        await context.appSettings.saveChanges();
                      }
                    }
                  } catch (e) {
                    console.error(e);
                  }
                }
                loader.hide();
              });
          }
        },
        {
          icon: (
            <Icon
              css="invertco"
              name="book-reader"
              type="FontAwesome5"
            />
          ),
          text: "Read",
          ifTrue: () => chapterLength > 0,
          onPress: () => {
            return context.navigate.read(context.parser.find(item.parserName)?.type == "Anime" ? "WatchAnime" : "ReadChapter", {
              name: item.name,
              url: item.url,
              parserName: item.parserName,
              epub: true
            });
          }
        },
        {
          onPress: () => {
            context
              .nav.navigate("NovelItemDetail", {
                url: item.url,
                parserName: item.parserName
              });
            return true;
          },

          icon: (
            <Icon
              css="invertco"
              name="info-circle"
              type="FontAwesome5"
            />
          ),
          text: "Info",
          ifTrue: () => item.parserName != "epub" && item.isOnline?.()
        }
      ], downloadEpub, item, downloadProgress.value, fileItems)}>
      <View
        css="clearwidth bor:5 pal:5 he:60 row di:flex juc:flex-start invert">
        {loader.elem ?? elem}

        <ProgressBar css="_abc he-100%" ifTrue={epubWriteProgress?.progress != undefined} value={(epubWriteProgress?.progress ?? 0) / 100}>
          <Text ifTrue={epubWriteProgress?.progress <= 1} css="fos-12 bold co-red">Loading Please wait...</Text>
          <Text ifTrue={epubWriteProgress?.progress > 1} css="fos-12 bold co-#FFFFFF">{epubWriteProgress?.text}</Text>
        </ProgressBar>
        <Image
          url={item.imageBase64}
          css="resizeMode:cover mat:2.5 clearwidth wi:50 he:90% bor:2"
        />
        <Text
          numberOfLines={1}
          css="header pa:5 maw:80% overflow">
          {item.name}
        </Text>
        <Text css="desc co:red fow-bold fos-12 absolute bo:5 right:10 zi:6">
          {itemState.info || "loading"}
        </Text>
        <Text css="clearwidth desc fow-bold fos-12 co:red bottom bo:5 le:60">
          Source:{item.parserName != "epub" ? ` ${item.parserName}` : " Epub"}
          {novelInfo?.type ? ` | ${novelInfo?.type}` : ""}
          {!item.isOnline?.() ? " Missing parser" : ""}
        </Text>
        <View
          ifTrue={downloadProgress.value > 0 ? true : false}
          css="clearboth wi-102% absolute row juc:flex-end ali:center">

          <ProgressBar css="_abc he-100%" value={downloadProgress.value / 100}>
            <Text ifTrue={downloadProgress.value == 0.1} css="fos-12 bold co-red">Loading Please wait...</Text>
            <Text ifTrue={downloadProgress.value != 0.1} css="fos-12 bold co-#FFFFFF">{downloadProgress.value.readAble()}%</Text>
          </ProgressBar>

          <TouchableOpacity
            css="button zi:6 miw:30 clb mar-10"
            onPress={locMem(async () => {
              loader.show();
              context.downloadManager().stop(item.url);
              await methods.sleep(3000);
              loader.hide();
            }, loader.loading, item)
            }>
            <Icon
              name="controller-stop"
              type="Entypo"
              css="zi:7"
            />
          </TouchableOpacity>
        </View>
      </View>
    </FoldableItem >
  );
});

export default ({ ...props }: any) => {
  useKeepAwake();
  const state = buildState(() =>
  ({
    text: "",
    selectedItem: undefined,
    skipImages: false
  })).build();
  const { locMem } = useFunc();

  const { fileItems, elem } = context.files.useFile<DetailInfo>("json", undefined, "NewDelete");
  const prepLoading = context.downloadManager().usePrepLoading();
  const [books, dataIsLoading, reload] = context
    .db.useQuery(
      "Books",
      () => context.db.Books.query.where.column(x => x.url).in(fileItems.has() ? fileItems.map(x => x.url) : ["asdlkj"]).toList(),
      undefined,
      (_items) => {
        if (books.length <= 0) return true;
        return false;
      }
    );
  const loader = useLoader(dataIsLoading);

  useEffect(() => {
    reload();
  }, [fileItems]);

  const renderItems = React.useMemo(() => {
    const hasSearch = Boolean(state.text?.has());
    const fileByUrl = new Map(fileItems?.map((f) => [f.url, f]) ?? []);
    let data: any[] = books?.filter(x => {
      if (!hasSearch)
        return true;
      const file = fileByUrl.get(x.url);
      return (
        !state.text.has() ||
        x.name.has(state.text) || x.parserName.has(state.text) ||
        (context.parser.find(x.parserName)?.type ?? "").has(state.text) ||
        file?.type?.has(state.text)
      )
    }).map(x => {
      const file = fileByUrl.get(x.url);
      if (file)
        (x as any).__fileName = file.__fileName;
      return x;
    });
    data.push(...prepLoading.filter(x => !data.find(f => f.url == x)));
    return data;
  }, [books, prepLoading, state.text, fileItems]) as any[]
  //console.warn(renderItems.niceJson("chapters" as any, "image", "novelUpdateRecommendations", "genre", "tags", "commentScript", "clone", "files"))
  return (
    <View css="flex mih:100 invert ali-center">
      <EpubHandler parentState={state} />
      <View css="itemListContainer">
        <Text
          css="desc fos-12 co-red fow-bold tea-left wi-100% pal-10">
          Downloaded and Added Epubs
        </Text>
        <ItemList
          style={{ paddingBottom: 20 }}
          items={renderItems}
          container={locMem(({ item }: { item: (Book & { __fileName?: string }) | string }) => {
            if (!item || (typeof item == "object" && !item.url))
              return null;
            if (typeof item == "object" && prepLoading.includes(item.url))
              item = item.url;
            if (typeof item == "object") {
              return (<ItemRender name={item.name} parserName={item.parserName} url={item.url} __fileName={item.__fileName} />)
            } else return (<PrepItem item={item} />)
          }, prepLoading)}
          itemCss="clearwidth ali:center juc:center mab:5 overflow bor:5"
          vMode={true}
        />
        <View
          ifTrue={() => loader.elem ?? elem ? true : false}
          css="wi-105% he:80 zi:500 juc:center ali:center absolute le:0 to:40%">
          {loader.elem ?? elem}
        </View>
      </View>
    </View>
  );
};
