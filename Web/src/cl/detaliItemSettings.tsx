import TextReplacment from "./textReplacment";
import {ArrayBinder} from './database/DbContextProviders'
export enum DetaliItemType {
  Novel = "NOVEL",
  Managa = "MANGA"
}


/* javascript-obfuscator:disable */
export default class detaliItemSettings {
  public detaliItemType: DetaliItemType = DetaliItemType.Novel;
  public image: string;
  public title: string;
  public novel: string;
  public parserName: string;
  public chapterIndex: number;
  public isFavorit: Boolean;
  public textReplacment: ArrayBinder<TextReplacment>;
  constructor(
    image: string,
    title: string,
    novel: string,
    parserName: string,
    chapterIndex?: number,
    detaliItemType?: DetaliItemType,
    isFavorit?: Boolean
  ) {
    this.image = image;
    this.title = title;
    this.novel = novel;
    this.parserName = parserName;
    this.chapterIndex = chapterIndex ?? 0;
    this.isFavorit = isFavorit ?? false;
    this.detaliItemType = detaliItemType ?? this.detaliItemType;
    this.textReplacment = new ArrayBinder<TextReplacment>();
  }
}
