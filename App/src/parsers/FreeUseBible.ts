import {
    HttpHandler,
    Html,
    Value,
    ChapterInfo,
    LightInfo,
    DetailInfo,
    ParserDetail,
    SearchDetail,
    Parser
} from "../native";

export default class FreeUseBible extends Parser {
    private translationsCache: any[] = [];
    constructor() {
        super(
            "https://bible.helloao.org",
            "FreeUseBible",
            "/favicon.ico"
        );
        this.settings.searchEnabled = true;
        this.settings.genreMultiSelection = false;
        this.settings.searchCombination = [];
        this.minVersion = 161;
        this.infoGeneratorName = "none";
        this.http.baseHeader = {
            "Content-Type": "application/json",
        }
    }

    private async fetchJson(url: string) {
        // Using get_html as in your template; if your HttpHandler supports
        // this.http.get_json(url), you can replace these two lines with it.
        let res = await this.http.get_html(url, this.url);
        return res.json;
    }

    private async getEnglishTranslations() {
        if (this.translationsCache.length > 0) return this.translationsCache;

        let data = await this.fetchJson(
            this.url.join("api/available_translations.json")
        );
        this.translationsCache = (data.translations || []).filter(
            (t: any) => t.language === "eng"
        );
        return this.translationsCache;
    }

    async load() {
        this.settings.set("group", [
            Value.n().set("text", "All English Translations", "value", "all"),
            Value.n().set("text", "Popular (BSB, WEB, KJV, ASV)", "value", "popular")
        ]);
        return this.settings;
    }

    private getCoverUrl(t: any): string {
        const shortCode = (t.shortName || t.id || "BIBLE").toUpperCase();
        const label = encodeURIComponent(`HOLY BIBLE%5Cn${shortCode}`);
        return `https://placehold.co/129x192@3x/000000/FFF/png?text=${label}\n&font=lora`;
    }

    async search(options: SearchDetail) {

        let translations = await this.getEnglishTranslations();
        console.warn("beginSearch", options)
        let query = (options.text || "").toLowerCase().trim();

        let groupVal = options.group.has()
            ? options.group.lastOrDefault("value")
            : "all";

        if (groupVal === "popular") {
            const popularIds = ["BSB", "ENGWEBP", "ENGKJV", "ENGASV", "WEB", "KJV", "ASV"];
            translations = translations.filter(
                (t: any) =>
                    popularIds.includes(t.id.toUpperCase()) ||
                    popularIds.includes((t.shortName || "").toUpperCase())
            );
        }

        if (query.length > 0) {
            translations = translations.filter(
                (t: any) =>
                    (t.englishName || t.name || "").toLowerCase().includes(query) ||
                    (t.shortName || t.id || "").toLowerCase().includes(query)
            );
        }

        return translations.map((t: any) =>
            LightInfo.n()
                .set("name", `${t.englishName || t.name} (${t.shortName || t.id})`)
                .set("url", this.url.join(`api/${t.id}/books.json`))
                .set("image", this.getCoverUrl(t))
                .set("info", `${t.numberOfBooks} Books • ${t.totalNumberOfChapters} Chapters`)
                .set("decription", `Language: English | ID: ${t.id}`)
                .set("isNew", false)
                .set("parserName", this.name)
        );
    }

    async group(value: Value, page: number) {

        if (page > 1) return [];
        return await this.search(SearchDetail.n().set("group", [value], "page", page));

    }

    async getByAuthor(url: string) {
        return [];
    }

    async detail(url: string) {
        let data = await this.fetchJson(url);
        let trans = data.translation;
        let books = data.books || [];

        let item = DetailInfo.n();
        item
            .set("name", `${trans.englishName || trans.name} (${trans.shortName || trans.id})`)
            .set("url", url)
            .set("image", this.getCoverUrl(trans))
            .set(
                "decription",
                `${trans.englishName || trans.name}. Contains ${trans.numberOfBooks} books, ${trans.totalNumberOfChapters} chapters, and ${trans.totalNumberOfVerses} verses. Source: ${trans.website || "AO Lab Free Use Bible API"}`
            )
            .set("author", "AO Lab / Public Domain")
            .set("genre", ["Scripture", "English", trans.shortName || trans.id])
            .set("status", "Completed")
            .set("parserName", this.name)
            .set("groupChapterByName", true);

        let chapters: ChapterInfo[] = [];

        for (let book of books) {
            let bookName = book.commonName || book.name;
            let total = book.numberOfChapters || 1;

            for (let ch = 1; ch <= total; ch++) {
                // Using the .simple.json endpoint for clean, fast verse rendering
                let chapterUrl = this.url.join(`api/${trans.id}/${book.id}/${ch}.simple.json`);
                chapters.push(
                    ChapterInfo.n().set(
                        "name",
                        `${bookName} ${ch}`,
                        "url",
                        chapterUrl,
                        "parserName",
                        this.name
                    )
                );
            }
        }

        item.set("chapters", chapters);
        return item;
    }

    async chapter(url: string) {
        let data = await this.fetchJson(url);
        let bookName = data.book?.commonName || data.book?.name || "";
        let chapterNum = data.chapter?.number || "";
        let content = data.chapter?.content || [];

        let html = `<h2>${bookName} ${chapterNum}</h2><p>`;

        for (let item of content) {
            if (item.type === "heading") {
                html += `</p><h3>${item.text}</h3><p>`;
            } else if (item.type === "line_break") {
                html += `</p><p>`;
            } else if (item.type === "verse") {
                // Convert internal \n inside a verse (like verse 2) into a paragraph break
                let verseText = (item.text || "").replace(/\n/g, "</p><p>");
                //html += `<sup><b>${item.number}</b></sup> ${verseText} `;
                html += `{Bible_Vers_${item.number}} ${verseText} `;
            }
        }

        html += `</p>`;
        // Clean up any empty <p></p> tags created by consecutive breaks
        return html.replace(/<p>\s*<\/p>/g, "");
    }
}
