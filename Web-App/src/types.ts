export type ChapterInfo = {
    name: string;
    url: string;
    parserName: string;
    content?: string; // only used in player
    empty?: boolean;
}

export type ParserType = "Novel" | "Manga" | "Anime" | "Unknown";
export type LangType = "" | "Sub" | "Dub" | "Raw";

export type LightInfo = ChapterInfo & {
    decription: string;
    image: string;
    info: string;
    isNew: boolean;
    langType: LangType;
    type: ParserType;
}