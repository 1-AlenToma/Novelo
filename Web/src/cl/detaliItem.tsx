import chapter from "../cl/chapter";
import {NovelReviews} from './'
import DetaliItemType from "./DetaliItemType";
export default class detaliItem {
  public image: string;
  public title: string;
  public description: string;
  public novel: string;
  public chapters: chapter[];
  private orderPos: Boolean;
  public info: string | string[] | NovelReviews;
  public commentView?: string; // the is an iframe of comment or maybe a div
  public parserName: string;
  public detaliItemType?: DetaliItemType;
  constructor(
    image: string,
    title: string,
    description: string,
    novel: string,
    chapters: chapter[],
    info: string | string[] | NovelReviews,
    parserName: string,
    commentView?: string,
    detaliItemType?: DetaliItemType
  ) {
    this.image = image;
    this.title = title
    this.description = description;
    this.novel = novel;
    this.chapters = chapters;
    this.orderPos = true // default;
    if (!info || typeof info === "string")
      this.info = info
    else this.info = info;
    this.commentView = commentView;
    this.parserName = parserName;
    this.detaliItemType = detaliItemType ?? DetaliItemType.Novel;
  }


  public orderDesc(): chapter[] {
    if (this.orderPos)
      return this.chapters;
    return this.chapters.map(function (e) { return e; }).reverse();
  }
}
