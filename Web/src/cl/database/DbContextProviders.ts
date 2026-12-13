import { basename } from "path/posix";
import { DetaliItem, DetaliItemSettings, HttpClient, NovelReaderSettings } from "..";

function getType(p: any) {
    if (Array.isArray(p)) return 'array';
    else if (typeof p == 'string') return 'string';
    else if (p != null && typeof p == 'object') return 'object';
    else return 'other';
}

const cleanItem = (item: any) => {
    var res = item as any;
    if (Array.isArray(item)) {
        res = item.map(x => cleanItem(x))
    } else {
        const jsonItem = { ...item }
        delete jsonItem["__item"];
        delete jsonItem["__trigger"];

        for (var key in jsonItem) {
            if (getType(jsonItem[key]) === "object" || getType(jsonItem[key]) === "array")
                jsonItem[key] = cleanItem(jsonItem[key])
        }

        res = jsonItem;
    }

    return res;
}



const _Dev_ = false;
class DbContextProviders<T extends {}> {
    private __item: T;

    constructor(item: T) {
        this.__item = item;
        for (let key in this.__item) {
            let dbItem = HttpClient.descriptString(localStorage.getItem(key) as any);
            const $this = this;
            if (dbItem && dbItem !== null && !dbItem.isEmptyOrSpaces()) {
                if (typeof this.__item[key] === "object")
                    this.__item[key] = JSON.parse(dbItem);
                else if (typeof dbItem !== "string")
                    this.__item[key] = eval(dbItem);
                else this.__item[key] = dbItem as any;
            }
            let get = () => $this.__item[key];
            let set = (sItem: any) => {
                if (getType($this.__item[key]) !== "object" && getType($this.__item[key]) !== "array")
                    localStorage.setItem(key, !_Dev_ ? HttpClient.enscriptString(sItem) : sItem);
                else {
                    localStorage.setItem(key, !_Dev_ ? HttpClient.enscriptString(JSON.stringify(cleanItem(sItem))) : JSON.stringify(cleanItem(sItem)));
                }
                $this.__item[key] = sItem;
            }

            if (getType($this.__item[key]) === "object" && !Array.isArray($this.__item[key])) {
                $this.__item[key] = new PropertyBinder<any>(this.__item[key], () => set(($this as any)[key])) as any;
            } else if (getType($this.__item[key]) === "array" && Array.isArray($this.__item[key])) {
                $this.__item[key] = new ArrayBinder($this.__item[key] as any, () => set(($this as any)[key])) as any;
            }

            Object.defineProperty(this, key, {
                get: get,
                set: set
            });
        }
    }
}


export class ArrayBinder<T> extends Array<T>{
    private __trigger?: () => void;
    constructor(items?: T[], trigger?: () => void) {


        if (items !== undefined && trigger && items.map)
            super(...items.map(x => new PropertyBinder<T>(x, trigger)) as any);
        else super();
        if (trigger)
            this.__trigger = trigger;



        this.push = (...pitems: T[]) => {
            var res = 0;
            if (trigger)
                res = Array.prototype.push.apply(this, pitems.map(x => new PropertyBinder<T>(x, trigger)));
            this.__trigger?.();
            return res;
        }
    }

    removeAt(index: number) {
        if (this.length > index) {
            this.splice(index, 1);
            this.__trigger?.();
        }
    }
}

export class PropertyBinder<T extends {}>{
    private __item: T;
    private __trigger: () => void;

    constructor(item: T, trigger: () => void) {
        this.__item = item;
        this.__trigger = trigger;
        for (let key in this.__item) {
            let $this = this;
            let get = () => {
                return $this.__item[key];
            }

            let set = (sItem: any) => {
                $this.__item[key] = sItem;
                $this.__trigger();
            }

            var dItem = {} as any;
            if (getType(this.__item[key]) === "object" && !Array.isArray(this.__item[key])) {
                this.__item[key] = new PropertyBinder<any>(this.__item[key], () => set(($this as any)[key])) as any;
            } else if (getType($this.__item[key]) === "array" && Array.isArray(this.__item[key])) {
                this.__item[key] = new ArrayBinder(this.__item[key] as any, () => set(($this as any)[key])) as any;
            }

            dItem[key] = {
                get: get,
                set: set,
                enumerable: true,
            } as any
            Object.defineProperties(this, dItem);
        }
    }


}


export class IRepository {
    novelReaderSettings: NovelReaderSettings;
    selectedParser: string;
    favoritNovels: ArrayBinder<DetaliItemSettings>;

    constructor() {
        this.novelReaderSettings = NovelReaderSettings.default();
        this.selectedParser = "";
        this.favoritNovels = new ArrayBinder<DetaliItemSettings>();
    }
}
const Data = [] as any[];
export default () => {
    if (Data.length>0)
        return Data[0] as IRepository;
    const repository = new IRepository();
    Data.push((new DbContextProviders<IRepository>(repository) as any) as IRepository);
    return Data[0] as IRepository;
}
