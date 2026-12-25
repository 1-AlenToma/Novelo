import uuid from "react-native-uuid";
import { Functions } from "react-native-ts-sqlite-orm";
export * from "./localModules/NativeEpubZipper";
export * from "./native/SentencesSplitter";
import { Platform, PermissionsAndroid } from 'react-native'; // Or equivalent for your framework
import { checkManagePermission, requestManagePermission } from 'manage-external-storage';
import { ParagraphChunk } from "./Types";
import { Text, View } from "react-native-short-style";
import { WebViewProps } from "react-native-webview";

export const webViewDefaultProps = {
  sharedCookiesEnabled: true,
  thirdPartyCookiesEnabled: true,
  javaScriptEnabled: true,
  domStorageEnabled: true,
  cacheEnabled: true,
  incognito: false,
  //androidLayerType: "software",
  allowUniversalAccessFromFileURLs: true,
  contentMode: "mobile",
  originWhitelist: ["*"],
  setSupportMultipleWindows: false,
  allowFileAccess: true,
  allowFileAccessFromFileURLs: true,
  // userAgent: "Mozilla/5.0 (Linux; Android 4.1.1; Galaxy Nexus Build/JRO03C) AppleWebKit/535.19 (KHTML, like Gecko) Chrome/18.0.1025.166 Mobile Safari/535.19"

} as WebViewProps;

export const normalizeDialogMessage = (options: any) => {
  if (!options) return options;

  if (typeof options === "string") {
    return <View css="he-95% wi-100% pal-5 bac-transparent"><Text css="fos-14 fow-400">{options}</Text></View>;
  }

  return {
    ...options,
    ...(typeof options.title === "string" && {
      title: <Text css="fos-17 fow-700">{options.title}</Text>,
    }),
    ...(typeof options.message === "string" && {
      message: <View css="he-95% wi-100% pal-5 bac-transparent"><Text css="fos-14 fow-400">{options.message}</Text></View>,
    }),
  };
};

export function buildChunksFromArray(
  rawText: string[],
  startIndex = 0
): ParagraphChunk[] {
  const chunks: ParagraphChunk[] = [];
  let cursor = 0;

  for (let i = startIndex; i < rawText.length; i++) {
    // Collapse any internal newlines inside a paragraph so it stays 1 item = 1 index
    const line = (rawText[i] ?? "").replace(/\s+/g, " ").replace(/\{Bible_Vers_(\d+)\}/g, "").trim()

    // Skip empty items in rawText without shifting `i` for later items
    if (!line) continue;

    const needsPunctuation = !/[.!?…"'”’]$/.test(line);
    const formatted = needsPunctuation ? `${line}. ` : `${line} `;

    chunks.push({
      index: i, // Exact index in rawText (0 .. rawText.length - 1)
      text: formatted,
      start: cursor,
      end: cursor + formatted.length,
    });

    cursor += formatted.length;
  }

  return chunks;
}


/**
 * Creates a reusable URL builder function configured with a custom placeholder prefix.
 *
 * @param {string} [id="$"] - The prefix symbol or string used to identify placeholders (e.g. "$", "@", ":", "__").
 * @returns {function(string, ...any): string} A builder function that takes a URL template followed by positional values.
 *
 * @example
 * const buildUrl = createUrlBuilder("$");
 * buildUrl("test/$text=$value", "ttx", "ttvalue");
 * // => "test/ttx=ttvalue"
 *
 * @example
 * const buildAtUrl = createUrlBuilder("@");
 * buildAtUrl("test/@user=@data", "alice", { id: 1 });
 * // => "test/alice=%7B%22id%22%3A1%7D"
 */
export function createUrlBuilder(id = "$") {
  const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`${escapedId}(\\w+)`, "g");

  /**
   * Replaces placeholders in a URL template with URL-encoded positional arguments.
   *
   * @param {string} template - The URL template containing prefixed placeholders (e.g. "test/$text=$value").
   * @param {...(string|number|boolean|object)} values - Positional values to inject in order of appearance. Objects are automatically serialized with JSON.stringify().
   * @returns {string} The formatted and safely URL-encoded string.
   */
  return function buildUrl(template, ...values) {
    let index = 0;

    return template.replace(regex, (match) => {
      if (index >= values.length) return match;

      const raw = values[index++];
      const val = typeof raw === "object" && raw !== null
        ? JSON.stringify(raw)
        : raw;

      return encodeURIComponent(val);
    });
  };
}


const androidVersion = () => {
  try {
    let version = Platform.Version as any;
    if (typeof version === "string") {
      version = parseInt(version, 10);
    }
    if (isNaN(version) || version <= 0) {
      console.warn("Unable to determine Android version, defaulting to 0");
      return 30;
    }
    return version;
  } catch (e) {
    console.warn("Error determining Android version:", e);
    return 30;
  }
}

/**
 * Checks if the app currently has broad storage access permission.
 * Does NOT prompt the user or open settings.
 * 
 * @returns {Promise<boolean>} True if authorized, False otherwise.
 */
export async function isStoragePermissionGranted() {
  // Android 11 (API 30) or higher
  let androidV = androidVersion();
  console.log("Android Version:", androidV);
  if (androidV >= 30) {
    try {
      return await checkManagePermission();
    } catch (error) {
      console.error("Error checking MANAGE_EXTERNAL_STORAGE:", error);
      return false;
    }
  }

  // Android 10 (API 29) and lower
  else {
    try {
      const hasRead = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE);
      const hasWrite = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE);

      return hasRead && hasWrite;
    } catch (error) {
      console.error("Error checking traditional storage permissions:", error);
      return false;
    }
  }


}


export async function handleStoragePermission() {
  // If the device is Android 11 (API 30) or higher
  let androidV = androidVersion();
  console.log("Android Version:", androidV);
  if (androidV >= 30) {
    const hasPermission = await checkManagePermission();
    if (!hasPermission) {
      await requestManagePermission();
    }
  }
  // If the device is Android 10 (API 29) or lower
  else {
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    ]);
    // Check if granted...
  }

  return await isStoragePermissionGranted();
}

export const ifElem = (render: boolean, item: <T>() => T) => render ? item() : null;

export const baseUrl = (url: string) => {
  if (!url)
    return "";
  var pathArray = url.split('/');
  let hasProtocol = /(http)(s)?/gim.test(url);
  var protocol = hasProtocol ? pathArray[0] : "";
  var host = hasProtocol ? pathArray[2] : pathArray[0];
  if (host.indexOf("?") != -1)
    host = host.substring(0, host.indexOf("?"))
  return protocol + (hasProtocol ? '//' : "") + host;
}

export const formatDateMMDDYY = (time: number | Date) => {
  if (time == undefined || time == null)
    return "";
  if (time instanceof Date)
    return time.formatDateMMDDYY();
  if (typeof time == "number")
    return new Date(time * 1000).formatDateMMDDYY();
  return time;
}

/**
 * Converts a file size in bytes into a human-readable string.
 * @param bytes - The file size in bytes.
 * @param decimals - Number of decimal places to display (default: 2)
 * @returns A formatted string like "10.25 MB", "500 KB", or "1.2 GB".
 */
export function formatFileSize(byte: number | string, decimals: number = 2): string {
  let bytes = typeof byte == "string" ? parseFloat(byte) : byte;


  if (isNaN(bytes) || bytes === 0) return "0 Bytes";

  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  const value = parseFloat((bytes / Math.pow(k, i)).toFixed(decimals));
  return `${value} ${sizes[i]}`;
}


/**
 * Run asynchronous tasks in parallel with limited concurrency.
 *
 * @param items - The array of items to process.
 * @param worker - Async function to handle each item.
 * @param options - Optional config for concurrency, progress, etc.
 * @returns Promise of results in the same order as input.
 */
export async function parallelRun<T, R>(
  items: T[],
  worker: (item: T, index: number) => Promise<R>,
  options?: {
    concurrency?: number; // Default 8
    onProgress?: (progress: number, index: number, item: T) => void;
    stopOnError?: boolean; // Default false
  }
): Promise<R[]> {
  const {
    concurrency = 8,
    onProgress,
    stopOnError = false,
  } = options || {};

  const results: R[] = new Array(items.length);
  let index = 0;
  let completed = 0;
  let active = 0;
  let error: any = null;

  async function runWorker() {
    while (index < items.length && (!stopOnError || !error)) {
      const currentIndex = index++;
      const item = items[currentIndex];
      active++;

      try {
        const result = await worker(item, currentIndex);
        results[currentIndex] = result;
      } catch (err) {
        if (stopOnError) {
          error = err;
          break;
        } else {
          console.warn(`parallelRun: item[${currentIndex}] failed`, err);
        }
      } finally {
        completed++;
        active--;
        if (onProgress && (currentIndex == 1 || currentIndex % (concurrency * 2) == 0 || currentIndex == items.length - 1)) {
          onProgress(completed / items.length, currentIndex, item);
        }
      }
    }
  }

  const workers = Array.from({ length: concurrency }, () => runWorker());
  await Promise.all(workers);

  if (error && stopOnError) throw error;
  return results;
}


const locks = new Map<string, Promise<unknown>>();

export const withLock = async function <T>(fileUri: string, fn: () => Promise<T>): Promise<T> {
  // 1. Get the previous promise chain or start a fresh resolved one
  const prev = locks.get(fileUri) ?? Promise.resolve();

  // 2. Create the wrapper that strictly executes the user's function
  const runNext = async (): Promise<T> => {
    try {
      // Always await the previous task, ignoring its failure status
      await prev;
    } catch {
      // Intentional no-op: we still want to run fn() if prev fails
    }
    return fn();
  };

  // 3. Kick off execution
  const next = runNext();

  // 4. Update the queue map immediately
  locks.set(fileUri, next);

  // 5. Clean up the map ONLY if this specific promise is still the tail of the queue
  next.finally(() => {
    if (locks.get(fileUri) === next) {
      locks.delete(fileUri);
    }
  });

  return next;
};



const public_m = (...Items: any[]) => {
  try {
    Items.forEach(Item => {
      let instance = Functions.createSqlInstaceOfType(Item.prototype);
      let keys = (instance?.config?.().props ?? Object.keys(new Item())).map(x => x.columnName || x);
      Item["n"] = (...args: any[]) => new Item(...args);
      Item.prototype.clone = function () {
        let item = Item.n();
        for (let k in this) item[k] = this[k];
        return item;
      };
      keys.forEach(x => {
        let n =
          x[0].toUpperCase() + x.substring(1);
        if (!Item.prototype[n])
          Item.prototype[n] = function (v: any) {
            if (!this)
              throw "this is null " + Item;
            if (v && typeof v == "object" && Array.isArray(v)) {
              v = v.reduce((arr, c) => {
                if (arr.indexOf(c) === -1)
                  arr.push(c);
                return arr;
              }, [])
            }
            this[x] = v;
            return this;
          };
      });
    });
  } catch (e) {
    console.error(e, Items);
  }
};

const newId = () => {
  return ("id" + uuid.v4() as string).replace(/-/g, "");
};

const sleep = (minMs: number, maxMs?: number) => {

  const delay = maxMs == undefined ? minMs : Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  return new Promise((resolve) => setTimeout(resolve, delay));
};

function proc(partialValue, totalValue) {
  return (partialValue / 100) * totalValue;
}

const removeProps = (
  item: any,
  ...keys: string[]
) => {
  if (!item) return item;

  if (Array.isArray(item))
    item = item.map(x => removeProps(x, ...keys));
  else {
    item = { ...item };
    for (let k in item) {
      if (keys.includes(k)) {
        if (item[k]) delete item[k];
        continue;
      }
      if (
        item[k] &&
        typeof item[k] === "object"
      ) {
        item[k] = removeProps(item[k], ...keys);
      }
    }
  }

  return item;
};

const joinKeys = function <T>(
  a: T,
  b: any,
  ...ignoreKeys: (keyof T)[]
) {
  let keys = Object.keys(a);
  for (let k in b) {
    if (ignoreKeys.includes(k as any)) continue;
    if (
      keys.find(f => f === k) &&
      (k != "id" || b[k] != undefined)
    ) {
      a[k] = b[k];
    }
  }
  return a;
};

const days_between = function (date: Date | string | number) {
  const oneDay = 24 * 60 * 60 * 1000;
  const firstDate = new Date(date).getTime();
  const secondDate = Date.now();

  if (Number.isNaN(firstDate)) return Infinity; // Treat corrupted dates as expired

  return Math.round(Math.abs((firstDate - secondDate) / oneDay));
};

const arrayBuffer = (arr: any[]) => {
  let str = "";
  for (let a of arr) {
    str += String.fromCharCode(a);
  }
  return str;
};

function invertColor(hexcolor) {
  try {
    if (!hexcolor || hexcolor.length < 2)
      return hexcolor;
    // If a leading # is provided, remove it
    if (hexcolor.slice(0, 1) === "#") {
      hexcolor = hexcolor.slice(1);
    }

    // If a three-character hexcode, make six-character
    if (hexcolor.length === 3) {
      hexcolor = hexcolor
        .split("")
        .map(function (hex) {
          return hex + hex;
        })
        .join("");
    }

    // Convert to RGB value
    let r = parseInt(hexcolor.substr(0, 2), 16);
    let g = parseInt(hexcolor.substr(2, 2), 16);
    let b = parseInt(hexcolor.substr(4, 2), 16);

    // Get YIQ ratio
    let yiq =
      (r * 299 + g * 587 + b * 114) / 1000;

    // Check contrast
    return yiq >= 128 ? "black" : "white";
  } catch (e) {
    return "black";
  }
}

const ifSelector = (
  value?: Function | boolean
) => {
  if (value !== undefined && typeof value == "function")
    return value() ? true : false;
  return value;
};

const injectCSS = (css: string) => {
  let js = `
    try{
    const style = document.createElement("style");
    style.appendChild(document.createTextNode("${css.replace(/(\r\n|\n|\r)/gm, "")}"));
    document.body.appendChild(style);
  }catch(e){alert(e)}
  true;
  `;
  return js;
}

async function fetchWithTimeout(resource: string, options = {}, timeout = 3000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(resource, { ...options, signal: controller.signal });
    return response;
  } catch (error) {
    throw new Error(`Fetch failed or timed out: ${error.message}`);
  } finally {
    clearTimeout(id);
  }
}

export {
  public_m,
  sleep,
  days_between,
  newId,
  proc,
  removeProps,
  joinKeys,
  arrayBuffer,
  invertColor,
  ifSelector,
  injectCSS,
  fetchWithTimeout
};
