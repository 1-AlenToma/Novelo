import { HashRouter, Routes, Route, Link } from 'react-router';
import * as DataPages from "../pages"
import { useRef } from 'react';
const Pages: any = {
    Home: "/"
}

const independed = {

}
export const Header = () => {
    context.useHook("selectedPage");
    const _pages = useRef<any>({}).current;
    const getPage = (name: string) => {
        let tPages : any= {...independed, ...Pages}
        if (name in _pages)
            return _pages[name];
        const Page = (DataPages as any)[name];
        _pages[name] = <Route path={tPages[name]} element={<Page />} />
        return _pages[name];
    }
    return (
        <HashRouter>
            <nav className='header'>
                {
                    Object.keys(Pages).map((x, i) => (
                        <Link onClick={()=> context.selectedPage = x} to={Pages[x]} key={i}>Home</Link>
                    ))
                }
            </nav>
            <div className='center'>
                <Routes>
                    {getPage(context.selectedPage)}
                </Routes>
            </div>
        </HashRouter>
    );
}