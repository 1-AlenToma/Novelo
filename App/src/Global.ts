import CStyle from "./components/CStyle";
import { css_translator, useLocalMemo } from "react-native-short-style";
import IDOMParser from "advanced-html-parser";
import { Document, Node, Options, Element as _HtmlElement } from "advanced-html-parser/types"
import * as Methods from "./Methods";
import StateBuilder from "react-smart-state";
import { IGlobalState, FileInfo } from "./Types";
import * as React from "react";
import TestRunner from "./tests/TestRunner";
import Html from "./native/Html";
import HtmlContext from "./HtmlContext";
import nlp from 'compromise';


const imageFileTypes = ".jpeg .jpg .gif .png .webp".split(" ").filter(x => x.length > 0);
const fileTypesExt = [".onnx", ".bin", ".json", ".html", ".epub", ".zip", ".rar", "mimetype", ".xhtml", ".css", ".xml", ".opf", ".html", ".ncx", ...imageFileTypes];
const AD_BLOCKLIST = [
    "doubleclick.net", "googlesyndication.com", "googleadservices.com", "://google.com",
    "adnxs.com", "rubiconproject.com", "pubmatic.com", "openx.net", "criteo.com",
    "taboola.com", "outbrain.com", "mgid.com", "revcontent.com",
    "pubadx.one", "exoclick.com", "exosrv.com", "realsrv.com", "tsyndicate.com",
    "popads.net", "popcash.net", "propellerads.com", "adsterra.com", "acscdn.com",
    "juicyads.com", "trafficjunky.com", "trafficfactory.biz", "hilltopads.net", "clickadu.com",
    "monetag.com", "galaksion.com", "admaven.com", "richads.com", "a-ads.com",
    "google-analytics.com", "googletagmanager.com", "yandex.ru", "histats.com",
    "statcounter.com", "hotjar.com", "clarity.ms"
];

declare global {
    var fileTypes: string[];
    var tests: TestRunner[];
    var useState: typeof React.useState;
    var useEffect: typeof React.useEffect;
    var useRef: <T = any>(item?: T) => { current: T };
    var context: IGlobalState;
    var htmlContext: typeof HtmlContext;
    var methods: typeof Methods;
    var buildState: typeof StateBuilder;
    var getFileName: (file: string, dir?: string) => string;
    var getFileInfo: (path: string, dir?: string) => FileInfo;
    var getFileInfoFromUrl: (url: string) => string;
    var test: (name: string) => TestRunner;
    var folderValidName: (name: string) => string;
    var useFunc: typeof useLocalMemo;
    var cleanPath: (str: string) => string;
    interface Date {
        getMinDiff: (date?: Date) => number;
        getSecoundDiff: () => number;
        formatDateMMDDYY: () => string;
    }
    interface Array<T> {
        mapAsync(fn: (item: T, index: number) => Promise<T[]>);
        distinct: (key: keyof T, itemsB: T[]) => T[];
        at: (index: number) => T | undefined;
        firstOrDefault: (key?: keyof T) => T | T[keyof T] | undefined;
        lastOrDefault: (key?: keyof T) => T | T[keyof T] | undefined;
        clear: () => T[];
        has: (item?: any) => boolean;
        niceJson: (...keyToRemove: (keyof T)[]) => string;
        skip: (index: number, handler?: Function) => string[];
    }

    interface String {
        isAdUrl(): boolean;
        isManga(): boolean;
        fileName(name: string, parserName: string, ext?: string): string;
        cleanFileName(): string;
        isImage: (globalSearch?: boolean) => boolean;
        isLocalPath(incBase64?: boolean): boolean;
        isBase64String(): boolean;
        isBase64Url(): boolean;
        isBase64UrlAsync(): Promise<boolean>;
        toBase64UrlAsync(): Promise<string>;
        toBase64Url(): string;
        escapeRegExp(): string;
        join(...relative: String[]): string;
        path(...relative: string[]): string;
        empty(): boolean;
        onEmpty(defaultValue: string): string;
        query(item: any): string;
        trimEnd(...items): string;
        trimStr(...items): string; // TrimStart
        encode(): string;
        decode(): string;
        encodeAsync(): Promise<string>;
        decodeAsync(): Promise<string>;
        getValidBase64String(): string;
        has(selector?: string): boolean;
        count(count: number): boolean;
        imageUrlSize: (size: string) => string;
        css(): any;
        sSpace(total?: number): string;
        eSpace(total?: number): string;
        cleanHtml(): string;
        cleanText(): string;
        htmlArray(normalize?: boolean, useSmartSentences?: boolean, forAudio?: boolean, removeParagraf?: boolean): string[];
        normalizeHtml(): string;
        html(): Html;
        htmlImagesSources(): string[];
        normilzeStr(): string;
        splitSearch(searchFor: string): boolean;
        displayName(): string;
        imageFetchBuilder(
            selector: string,
            baseUrl: string,
            attr?: string
        ): string;
        safeSplit(c: string, index: number): string;
        toCode: () => number[];
        niceSentences(): string;
        decodeURIComponentSafe(): string;
        /** eg test=$value */
        formatString(...params: any[]);
        /** eg test={Prefix}Value */
        formatStringWithPrefix(id: string, ...params: any[]);
        tryParse<T>(): T | undefined;
    }

    interface Number {
        sureValue: (a?: number, isInt?: boolean) => number;
        readAble: () => any;
        procent: (index: number) => number;
        downloadPercent: (index: number) => number;
    }
}

String.prototype.isAdUrl = function () {
    let url = this.toString();
    return AD_BLOCKLIST.some(domain => url.toLowerCase().includes(domain));
}

Date.prototype.formatDateMMDDYY = function (this: Date) {
    const date = this;
    if (isNaN(date.getTime())) return "";

    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    const yy = String(date.getFullYear()).slice(-2);

    return `${mm}/${dd}/${yy}`;
}

String.prototype.tryParse = function () {
    try {
        let str = String(this)
            .trim()
            // 1. Strip HTML comments and CDATA wrappers
            .replace(/^(?:<!--|\/\*<!\[CDATA\[\*\/)\s*|\s*(?:-->|\/\*\]\]>\*\/)$/g, '')
            // 2. Decode common HTML entities if extracted via .html
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&#39;|&apos;/g, "'")
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            // 3. Remove trailing commas before } or ]
            .replace(/,\s*([}\]])/g, '$1');

        if (!str || (!str.startsWith('{') && !str.startsWith('['))) {
            return undefined;
        }

        return JSON.parse(str);
    } catch (e) {
        console.error('Failed to parse', String(this).trim(), e);
        return undefined;
    }
}

String.prototype.formatString = function (this: string, ...params: any[]) {
    return Methods.createUrlBuilder("$")(String(this), ...params);
}

String.prototype.formatStringWithPrefix = function (this: string, id: string, ...params: any[]) {
    return Methods.createUrlBuilder(id)(String(this), ...params);
}

String.prototype.isImage = function (globalSearch?: boolean) {
    let path = this.toString();
    if (!globalSearch)
        return imageFileTypes.find(x => path.toLowerCase().endsWith(x.toLowerCase())) != undefined;
    return imageFileTypes.find(x => path.has(x)) != undefined;
}

String.prototype.normilzeStr = function () {
    let str = this.toString();
    let index = 0;
    let r = "";
    while (index < str.length) {
        let c = str.charAt(index);
        index++;

        if ((c.trim() == "" && r.endsWith(" ")))
            continue;
        else if (c == "\n" || c == "\r") {
            r = r.trim() + " ";
        } else
            r += c;

    }
    return r;
}

String.prototype.decodeURIComponentSafe = function (this: string) {
    let current = this;

    while (true) {
        try {
            const decoded = decodeURIComponent(current);

            if (decoded === current) {
                return current;
            }

            current = decoded;
        } catch {
            return current;
        }
    }
}

String.prototype.toCode = function () {
    let str = this.toString();
    let code: number[] = [];
    for (let i = 0; i < str.length; i++) {
        code.push(str.charCodeAt(i))
    }

    return code;
}

String.prototype.getValidBase64String = function (this: string) {
    return (/#/i.test(this.toString())) ? this.toString().replace(/#/g, "") : this.toString();
}

String.prototype.encodeAsync = async function (this: string) {
    if (!await methods.EpubModule.isBase64Async(this.toString()))
        return await methods.EpubModule.encodeAsync(this.toString());
    return this;
}

String.prototype.decodeAsync = async function (this: string) {
    if (await methods.EpubModule.isBase64Async(this.toString()))
        return await methods.EpubModule.decodeAsync(this.toString());
    return this.toString();
}

String.prototype.encode = function (this: string) {
    if (!methods.EpubModule.isBase64(this.toString()))
        return methods.EpubModule.encode(this.toString());
    return this;
}

String.prototype.decode = function (this: string) {
    if (methods.EpubModule.isBase64(this.toString()))
        return methods.EpubModule.decode(this.toString());
    return this.toString();
}

String.prototype.onEmpty = function (defaultValue: string) {

    let str = this.toString();
    return !str.empty() ? str : defaultValue;
}

String.prototype.isManga = function () {
    let mng = ["manhwa", "manga", "manhua"];
    let str = this.toString();
    return mng.some(x => str.toLowerCase() == x);
}

String.prototype.cleanFileName = function (this: string) {
    return this.toString().replace(/[\r\n\s&=\\/.:"'{}\[\],|?*%#<>_\-’]+/gi, "");
}

String.prototype.fileName = function (name: string, parserName: string, ext?: string) {
    try {
        let fileName = name.cleanFileName().toLowerCase().slice(0, 50)
        return parserName.path(fileName + (ext ?? ".json")).replace(/\/+$/, "");
    } catch (e) {
        console.error("fileName Error", e, "data", name, parserName);
        throw e
    }
};

String.prototype.isBase64Url = function (this: string) {
    return (this.toString().startsWith("data:image") || this.toString().startsWith("data:text") || this.toString().isBase64String());
}

String.prototype.isBase64UrlAsync = async function (this: string) {
    return (this.toString().startsWith("data:image") || this.toString().startsWith("data:text") || await Methods.EpubModule.isBase64Async(this.toString()));
}


String.prototype.isBase64String = function (this: string) {
    return methods.EpubModule.isBase64(this.toString());
}

String.prototype.toBase64UrlAsync = async function () {
    const str = this.toString();
    if (await str.isBase64UrlAsync()) {
        if (/data\:image/g.test(str))
            return str;
        return `data:image/jpg;base64,${str}`;
    }
    return str;
}

String.prototype.toBase64Url = function () {
    const str = this.toString();
    if (str.isBase64String()) {
        if (/data\:image/g.test(str))
            return str;
        return `data:image/jpg;base64,${str}`;
    }
    return str;
}

String.prototype.isLocalPath = function (base64?: boolean) {
    const str = this.toString();
    let res = !/http(s)?:|www\./g.test(str);
    return !base64 ? res : res && !/data\:image/g.test(str);
};

String.prototype.displayName = function () {
    let str = this.toString();
    return str[0].toUpperCase() + str.substring(1);
};

String.prototype.escapeRegExp = function () {
    let str = this.toString();
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

Date.prototype.getSecoundDiff = function () {
    return this.getMinDiff(new Date()) * 60;
};

Date.prototype.getMinDiff = function (date?: Date) {
    var today = new Date() as any;
    var diffMs = this - (date ?? today);
    var diffMins = Math.round(((diffMs % 86400000) % 3600000) / 60000);
    return diffMins;
};

Number.prototype.readAble = function () {
    let nr = this.toString();
    let nrs = nr.split(".");
    if (nrs.length <= 1) return nr;
    if (/[1-9]/g.test(nrs[1])) return `${nrs[0]}.${nrs[1].substring(0, 2)}`;
    return nr;
};

Number.prototype.procent = function (index: number) {
    let p = (100 * index + 1) / this;
    return p;
}

Number.prototype.downloadPercent = function (index: number) {
    return (index / this) * 100
}


Number.prototype.sureValue = function (a?: number, isInt?: boolean) {
    if (a === undefined || a === null || isNaN(a))
        return isInt ? parseInt(this.toString()) : this;
    return isInt ? parseInt(a.toString()) : a;
};

Array.prototype.skip = function (index: number, handler?: Function) {
    if (!handler) return this.filter((_, i) => (index >= 0 && i > index) || (index < 0 && i < this.length + index));
    return this.filter((x, i) => !handler(x, i) || i > index);
};

Array.prototype.at = function (index: number) {
    if (index === undefined) return undefined;
    return this.length > index ? this[index] : undefined;
};

Array.prototype.lastOrDefault = function (key?: any) {
    let item = this.length > 0 ? this[this.length - 1] : undefined;
    return (item && key ? item[key] : item);
};

Array.prototype.clear = function () {
    while (this.length > 0) this.shift();

    return this;
};

Array.prototype.has = function (item?: any) {
    return (
        this.filter(
            x =>
                x !== undefined &&
                x !== null &&
                (item === undefined || x == item)
        ).length > 0
    );
};

Array.prototype.firstOrDefault = function (key?: any) {
    let item = undefined;
    let items = this.filter(x => x !== undefined && x !== null);
    if (items.length <= 0) return undefined;
    item = items[0];
    if (key && item) item = item[key];
    return item;
};

Array.prototype.distinct = function (key: any, itemsB: any[]) {
    let items = this;
    if (itemsB)
        for (let value of itemsB) {
            if (value && !items.some(x => x[key] === value[key]))
                items.push(value);
        }

    return items;
};

Array.prototype.niceJson = function (...keyToRemove: any[]) {
    function replacer(key, value) {
        if (keyToRemove.find(x => x == key)) return undefined;
        return value;
    }
    if (!keyToRemove.has()) return JSON.stringify(this, undefined, 4);

    return JSON.stringify(this, replacer, 4);
};

Array.prototype.mapAsync = async function (
    fn: (item: any, index: any) => Promise<any[]>
) {
    let items = [] as any[];
    for (let index in this) {
        let t = await fn(this[index], index);
        if (t !== undefined && t !== null) items.push(t);
    }
    return items;
};

String.prototype.imageFetchBuilder = function (
    selector: string,
    baseUrl: string,
    attr?: string
) {
    let url = this.toString();
    attr = attr || "src";
    return `[${baseUrl}][${url}][${selector}][${attr}]`;
};

String.prototype.splitSearch = function (searchFor: string) {
    if (!this) return false;
    let str = this.toString().trim();
    if (str.empty()) return false;
    if (!searchFor || searchFor.empty()) return false;
    for (let s of searchFor.split(" ")) {
        if (!str.has(s) && !s.empty()) return false;
    }
    return true;
};

String.prototype.cleanHtml = function () {
    let str = this.toString();
    let html = IDOMParser.parse(`<div>${str}</div>`, {
        errorHandler: {
            error: (e: string) => { },
            warning: (e: string) => { },
            fatalError: console.error
        }

    }).documentElement.text();
    return html;
};

String.prototype.html = function () {
    let str = this.toString();
    let html = new Html(`<div>${str}</div>`, "");
    return html;
};

String.prototype.cleanText = function () {
    let str = this.toString();
    const doc = IDOMParser.parse(`<div>${str}</div>`);
    str = doc.documentElement
        .text()
        .replace(/\<\/( )?br>|\<br( )?(\/)?>/gim, "");
    const clean = (char: string) => {
        char.split("").forEach(c => {
            let reg = new RegExp(`(\\${c})\\1+`, "gmi");
            str = str.replace(reg, c);
        });
        return str;
    };

    return clean(`@#$_&-+()/*"':;!?~|•√π÷×§∆£¢€¥^°=%©®™✓[]{}<>,.`);
};

String.prototype.niceSentences = function (this: string) {
    let str = this.toString();
    str = str.replace(/<\/?(strong|i|b|span)\b[^<>]*>/gim, "");
    str = str.replace(/\b(mr|Mrs|Ms|Miss|dr|Mt|dr)((\s+)?(\.)(\s+)?)/gi, "$1.");
    return str;
}

String.prototype.normalizeHtml = function () {
    let str = this.toString().replace(/<\/?(strong|i|b|span|a)\b[^<>]*>/gim, "");
    const doc = IDOMParser.parse(`<div class="NormContainer">${str}</div>`, {
        errorHandler: {
            error: () => { },
            warning: () => { },
            fatalError: () => { }
        }
    });


    const norm = function (node: Node) {
        if (node.nodeValue && !node.nodeValue.empty() && (node.nodeType == 3 || (node.children.length <= 0 && node.nodeType == 1))) {
            let before = node.nodeValue;
            let nplDoc = nlp(before);
            nplDoc.normalize({
                whitespace: true,
                contractions: false
            });

            node.nodeValue = (node as any).data = nplDoc.out("text").trim();
        } else if (node.nodeValue && node.nodeValue.empty())
            node.nodeValue = (node as any).data = "";
        for (let cNode of node.children) {
            if (cNode)
                norm(cNode);
        }
    }

    norm(doc.documentElement);
    return doc.documentElement.innerHTML;

}

String.prototype.htmlArray = function (normalize?: boolean, useSmartSentences?: boolean, forAudio?: boolean, removeParagraf?: boolean) {

    let str = normalize ? this.toString().normalizeHtml() : this.toString().replace(/<\/?(strong|i|b|span)\b[^<>]*>/gim, "");
    // console.log(str)
    const doc = IDOMParser.parse(`<div>${str}</div>`, {
        errorHandler: {
            error: () => { },
            warning: () => { },
            fatalError: () => { }
        }
    });

    let text = doc.documentElement.text().replace(/[;]/g, ",");
    if (forAudio)
        text = text.replace(/["'`\]\)”’\[\(“‘\^\~]/gim, "");

    let txtArray = text.split(/\r\n|\r|\n/).filter(x => !x.empty());

    let result: string[] = [];
    for (let txt of txtArray) {
        let sentences = [txt.replace(/(\d)\s*\.\s*(\d)/g, "$1.$2").replace(/\b(mr|Mrs|Ms|Miss|dr|Mt)((\s+)?(\.)(\s+)?)/gi, "$1.")];
        if (useSmartSentences !== false) {
            sentences = sentences[0].split(/(?<=[.!?])\s+/g) // smart sentence split
                .map(x => x.trim())
                .filter(x => /[A-Za-z0-9]/.test(x));
        }
        result.push(...sentences)
    }
    if (forAudio) {
        let temp = [...result];
        result = [];

        for (let i = 0; i < temp.length; i++) {
            let txt = temp[i]?.trim();
            let next = temp[i + 1]?.trim();

            if (txt && next && txt.length <= 30) {
                if (!/[.?!]\s*$/.test(txt)) {
                    txt += ".";
                }
                txt = `${txt} ${next}`;
                i++;
            }

            if (txt) result.push(txt);
        }
    }

    return result.map(x => removeParagraf ? x : `<p>${x}</p>`);
};

String.prototype.htmlImagesSources = function () {
    let str = this.toString();
    const doc = IDOMParser.parse(`<div>${str}</div>`);
    let elems = [...doc.documentElement.querySelectorAll("img")];
    return elems.map(x => x.getAttribute("src")).filter(x => x && x.trim().length > 0);
};

String.prototype.sSpace = function (total?: number) {
    total = (1).sureValue(total);
    let str = new String(this || "").toString();
    while (total > 0) {
        str = " " + str;
        total--;
    }
    return str;
};

String.prototype.eSpace = function (total?: number) {
    total = (1).sureValue(total);
    let str = new String(this || "").toString();
    while (total > 0) {
        str += " ";
        total--;
    }
    return str;
};

String.prototype.safeSplit = function (c: string, index: number) {
    let ar = this.toString().split(c);
    if (index === -1) return (ar.lastOrDefault() ?? "") as string;
    return ar[index] ?? "";
};

String.prototype.css = function (id?: string) {
    let styleText = String(this).toString();
    return css_translator(styleText, CStyle);
};

String.prototype.imageUrlSize = function (size: string) {
    let url = this.toString();
    return url.replace(/\d+[x]\d+/gim, size);
};

String.prototype.count = function (nr: number) {
    let str = this.toString();
    return str.length >= nr;
};

String.prototype.has = function (selector: string) {
    if (!selector || selector.trim().length <= 0) return !(this.toString().empty());
    return (
        new String(this)
            .toLowerCase()
            .indexOf(selector.toString().toLowerCase()) !== -1
    );
};

String.prototype.empty = function () {
    let str = this.toString().trim();
    return str === null || str.match(/^ *$/) !== null;
};

const nativeTrimEnd = String.prototype.trimEnd;

String.prototype.trimEnd = function (...items) {
    // 1. Preserve exact native behavior when called with no arguments
    if (items.length === 0 && nativeTrimEnd) {
        return nativeTrimEnd.call(this);
    }

    // 2. Otherwise, trim your custom trailing characters/strings
    let str = this.trim().toString();
    items.forEach(x => {
        if (!x) return; // Prevent infinite loop if "" is passed
        while (str.endsWith(x)) {
            str = str.substring(0, str.length - x.length);
        }
    });

    return str;
};

String.prototype.trimStr = function (...items) {
    let str = this.toString().trim();
    items.forEach(x => {
        while (str.startsWith(x))
            str = str.substring(x.length);
    });

    return str;
};

String.prototype.query = function (item: any) {
    let url = this.toString();
    if (url.endsWith("/")) url = url.substring(0, url.length - 1);
    url.split("?")[1]?.split("&").forEach(pair => {
        if (!pair) return;
        const [k, v] = pair.split("=");
        if (k in item)
            url = url.replace(pair, "")
    });
    Object.keys(item).forEach(x => {
        let v = item[x];
        if (x.startsWith("$"))
            x = x.substring(2)
        if (!url.has("?")) url += "?";
        if (url.endsWith("&") || url.endsWith("&&") || url.endsWith("?"))
            url += `${x}=${v}`;
        else url += `&${x}=${v}`;

    });

    return url;
};

String.prototype.path = function (...relative: string[]) {
    let url = this.toString().trim();
    const isFile = (u) => fileTypes.some(ext => u.trimEnd("/").toLowerCase().endsWith(ext));
    relative
        .filter(x => x != undefined && x !== null && x.length > 0)
        .map(x => x.toString())
        .forEach(x => {
            if (!isFile(url)) {
                const xs = x.split("/").filter((a, i) => a.trim());
                if (url.trimEnd("/").safeSplit("/", -1) === xs[0])
                    x = xs.slice(1).join("/");

                url = `${url.trimEnd("/")}/${x.trimStr("/")}`;
            }
        });
    if (!url.endsWith("/")) url += "/";
    if (isFile(url)) url = url.trimEnd("/")
    return cleanPath(url)

};

String.prototype.join = function (this: string, ...relative: String[]) {
    let url = this.toString();

    relative
        .filter(x => x && x.has())
        .forEach(x => {
            if (
                !(
                    x.startsWith("http") ||
                    x.startsWith("https") ||
                    x.startsWith("www")
                )
            ) {
                if (x.startsWith("/")) x = x.trimStr("/");
                if (url.endsWith("/")) url = url.trimEnd("/")

                url = `${url}/${x}`;
            } else url = x as string;
        });

    return url;
}


//declare var global: typeof globalThis;

global.fileTypes = fileTypesExt;
global.methods = Methods;
global.tests = [];

global.test = (desc: string) => {
    let item = new TestRunner(desc);
    global.tests.push(item);
    return item;
}

global.buildState = StateBuilder;
global.useEffect = React.useEffect;
global.useState = React.useState;
global.useRef = React.useRef;
global.folderValidName = (name: string) => {
    return (name ?? Methods.newId()).replace(/([\(\)\,\.\+\-\:\<\>\_\-])/gim, "")
}

global.getFileInfoFromUrl = (url: string) => {
    if (url?.has(" header"))
        url = url.substring(0, url.indexOf(" header"))
    return url.trimEnd("/").split("/").pop() as string;
}

global.getFileInfo = (path: string, dir?: string) => {
    let item = {
        path,
        folders: [],
        folder: "",
        filePath: "",
    } as FileInfo;

    if (fileTypes.find(x => path.toLowerCase().endsWith(x.toLowerCase()))) {
        item.name = path.split("/").pop();
    }

    if (dir && item.name)
        item.filePath = path.replace(dir, "").trimStr("/");
    else item.filePath = item.name;

    if (item.name)
        path = path.split("/").skip(-1).join("/"); // execlude file

    if (dir)
        item.folder = path.replace(dir.split("/").skip(-1).join("/"), "")
    else item.folder = path;


    path.split("/").filter(x => !x.empty()).forEach(x => {
        let lastItem = item.folders.lastOrDefault() as string | undefined;
        let p = lastItem ? lastItem.path(x) : x;
        // p = dir ? dir.path(p) : p;
        if (!p.startsWith("/"))
            p = "/" + p;
        if (!item.folders.find(x => x == p))
            item.folders.push(p);
    });
    if (dir)
        item.folders = item.folders.filter(x => (dir.length < x.length))

    return item;
}


global.getFileName = (file: string, dir?: string) => {
    // its full path 
    if (file && file.trim().length > 0 && !fileTypes.find(x => file.has(x))
    ) {
        file += ".json";
    }
    if (file.startsWith("/") || file.startsWith("file")) return file.replace(/\/\/+/g, "/");

    if (dir && !file.trimStr("/").startsWith(dir.trimStr("/")))
        file = dir.path(file)

    return file.replace(/\/\/+/g, "/");
}

global.useFunc = useLocalMemo;
global.cleanPath = (url) => url?.replace(/^\/\/+/, "/").replace(/([a-z]+:\/\/)|\/\/+/gi, (match, protocol) => protocol || "/");
const GlobalContext = require("./GlobalContext").default;
global.context = GlobalContext;
global.htmlContext = HtmlContext;