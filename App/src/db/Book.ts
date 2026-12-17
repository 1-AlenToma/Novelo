import {
  IQueryResultItem
} from "react-native-ts-sqlite-orm";
import TableNames from "./TableNames";
import { public_m } from "../Methods";
import Chapter from "./Chapter";
import { DBInit } from "../Types"

class Book extends DBInit {
  url: string = "";
  name: string = "";
  parserName: "epub" | (string & {}) = "";
  inlineStyle: string = "";
  selectedChapterIndex: number = 0;
  lastReadDate?: Date;
  favorit: boolean = false;
  imageBase64: string = "";
  textReplacements: {
    edit: string;
    editWith: string;
    bgColor?: string;
    comments?: string;
  }[] = [] as any[];
  chapterSettings: IQueryResultItem<Chapter, TableNames>[];

  constructor() {
    super("Books");
  }

  isOnline() {
    if (this.parserName == "epub")
      return true;
    return context.parser.find(this.parserName) != undefined;
  }

  config() {
    return this.TableBuilder<Book>("Books")
      .column("name")
      .column("url").encrypt("novelo.enc")
      .column("imageBase64")
      .column("inlineStyle")
      .column("favorit").boolean
      .column("textReplacements").nullable.json
      .column("parserName")
      .column("lastReadDate").nullable.dateTime
      .column("selectedChapterIndex").number
      .hasMany<Chapter>("chapterSettings", "Chapters", "parent_Id")
      .objectPrototype(Book.prototype);
  }
}

public_m(Book);
export default Book;
