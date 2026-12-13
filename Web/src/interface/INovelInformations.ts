import { LightItem, NovelReviews } from "../cl";

export default interface INovelInformations{
    search:(name: string) => Promise<string>;
    getByAuthor: (url: string) => Promise<LightItem[]>;
    getDetaliItem:(novelName: string) => Promise<NovelReviews>;
}