import {
  SizeAnimator,
  TextInput,
  ActionSheetButton,
  Image,
  useLoader,
  SingleTouchableOpacity
} from "../components";
import { View, Text, Icon, ScrollView, TouchableOpacity } from "react-native-short-style";
import * as React from "react";
import {
  useNavigation,
  useUpdate
} from "../hooks";
import { Button } from "../Types";

export default ({
  inputEnabled,
  onInputChange,
  css,
  title,
  onBack,
  titleCss,
  buttons,
  value,
  ifTrue,
  ...props
}: {
  value?: any;
  title?: string;
  onInputChange?: (text: string) => void;
  inputEnabled?: boolean;
  css?: string;
  onBack?: () => boolean;
  titleCss?: string;
  buttons?: Button[];
  ifTrue?: any;
}) => {
  const { locMem } = useFunc();
  context.useHook(
    "KeyboardState",
    "isFullScreen",
    "parser.all",
    "parser.current",
    "googleDrive.signedIn",
    "size"
  );
  const input = useRef();
  const sourceContainer = useRef({ close: () => { } });
  const state = buildState(() =>
  ({
    text: value ?? "",
    inputAnimator: {
      state: undefined
    } as any
  })
  ).ignore("inputAnimator").build();
  const parserLoader = useLoader();

  useEffect(() => {
    if ((value ?? "") !== (state.text ?? "")) {
      state.text = "";
      input.current?.clear();
    }
  }, [value]);

  context.useEffect(() => {
    if (
      inputEnabled &&
      state.inputAnimator.show
    ) {
      if (context.KeyboardState)
        state.inputAnimator.show();
      else state.inputAnimator.hide();
    }
  }, "KeyboardState");

  return (
    <>
      <View
        ifTrue={ifTrue}
        css={locMem(x => x.joinLeft("clearwidth zi:101 he:40 row juc:center ali:center di:flex invert").joinRight(css), css)}>
        {context.nav.option.canGoBack() ? (
          <SingleTouchableOpacity
            css="absolute le:5"
            onPress={() => {
              if (!onBack || onBack())
                context.nav.option.back();
            }}>
            <Icon
              type="Ionicons"
              name="caret-back-outline"
            />
          </SingleTouchableOpacity>
        ) : null}
        {inputEnabled && onInputChange ? (
          <SizeAnimator
            blur={true}
            css="wi:50% mat:4 zi:101 he-100% ali-center juc:center maw:80%"
            refItem={state.inputAnimator}>
            <TextInput
              serachBar={true}
              ref={x => {
                input.current = x;
              }}
              defaultValue={value}
              onChangeText={(txt: string) => {
                state.text = txt;
              }}
              disableFullscreenUI={true}
              enterKeyHint="search"
              inputMode="search"
              onSubmitEditing={() => {
                onInputChange(state.text)
              }}
              placeholder="Search Novels"
              style={{ width: "100%", height: "70%" }}
              css="he:90% clearwidth bow:1 bor:3 desc fos:14 boc:#ccc pal:10"
              onFocus={() =>
                state.inputAnimator.show()
              }
            />
          </SizeAnimator>
        ) : inputEnabled ? (
          <SingleTouchableOpacity
            onPress={() => {
              context.nav.navigate("Search");
            }}
            style={{
              width:
                context.parser.all.length > 1
                  ? (context.size.window.width as number) - ((24 * 4))
                  : (context.size.window.width as number) - ((24 * 3))
            }}
            css="flex absolute le:5 he:85% juc:center pal:5 bow:1 bor:3 boc:#ccc overflow">
            <Text css="desc fos:14 invert">
              Search Novels
            </Text>
          </SingleTouchableOpacity>
        ) : title && !title.empty() ? (
          <Text
            numberOfLines={1}
            css={
              "header fos:18 fontStyle:italic maw-90% tea-center invertco " +
              titleCss
            }>
            {title}
          </Text>
        ) : null}
        <View
          css="row juc:center ali:center absolute ri:5 bac-transparent"
          ifTrue={() => (buttons?.has() ?? ((inputEnabled && onInputChange == undefined)) as any)}>
          <>
            {buttons?.filter(x => x !== null && x !== undefined).map((x, i) => (
              <SingleTouchableOpacity
                ifTrue={x.ifTrue}
                onPress={x.press}
                css="mal:10 bac-transparent"
                key={i}>
                {typeof x.text == "function"
                  ? x.text()
                  : x.text}
              </SingleTouchableOpacity>
            ))}
            <SingleTouchableOpacity ifTrue={(inputEnabled && !onInputChange) == true}
              css="mar:10 bac-transparent" onPress={locMem(() => {
                context.alertDialog.alert({
                  title: "Google Drive Backup",
                  message: context.googleDrive.signedIn
                    ? "You are signed in. Your library is automatically backed up once a day."
                    : "Sign in to Google Drive to automatically back up your library and avoid losing your data.",
                });

              })}>
              <Icon name="google-drive" type="MaterialCommunityIcons" style={{
                color: context.googleDrive.signedIn ? "green" : "red"
              }} />
            </SingleTouchableOpacity>
            <ActionSheetButton
              ifTrue={(inputEnabled && !onInputChange && context.parser.all.length > 1) == true}
              css="mal:10 bac-transparent"
              size="60%"
              title="Choose Parser"
              refItem={sourceContainer}
              btn={
                <Icon
                  size={30}
                  type="MaterialIcons"
                  name="extension"
                />
              }>
              {parserLoader.elem}
              {() => (<ScrollView>
                {context.parser.all.filter(x => x.enabled !== false).map((x, i) => (
                  <SingleTouchableOpacity
                    key={i}
                    onPress={async () => {
                      parserLoader.show();
                      await context.parser.set(x);
                      parserLoader.hide();
                      sourceContainer.current.close();

                    }
                    }
                    css={`listButton pal:5 fld-row invert ${x.name ===
                      context.parser.current.name
                      ? "selectedRow bor:5"
                      : ""
                      }`}>
                    <Image url={`http://www.google.com/s2/favicons?domain=${x.url}`} css="resizeMode:contain he:20 wi:20" />
                    <Text css="pal-5 invertco header">{x.name} <Text css={"co-primary"}>
                      ({x.type})
                    </Text></Text>
                  </SingleTouchableOpacity>
                ))}
              </ScrollView>)}
            </ActionSheetButton>
          </>
        </View>
      </View>
      {state.inputAnimator.state &&
        context.KeyboardState ? (
        <TouchableOpacity
          ifTrue={ifTrue}
          onPress={locMem(() => input.current.blur(), input.current)}
          css="absolute to:0 le:0 flex clearboth zi:100 blur"
        />
      ) : null}
    </>
  );
};
