import Parser, { IAPItemDetails } from '../interface/parser';
import {
    Chapter,
    DetaliItem,
    LightItem,
    ParserSearchSettings,
    Filter,
    labelValue,
    DetaliItemType,
    Section,
    NovelReviews,
    HttpClient,
    client
} from './';
import INovelInformations from '../interface/INovelInformations'
import lang from '../languages/ISOLANG.json'
import { parseHtml } from 'node-html-scraper'
import { ImageHandler } from './lightItem';
import { Base64 } from 'js-base64';
import { memoizeAsync, Cache, memoize } from 'utils-decorators';
import { Boxnovel, Zinnovel, Novelhall, AllNovel, Comrademao, KolNovel, LightNovelPub, ManganElo, MtlNovel, NovelFull, NovelInformations, NovelOnlineFull, ReadLightNovel, ReadNovelfull, RoyalRoad, ScribbleHub, TapRead, Wuxiaworld, Wuxiaworld_Site } from '../parser';
import wnmtl from '../parser/wnmtl';




export interface IOnlineParser extends Parser {
    NovelInformations: INovelInformations;
}

export default class OnlineParser implements IOnlineParser {
    public id: string = "1.lightnovelpub";
    public name: string = "";
    public parserLanguage: string = "";
    public url: string = "";
    public panination: Boolean = false;
    public searchPagination: Boolean = false;
    public icon: string = "";
    public parserSearchSettings: ParserSearchSettings = new ParserSearchSettings();
    public detaliItemType = DetaliItemType.Novel;
    public itemDetails?: IAPItemDetails;
    public script?: string;
    public state: "ready" | "failed" | "loading" = "loading";
    private currentParser: any;
    private onlineDefaultFilter?: Filter;
    private onlineSections?: Section[];
    public imageManagerIdentifier = "ImageHandler"

    public BACKGROUND_FETCH_TASK: string;
    public displayName?: string;
    public NovelInformations: INovelInformations;

    constructor(parser?: Parser, novelInformations?: INovelInformations) {
        if (parser) {
            this.currentParser = parser;
            this.url = parser.url;
            this.id = parser.id;
            this.parserLanguage = parser.parserLanguage;
            this.name = parser.name;
            this.panination = parser.panination;
            this.searchPagination = parser.searchPagination;
            this.icon = parser.icon;
            this.parserSearchSettings = parser.parserSearchSettings;
            this.detaliItemType = parser.detaliItemType;
            this.onlineDefaultFilter = parser.defaultFilter();
            this.onlineSections = parser.getSections();
            this.state = "ready";
            this.BACKGROUND_FETCH_TASK = 'background-download-fetch' + parser.name;
            this.displayName = parser.displayName ?? parser.name;
            (parser as any).parser = this;
            this.NovelInformations = novelInformations ?? {} as INovelInformations;
        } else {
            this.BACKGROUND_FETCH_TASK = "background-download-fetch"
            this.NovelInformations = {} as any;
        }
    }
    @memoizeAsync({
        expirationTimeMs: 1000 * 60 * 60
    })
    static async getParserAsync(onPrgress?: (item: { parserName: string, progress: number }) => Promise<void>) {
        try {
            var url = `https://raw.githubusercontent.com/AlenToma/NovelManager-public/master/parsers-container/1.1.0/package.pkg`;
            var incParsers = [] as { file: string, debugOnly: boolean }[];
            var plugins = [] as any[];
            var pkg = (await HttpClient.GetText(url)) ?? "";
            pkg = pkg.replace(/MDAyMjU0NjU3ODk3NjU0NjU0YXNkNjU0NjU0OTg3OWE4ZDU2NDZhN3NkOTg3YTU0ZDU0MTMyMTM0YTk2c2Q4Nzk4YXM3ZDYzNTQxNjU0YXNkNjU0/gi, "");
            const findSettings = (p?: Parser) => {
                if (p?.displayName !== undefined && incParsers.find(x => x.file === p?.displayName))
                    return incParsers.find(x => x.file === p?.displayName)
                return incParsers.find(x => x.file === p?.name);
            }

            const evalParser = (txt: string) => {
                try {
                    return eval(txt)(Section, Chapter, HttpClient, DetaliItem, LightItem, ParserSearchSettings, Filter, labelValue, DetaliItemType, NovelReviews, client, ImageHandler, parseHtml, plugins);
                } catch (e) {
                    return undefined;
                }
            }


            var pkgText = pkg.split(/&/g).filter(x => !x.isEmptyOrSpaces());
            if (pkgText.length <= 0)
                throw "Go to local parsers";

            incParsers = evalParser(Base64.decode(pkgText[0]))?.data;

            const loadPlugins = () => {
                scripts.filter(x => x.indexOf("--plugin--") != -1).forEach(x => {
                    var item = evalParser(x);
                    if (item)
                        plugins.push(item);
                })
            }
            var scripts = pkgText.map(x => Base64.decode(x));
            loadPlugins(); // load all plugins

            var novelInformation = {} as INovelInformations;
            var parserText = await scripts.asyncForeachWithReturn(async p => {
                var parser = evalParser(p);
                if (!parser)
                    return undefined;
                if (parser.name == "includedParsers") {
                    console.log("includedParsers")
                    return undefined;
                }

                if (parser.type === "--plugin--") {
                    console.log("ignore plugins")
                    return undefined;
                }


                if (parser.root != undefined) {
                    novelInformation = parser;
                    console.log("Found novelInformtion");
                    return undefined;
                }

                if (!parser.id)
                    return undefined;
                var settings = findSettings(parser);
                if (!settings || (settings.debugOnly))
                    return undefined;

                return parser;
            });
            var parsers = [] as OnlineParser[];
            console.log("Reading Packages")


            if (parserText.length <= 0)
                throw "Go to local parsers";
            for (var parser of parserText) {
                parsers.push(new OnlineParser(parser, novelInformation));
                await onPrgress?.({ parserName: parser.displayName ?? parser.name, progress: (parsers.length / parserText.length) });
            }

            return parsers.sort((a, b) => {
                var pr = incParsers.filter(x => parsers.find(i => i.displayName == x.file || i.name == x.file));
                return pr.findIndex(x => x.file == a.name || x.file == a.displayName) - pr.findIndex(x => x.file == b.name || x.file == b.displayName);
            });
        } catch (e) {
            console.log(e);
            return [] as IOnlineParser[];
        }
    }


    static getParser() {
        var plugins = [] as any[];
        const load = (fn: Function) => {
            return fn(Section, Chapter, HttpClient, DetaliItem, LightItem, ParserSearchSettings, Filter, labelValue, DetaliItemType, NovelReviews, client, ImageHandler, parseHtml, plugins)
        }

        var novelInformation = NovelInformations(Section, Chapter, HttpClient, DetaliItem, LightItem, ParserSearchSettings, Filter, labelValue, DetaliItemType, NovelReviews, client, ImageHandler, parseHtml, plugins) as INovelInformations;
        return [
            load(ReadNovelfull),
            load(wnmtl),
            //  load(Wuxiaworld),
            //load(ManganElo),
            load(NovelFull),
            load(AllNovel),
            load(Boxnovel),
            // load(Comrademao),
            // load(LightNovelPub),
            load(NovelOnlineFull),
            // load(ReadLightNovel),
            // load(RoyalRoad),
            load(ScribbleHub),
            // load(Zinnovel),
            // load(TapRead),
            // load(MtlNovel),
            // load(KolNovel),
            // load(Wuxiaworld_Site),
            // load(Novelhall)
        ].map(x => {
            return new OnlineParser(x as Parser, novelInformation);
        });
    }


    async loadSettings() {
        var p = this.currentParser as Parser;
        if (p.loadSettings)
            await p.loadSettings();
    }

    getLanguageName() {
        var lng = this.currentParser?.parserLanguage ? (lang as any)[this.currentParser?.parserLanguage] : undefined;
        return lng?.name ?? "";
    }

    defaultFilter() {
        return Object.assign(new Filter(), this.onlineDefaultFilter);
    };


    getSections = (keys?: string[]) => {
        var sections = (this.onlineSections ?? [
            new Section("latest", "Latest Update", "Latest", true)
        ]).map(x => Object.assign(new Section("latest", "Latest Update", "Latest"), x))

        return sections.filter(x => !keys || keys.includes(x.name));
    }

    // @memoizeAsync({expirationTimeMs: 1000 * 60 * 60})
    async translateSection(section: Section, page: number) {
        if (section.identifier == "Latest")
            return await this.latest(page);
        else
            return await this.search(section.filter ?? this.defaultFilter(), page);
    }


    jq(el?: any) {
        return parseHtml(el, this.url);
    }

    async search(filter: Filter, page: number): Promise<LightItem[]> {
        var fil = filter as any;
        var f = new Filter() as any;
        if (Object.keys(f).filter(x => fil[x] !== f[x]).length <= 0)
            return [];
        return await this.currentParser.search(filter, page);
    }

    async getNovel(novelUrl: string): Promise<DetaliItem> {
        try {
            return await this.currentParser.getNovel(novelUrl);
        } catch (error) {
            console.log(error)
        }
        return {} as DetaliItem
    }

    async latest(page: number): Promise<LightItem[]> {
        return this.currentParser.latest(page);
    }

    async getChapter(url: string): Promise<string | string[]> {
        return await this.currentParser.getChapter(url);
    }

    delay = (ms: number) => {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    renderCounterCalls(counter: number, url: string) {
        var promises = []
        var resCounter = counter;
        for (var i = counter; i < (counter + 10); i++) {
            resCounter++;
            var uurl = url.replace("{page}", i.toString());
            promises.push(HttpClient.getHtml(uurl));
        }
        return { promises, page: resCounter };
    }


    validateChapters(chapterIn: any, chapterOut: any) {
        var res = false;
        Object.keys(chapterIn).forEach(x => {
            if (!chapterOut[x]) {
                chapterOut[x] = chapterIn[x];
                res = true;
            }
        });
        return res;
    }
}



