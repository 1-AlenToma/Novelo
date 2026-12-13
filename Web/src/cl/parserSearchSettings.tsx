export class labelValue {
  public name: string;
  public value: any | null;
  constructor(name: string, value?: any | undefined | null) {
    this.name = name;
    if (value !== undefined) this.value = value;
    else this.value = this.name;
  }
}

export class labelValueCollection {
  public values?: labelValue[];
  public multiSelection: Boolean;
  constructor() {
    this.multiSelection = false;
  }
}

export default class parserSearchSettings {
  public genres?: labelValueCollection;

  public languages?: labelValueCollection;

  public sortTypes?: labelValueCollection;

  public statuses?: labelValueCollection;

  public multiSelection?: Boolean; 
}
