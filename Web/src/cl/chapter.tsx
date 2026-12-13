export default class chapter{
  public name: string;
  public chapterUrl : string;

  constructor(name?: string | null, chapterUrl?: string){
      this.name= name ?? "";
      this.chapterUrl = chapterUrl ?? "";
  }


}