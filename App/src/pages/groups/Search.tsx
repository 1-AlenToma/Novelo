import {

  useLoader,
  ItemList,
  ActionSheetButton,
} from "../../components";
import {
  View, Text, Icon, TouchableOpacity,
  ProgressBar
} from "react-native-short-style/mems";
import HomeNovelItem from "../../components/HomeNovelItem"
import * as React from "react";
import {
  useNavigation,
  useParserSelector,
  useNumColumns,
  useParser
} from "../../hooks";
import {
  HttpHandler,
  SearchDetail
} from "../../native";
import Header from "../../pages/Header";
import { sleep } from "react-smart-state";

const ActionItem = ({
  keyName,
  selection,
  state
}: any) => {
  const settings = useNumColumns();
  let items = { items: state.parser.settings[keyName] };
  let selected: any = {};
  items.items?.map((x: any) => (selected[x.text] = state.text[
    keyName
  ].find((f: any) => x.text == f.text)
    ? "selected"
    : "")
  );

  return (
    <View
      ifTrue={items.items?.has() ?? false}
      css="mih:50 pa:10 pat:15 invert">
      <ActionSheetButton
        dragHandler="All"
        size="70%"
        title={keyName.displayName()}
        css={"invert"}
        btn={
          <Text
            css={`header co:#bf6416 ${state.text[keyName]?.has()
              ? "selected"
              : ""
              }`}>
            Search by {keyName}
          </Text>
        }>
        {() => (
          <ItemList items={items.items}
            itemCss={(item) => {
              return `he-30 wi-${settings.width - 10} juc-center ali-center pa-5 bac-blue mar-5 mat-10`
            }}
            onPress={x => {
              let item: any = {};
              item[keyName] = x;
              selection(item);
            }}
            vMode={true}
            numColumns={settings.numColumns}
            container={({ item }: any) => {
              return (
                <Text
                  css={`desc bold fos:15 co-white ${selected[item.text]
                    }`}>
                  {item.text}
                </Text>
              )
            }}
          />)}
      </ActionSheetButton>
    </View>
  );
};

export default ({ ...props }: any) => {
  const [{ searchTxt, parserName, genre }] = useNavigation(props);
  const parser = useParser(parserName);

  const loader = useLoader(
    searchTxt?.has() ?? false
  );
  const state = buildState(() =>
  ({
    items: [] as any[],
    text: undefined as SearchDetail | undefined,
    currentPage: 0,
    parser: parser,
    loadedParser: {} as any,
  })).ignore("parser", "items", "loadedParser").build();
  const { locMem } = useFunc();

  const percentState = buildState({
    parser: "",
    value: 0,
    found: 0,
    stop: false
  }).build();
  const globalParser = useParserSelector(() => {
    if (globalParser.hasSelection()) {
      state.text = new SearchDetail(state.text?.text ?? "");
      state.items = [];
      state.currentPage = 0;
      if (!state.text.text.empty())
        fetchData(1);
    }
  });

  const fetchData = async (page?: number) => {
    loader.show();
    await state.batch(async () => {
      try {

        let parser = state.parser;
        percentState.value = 0;
        if (state.text == undefined) {
          parser.settings = await parser.load("RenewMemo") as any;
          state.loadedParser[parser.name] = true;
          state.text = new SearchDetail(searchTxt || "").set("page", 0).set("genre", parser.settings.genre?.filter(x => genre && x.text?.has(genre)) ?? []);
        }

        if (state.text.text?.empty() && !state.text.genre?.has() && !state.text.status?.has() && !state.text.group?.has()) {
          state.items = [];
          return;
        }

        const prs = globalParser.hasSelection() ? context.parser.all.filter(x => globalParser.selectedParser.find(f => f.name == x.name && f.selected)) : [parser];
        let txt = state.text.clone();
        if (page === undefined) txt.page++;
        else txt.page = page;
        let currentItems: any[] = txt.page > 1 ? [...state.items] : [];

        for (let p of prs) {
          try {
            if (percentState.stop && globalParser.hasSelection())
              break;
            percentState.parser = p.name;
            if (!state.loadedParser[p.name]) {
              await p.load("RenewMemo");
              state.loadedParser[p.name] = true;
            }

            let items = await p.search(txt);
            if (txt.page <= 1 && !globalParser.hasSelection()) currentItems = items;
            else {
              currentItems = currentItems.distinct("url", items);
            }
          } catch {
            // ignore
          } finally {
            percentState.value = prs.length.procent(prs.indexOf(p) + 1) / 100;
            percentState.found += currentItems.length;
            await sleep(100)
          }
        }

        if (txt.page == 1 || currentItems.length > 0) {

          state.items = currentItems;
          state.text = txt;
        }
      } finally {
        loader.hide();
        state.currentPage = state.text?.page ?? 0;
        percentState.stop = false;
      }
    });
  };

  useEffect(() => {
    if (!state.text || state.text.text?.has() || state.text.genre?.has())
      fetchData();
  }, []);

  const selection = async ({
    status,
    genre,
    group
  }: any) => {
    if (state.text == undefined)
      return;
    console.log("selection")
    let co = state.parser.settings.searchCombination ?? [];
    if (!co.has("Group") && !group)
      state.text.group.clear();
    if (!co.has("Status") && !status)
      state.text.status.clear();
    if (!co.has("Genre") && !genre)
      state.text.genre.clear();

    if (group && !co.has("Group")) {
      state.text.status.clear();
      state.text.genre.clear();
    }

    if (status && !co.has("Status")) {
      state.text.group.clear();
      state.text.genre.clear();
    }

    if (genre && !co.has("Genre")) {
      state.text.group.clear();
      state.text.status.clear();
    }

    if (status) {
      if (
        !state.text.status.find(
          f => f.text == status.text
        )
      ) {
        state.text.status.push(status);
      } else {
        state.text.status =
          state.text.status.filter(
            f => f.text != status.text
          );
      }
    }
    if (genre) {
      if (
        !state.text.genre.find(
          f => f.text == genre.text
        )
      ) {
        if (!parser.settings.genreMultiSelection)
          state.text.genre.clear();
        state.text.genre.push(genre);
      } else {
        state.text.genre =
          state.text.genre.filter(
            f => f.text != genre.text
          );
      }
    }
    if (group) {
      if (
        !state.text.group.find(
          f => f.text == group.text
        )
      ) {
        state.text.group.push(group);
      } else {
        state.text.group =
          state.text.group.filter(
            f => f.text != group.text
          );
      }
    }

    fetchData(1);

  };



  if (!state.text)
    return loader.elem;
  return (
    <View
      css="flex">
      <Header
        value={state.text.text}
        inputEnabled={true}
        onInputChange={txt => {
          console.log("text changed", txt)
          if ((txt ?? "").empty() && (state.text?.text ?? "").empty())
            return;
          state.batch(() => {
            state.text = SearchDetail.n(txt).set("page", 0);
            state.items = [];
          });
          if (txt?.has())
            fetchData(1);

        }}
      />
      <View css="invert pal-10 par-10" style={{
        height: globalParser.hasSelection() && loader.loading ? 60 : undefined
      }}>
        {globalParser.elem}
        <ProgressBar ifTrue={loader.loading && globalParser.hasSelection()} value={percentState.value} css="wi-100% he-30 position-relative" >
          <Text css="_abc le-5 co-red fow-bold wi-100%">Searching {percentState.parser} Found {percentState.found} Items</Text>
          <TouchableOpacity css="_abc ri-10 bac-transparent" onPress={() => percentState.stop = true}>
            <Icon
              name="controller-stop"
              type="Entypo"
              size={35}
              css="co-red"
            />
          </TouchableOpacity>
        </ProgressBar>
      </View>
      <View
        ifTrue={globalParser.hasSelection() == false}
        css="row juc:space-between ali:center invert">
        <ActionItem
          state={state}
          selection={(item: any) => selection(item)}
          keyName="status"
        />
        <ActionItem
          state={state}
          selection={(item: any) => selection(item)}
          keyName="group"
        />

        <ActionItem
          state={state}
          selection={(item: any) => selection(item)}
          keyName="genre"
        />
      </View>
      <View css="flex clearwidth mih:50 bac-transparent">
        {loader.elem}
        <View css="clearwidth mih:50 pab-20 flex invert juc-center ali-center" ifTrue={() => state.items.length <= 0}>
          <Text css="fos-18 fow-bold">No Result Found..</Text>
        </View>
        <View css="clearwidth mih:50 pab-20 flex invert" ifTrue={() => state.items.length > 0}>
          <ItemList
            page={state.currentPage}
            onPress={locMem(item => {
              context.nav
                .navigate("NovelItemDetail", {
                  url: item.url,
                  parserName: item.parserName
                });
            })}
            vMode={true}
            onEndReached={locMem(() => {
              if (!loader.loading) {
                loader.show();
                fetchData();
              }
            }, loader.loading)}
            itemCss={locMem((item) => {
              const imageSize = context.parser.find(item.parserName).settings.imagesSize;
              return `boc:#ccc bow:1 overflow he-${imageSize?.height ?? "170"} wi:98% mat:5 mal:5 bor:5`
            })}
            items={state.items}
            container={locMem(({ item }: any) => <HomeNovelItem {...item} vMode={true} numberOfLines={2} showParserName={globalParser.hasSelection()} />)}
          />
        </View>
      </View>
    </View>
  );
};
