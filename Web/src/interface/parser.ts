import { LightItem, DetaliItem, Filter, ParserSearchSettings, DetaliItemType, Section } from '../cl'
export interface IAPItemDetails {
    description: string;
    price: string;
    priceAmountMicros: number;
    priceCurrencyCode: string;
    productId: string;
    title: string;
    type: IAPItemType;
    subscriptionPeriod?: string;
}

export declare enum IAPItemType {
    PURCHASE = 0,
    SUBSCRIPTION = 1
}

export default interface parser {
    panination: Boolean,
    name: string,
    url: string,
    searchPagination: Boolean,
    getNovel: (novelUrl: string) => Promise<DetaliItem>,
    getChapter: (url: string) => Promise<string | string[]>,
    latest: (page: number) => Promise<LightItem[]>,
    search: (filter: Filter, page: number) => Promise<LightItem[]>,
    icon: string,
    parserSearchSettings: ParserSearchSettings;
    defaultFilter: () => Filter;
    detaliItemType: DetaliItemType;
    parserLanguage: string; // example en, ar etc,
    itemDetails?: IAPItemDetails;
    id: string;
    getSections:(keys?:string[])=> Section[];
    translateSection:(section: Section, page: number) => Promise<LightItem[]>;
    getLanguageName?:()=> string;
    loadSettings?: ()=> Promise<void>,
    displayName?: string;
}


