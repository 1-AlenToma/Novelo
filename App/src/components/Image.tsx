
import * as React from "react";
import { Image } from "react-native-short-style/mems";
import httpServer from "../native/HttpServer";
let noImage = require("../assets/noimage.png");
const CImage = React.memo(({
  style,
  url,
  css,
  parserName,
  ...props
}: {
  style?: any;
  url: string;
  css?: string;
  parserName?: string;
}) => {
  const { locMem, locMemo } = useFunc();
  const state = buildState(() => ({
    source: undefined as number | undefined,
    imageSize: parserName ? context.parser.find(parserName)?.settings?.imagesSize : undefined,
    header: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36",
      Referer: (parserName ? context.parser.find(parserName)?.url : undefined)
    }
  })).ignore("header").build();



  const st = locMemo(() => {
    return (style && Array.isArray(style)
      ? [...style, state.imageSize]
      : [style || {}, state.imageSize]);
  }, style, state.imageSize)

  const source: any = locMemo(() => {
    if (typeof url === "number" || typeof state.source == "number" || !url) {
      return state.source ?? url ?? noImage; // Local require('./image.png') asset
    }

    const rawSrc = url?.toString() ?? "";
    // Check if it's already a data:image/... URI (or use your boolean isBase64Url check)
    const isBase64 = rawSrc.startsWith("data:") || rawSrc.isBase64Url?.();

    if (isBase64) {
      return {
        // Ensure it has the data:image/...;base64, prefix via toBase64Url()
        uri: rawSrc.toBase64Url ? rawSrc.toBase64Url() : rawSrc,
      };
    }

    return {
      uri: `${httpServer.address}/ImageComponent/${encodeURIComponent(rawSrc)}`,
      method: "GET",
      headers: {
        ...state.header,
      },
    };
  }, url, httpServer.address, state.source);


  return (
    <Image
      {...props}
      onError={locMem((e) => {
        if (__DEV__)
          console.error("Failed to load image", url?.substring(0, 500), "headers", state.header);
        state.source = noImage
      })}
      source={source}
      css={css}
      style={st}
    />
  );
});

export default CImage;
