import { GlobalContext } from "./DataContext"
declare global {
    var context: typeof GlobalContext;
}

//declare var global: typeof globalThis;

globalThis.context = GlobalContext