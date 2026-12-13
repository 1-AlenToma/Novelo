import {useContext, createContext} from 'react'
import { IOnlineParser } from './cl/onlineParserTranslator';
import ILanguage from './interface/language';
import { NovelReaderSettings } from './cl';
import { IRepository } from './cl/database/DbContextProviders';
export type Events = "ScrollEnd" | "ScrollStart" | "WindowClick" | "SelectionChange"


export interface IContext{
    currentParser: IOnlineParser;
    setCookies:<T>(name: string, value: T) => T;
    getCookies:<T>(name: string) => T | undefined;
    parsers:IOnlineParser[];
    changeParser:(name: string)=> Promise<boolean>;
    isMobile:boolean,
    windowSize:{width:number, height: number},
    currentLanguage: ILanguage,
    addEvent:(event: Events,id: string, fn: Function)=> void,
    removeEvent: (event:Events, id: string)=> void,
    scrollTo:(y:number, x:number)=> void;
    repository: IRepository,
    alert:(text: string)=> void,
    share:(url: string) => void
}

const appContext = createContext({} as IContext);

export default appContext;