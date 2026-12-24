import { ReactElement, ReactNode } from "react";
import {
  Player,
  BGService,
  HttpHandler,
  ImageCache,
  FilesZipper,
  Notification,
  Parser,
  Html,
  ImageTempCacher,
  GoogleDrive,
  EpubBuilder
} from "./native";
import FileHandler from "./native/FileHandler"
import { AppSettings, Book, TableNames } from "./db";
import ParserWrapper from "./parsers/ParserWrapper";
import DownloadManager from "./native/DownloadManager";
import dbContext from "./db/dbContext";

import {
  IDatabase,
  Table
} from "react-native-ts-sqlite-orm";
import { ReadDirItem, EncodingType as Encoding } from "react-native-fs-turbo";
import { DimensionValue } from "react-native";
import { ReturnState } from "react-smart-state";
import { StreamProgressEvent } from "@pocketpalai/react-native-speech";
import { TTSManager } from "./native/TTSManager";
import { AlertDialog, AlertViewAlertProps, AlertViewProps, DropdownItem, ToastProps } from "react-native-short-style";

export interface PlaybackStartPreset {
  id: 'instant' | 'balanced' | 'smooth' | 'full';
  label: string;
  description: string;
  firstChunk: 'clause' | 'sentence';
  firstChunkMaxWords: number;
}

export type ImageInfo<T extends object> = T & {
  base64: string,
  dimensions?: { width: number, height: number } | null,
  date?: Date
}


export type IProgress = {
  progress?: number;
  text?: string;
  id?: string;
  parserName?: string;
  color?: string;
}

export type IDataBaseBackup = {
  appSettings: AppSettings;
  books: Book[];
  epubs: any[];
}


export type MethodKeys<T> = {
  [K in keyof T]: T[K] extends (...args: any[]) => any ? K : never;
}[keyof T];

export type MethodParams<T, K extends keyof T> = T[K] extends (...args: infer P) => any ? P : never;

// Restricts valid keys to ONLY those listed in M that are also methods on T
export type AllowedMethods<T, M extends string> = Extract<MethodKeys<T>, M>;

export type SyncTask = {
  type: any,
  data: any[],
  executeAndForget?: boolean;
}


export const PLAYBACK_START_PRESETS: PlaybackStartPreset[] = [
  {
    id: 'instant',
    label: 'Instant',
    description: 'Begins speaking after the first few words',
    firstChunk: 'clause',
    firstChunkMaxWords: 12,
  },
  {
    id: 'balanced',
    label: 'Balanced',
    description: 'Quick start with natural clause phrasing',
    firstChunk: 'clause',
    firstChunkMaxWords: 25,
  },
  {
    id: 'smooth',
    label: 'Smooth',
    description: 'Buffers a full sentence first for best flow',
    firstChunk: 'sentence',
    firstChunkMaxWords: 50,
  },
  {
    id: 'full',
    label: 'Full',
    description: 'Buffers the full chapter',
    firstChunk: 'sentence',
    firstChunkMaxWords: undefined,
  },
];


export interface ParagraphChunk {
  index: number;
  text: string;
  start: number;
  end: number;
}

export type NavigationPage = "WatchAnime" | "AppMenu" | "GroupDetail" | "NovelItemDetail" | "Search" | "ReadChapter";

export type CollabsData<T> = { active: boolean, title: string, data: T[], lazyLoading: boolean };

export type WebViewFetchData = {
  url: string,
  created: Date,
  props?: WebViewProps,
  func: (str: string) => void,
  id: string,
  baseUrl: string;
  tried: number,
  systemJs?: string;
}

export type NavigationObject = {
  parserName?: string;
  url?: string;
  name?: string;
  epub?: boolean;
  groupIndex?: number;
  searchTxt?: string;
  genre?: string;
  chapter?: string;
}

export type ZipFileItem = {
  path: string;
  content: string | (() => Promise<string>);
  load: () => Promise<string>;
  write?: () => Promise<void>
  base64?: boolean
}

export type OPFContent = {
  title: string;
  identifier: string;
  description: string;
  coverImage: string;
  creator: string;
  novelType: string;
  manifest: {
    item: {
      id: string,
      href: string;
      mediaType: string;
    }[]
  };
  spine: {
    itemref: {
      idref: string;
    }[]
  }
}

export type FileInfo = {
  name?: string;
  folders: string[];
  folder: string;
  filePath?: string;
  path: string;
}

export type NotificationData = {
  data: any,
  type: "File" | "Story"
}

export type ZipEventData = {
  progress?: number,
  color?: string,
  filePath?: string,
  loading?: boolean
}
export type SystemDir = "Cache" | "File";
export type EncodingType = "json" | Encoding;
export type FileFnc = (
  type: "Write" | "Delete",
  file: string
) => void;

export type IImage = {
  src: string;
  id: string;
  chapterIndex?: number;
}

export type SelectionType = "Folder" | "File";

export type EXT = "json" | "txt" | "epub" | "zip" | "*";

export const FilesPath = {
  File: "noveloFiles",
  Cache: "Memo",
  Images: "Images",
  ImageTemp: "ImageTemp",
  Private: "Private",
  Tts: "TTS",
  Temp: "Temp",
  dbCacher: "offlinesQueries"
}

export type NovelFile = {
  fileName: string,
  src?: string;
  type: string,
  content: string
}

export type DBName = "Novelo.sqlite";

export const OmitType = <T, K extends keyof T>(Class: new () => T, ...keys: K[]): new () => Omit<T, typeof keys[number]> => Class;


export abstract class GenericType {
  static n<T extends GenericType>(this: new (...items: any[]) => T, ...items: any[]): T {
    return new this(...items);
  }

  clone() {
    return this;
  }

  set<K1 extends keyof this>(k1: K1, v1: this[K1]): this;
  set<K1 extends keyof this, K2 extends keyof this>(k1: K1, v1: this[K1], k2: K2, v2: this[K2]): this;
  set<K1 extends keyof this, K2 extends keyof this>(k1: K1, v1: this[K1], k2: K2, v2: this[K2], k3: K2, v3: this[K2]): this;
  set(...args: any[]): this {
    for (let i = 0; i < args.length; i += 2) {
      const key = args[i] as keyof this;
      this[key] = args[i + 1];
    }
    return this;
  }
}


export abstract class DBInit extends Table<TableNames> {
  static n() {
    return {} as any;
  };

  set<D extends keyof this>(key: D, value: typeof this[D]) {
    this[key] = value;
    return this;
  }
}

type NestedKeyOf<T extends object, D extends any[] = [0, 0, 0, 0, 0]> = D extends [any, ...infer DD] ? {
  [K in keyof T & (string | number)]: T[K] extends object ? `${K}` | `${K}.${NestedKeyOf<T[K], DD>}` : `${K}`;
}[keyof T & (string | number)] : never;


type ThemeMode = "light" | "dark";
export type ISize = {
  height: DimensionValue,
  width?: DimensionValue,
  x?: number,
  y?: number
}

export type Ajax = {
  url: string,
  type: "post" | "get",
  method: "encodedPost" | "formPost"
  query?: object
};
export type WebViewProps = {
  type?: "base64" | "webp";
  selector?: string;
  ajax?: Ajax;
  protectionIdentifier?: string[];
  timer?: number;
  userAgent?: string;
  imageSelector?: {
    selector: string,
    attr: string,
    referer?: string,
    regexp?: [string, string],
    parserName: string
  }
}

export type AppLocalSettings = {
  serverIp: string;
}

export type DbcontextSettings = {
  appLocalSettings?: AppLocalSettings,
  onlyServer?: boolean,
  onlyLocal?: boolean
}

export type onStreamProgress = (event: StreamProgressEvent) => void | Promise<void>;

export const TTS_NAMES = ["af_heart", "af_alloy", "af_aoede", "af_bella", "af_jessica", "af_kore", "af_nicole", "af_nova", "af_river", "af_sarah", "af_sky", "am_adam", "am_echo", "am_eric", "am_fenrir", "am_liam", "am_michael", "am_onyx", "am_puck", "am_santa", "bf_alice", "bf_emma", "bf_isabella", "bf_lily", "bm_daniel", "bm_fable", "bm_george", "bm_lewis"] as const;

export const SerializedTTS_NAMES_List = TTS_NAMES.map((c): DropdownItem => {
  const lang = c.startsWith("b") ? "British" : "American";
  const gender = c.charAt(1) === "f" ? "Female" : "Male";
  const rawName = c.safeSplit("_", -1).displayName();

  return {
    label: `${rawName} (${lang}, ${gender})`,
    value: c,
  };
});

export type TTSNames = (typeof TTS_NAMES)[number];



export type TTSConfig = {
  link: string;
  name: TTSNames;
  path: string;
  sampleRate: number,
  config: {
    modelPath: string;
    model_quantized: string;
    tokenizerPath: string;
    dictPath: string;
    voicesPath: string; // voices dir
  }
};

export type GoogleDrivefileInfo = {
  id: string;
  modifiedTime: string;
  name: string;
  size: number;
}



export type IReadDirItem = ReadDirItem<boolean, number>;
export type ReadProps = {
  name?: string;
  url?: string;
  parserName?: string;
  epub?: boolean;
  chapter?: number | string;
}

export type GlobalType =
  {
    epubBuilder: EpubBuilder,
    navigate: {
      read: (page: "WatchAnime" | "ReadChapter", item: ReadProps) => boolean;
    }
    appState: {
      state: string;
      inBackground: boolean
    },
    googleDrive: GoogleDrive,
    tts: TTSManager;
    bgService: typeof BGService,
    dbBatch: (fn: () => Promise<void>) => Promise<void>,
    version: number,
    versionName: string,
    lineHeight: number;
    selectedFoldItem: string;
    panEnabled: boolean;
    zip: FilesZipper,
    notification: Notification,
    browser: {
      data?: { func: Function, onCancel: (value?: any) => void, desc?: string, props: { selectionType: SelectionType, ext?: EXT[] } };
      pickFile: (eXT: EXT[], desc?: string) => Promise<IReadDirItem | undefined>;
      pickFolder: (desc?: string, ext?: EXT[]) => Promise<IReadDirItem | undefined>;
    },
    selection: {
      downloadSelectedItem: any,
      favoritItem: any,
      sliderValue: number | undefined
    },
    alertDialog: {
      alert(props: AlertViewAlertProps | string): void;
      toast(props: ToastProps | string): void;
      confirm(props: AlertViewProps | string): Promise<boolean>;
    };
    novelFavoritInfo: any,
    player: Player,
    http: () => HttpHandler,
    downloadManager: () => DownloadManager,
    KeyboardState: boolean,
    isFullScreen: boolean,
    appSettings: AppSettings,
    cache: FileHandler,
    files: FileHandler,
    imageTempCache: ImageTempCacher,
    imageCache: ImageCache,
    nav: {
      option: any;
      navigate: (page: NavigationPage, item?: NavigationObject) => void;
    },
    orientation: (value: "Default" | "LANDSCAPE" | "PORTRAIT") => void,
    parser: {
      default: string;
      parserCodes: Map<string, any>;
      parseCode: (code: string) => any;
      current: ParserWrapper,
      clone: (name: string) => ParserWrapper,
      find: (name: string) => ParserWrapper,
      set: (p: any) => Promise<void>,
      all: ParserWrapper[],
      deleteParser: (...args: string[]) => Promise<void>
    },
    updater: string,
    selectedThemeIndex: number,
    db: dbContext,
    size: {
      window: ISize,
      screen: ISize
    },
    AppStart: () => Promise<{ remove: Function }[]>

  }

export type IGlobalState = GlobalType & ReturnState<GlobalType>

export type DataCache = {
  date: Date;
  data: any;
};

export type DownloadOptions = {
  all: boolean,
  appSettings: boolean,
  epubs: boolean,
  items: {
    url: string,
    parserName: string
  }[]
}

export type Button = {
  text: ReactElement<any, any> | Function;
  press?: () => void;
  ifTrue?: boolean;
};

export type IStorage = {
  set: (
    file: string,
    value: DataCache
  ) => Promise<void>;
  get: (
    file: string
  ) => Promise<DataCache | null>;
  has: (file: string) => Promise<boolean>;
  delete: (...files: string[]) => Promise<void>;
  getFiles: (
  ) => Promise<readonly string[]>;
};

export type MemorizeOptions = {
  isDebug?: () => boolean;
  storage?: IStorage;
  daysToSave: number | (() => number | undefined);
  folder?: (target: any) => string
  argsOverride?: (...args: any[]) => any[];
  updateIfTrue?: (args: any) => boolean;
  keyModifier?: (
    target: any,
    key: string
  ) => string;
  validator?: (params: any) => boolean;
};

export type TabIcon = {
  name: string;
  type: string;
};
export interface TabChild extends ReactElement {
  title?: string;
  icon?: TabIcon;
  head?: any; /// an element
}

export interface Parameter {
  name: string;
  value: string;
}

export interface EpubChapter {
  fileName?: string; // use title when is not set
  title: string;
  htmlBody: string;
  parameter?: Parameter[];
}

export interface File {
  path: string;
  content: string;
}


export interface EpubSettings {
  fileName?: string; // use title when is not set
  title: string;
  language?: string; // Default en
  bookId?: string;
  description?: string;
  source?: string;
  author?: string;
  chapters: EpubChapter[];
  stylesheet?: any;
  parameter?: Parameter[];
}