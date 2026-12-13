import { DetaliItemType } from './DetaliItemType';

type ImageFunction = ()=> Promise<string>;
export class ImageHandler{
  parserURI: string;
  url: string;
  selector: string;
  attr?: string;
  
  constructor(parserURI:string, url: string, selector: string, attr?: string){
      this.parserURI = parserURI;
      this.url = url;
      this.selector = selector;
      this.attr = attr;
  }



}
export default class item {
  public image: string | ImageFunction | ImageHandler
  public title: string;
  public description: string;
  public novel: string;
  public parserName: string;
  public detaliItemType?: DetaliItemType;
  constructor(
    image: string | ImageFunction | ImageHandler,
    title: string,
    description: string,
    novel: string,
    parserName: string,
    detaliItemType?: DetaliItemType
  ) {
    this.image = image;
    this.title = title;
    this.description = description;
    this.novel = novel;
    this.parserName = parserName;
    this.detaliItemType = detaliItemType;
  }
}
