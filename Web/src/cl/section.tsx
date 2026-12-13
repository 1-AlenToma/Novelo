import {Filter} from './'
export default class section {
    public name: string;
    public identifier: "Search" | "Latest";
    public mandatory?: boolean;
    public filter?:Filter;
    public text: string;
    constructor(name: string,text:string, identifier: "Search" | "Latest", mandatory?: boolean, filter?: Filter) {
        this.name = name;
        this.identifier = identifier;
        this.mandatory = mandatory;
        this.filter= filter;
        this.text = text;
    }
}