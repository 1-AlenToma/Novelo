export default class filter {

    public active?: any; // null:any, false:completed, true: ongoing

    public genres: any[];

    public language: string;// Any, chinese, korean

    public sortType: any; // name, chapters, new, rating

    public count: number; // this should be included all time default should be 100

    public title?: string; // this is a search parameters

    constructor(genres?: any[], sortType?: any, language?: string, active?: any, count?: number) {
        this.genres = genres ?? [];
        this.language = language ?? "";
        this.sortType = sortType ?? "";
        this.count = count ?? 100;
        this.active = active;
        this.title = "";
    }
}