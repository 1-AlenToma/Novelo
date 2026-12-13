import * as React from 'react'
import {
    Routes,
    Route,
} from 'react-router-dom';

import Home from './home';
import Detail from './detail';
import Chapter from './chapter';
import Genres from './genres';
import Library from './library'
import AdvancedSearch from './advancedSearch';
export default (props: any) => {
    return (
        <Routes>
            <Route path='/' element={< Home />}></Route>
            <Route path={`/detail/:id/:novel/:parserName`} element={<Detail />} />
            <Route path={`/detail/:id/:novel/:parserName/:selectedIndex`} element={<Detail />} />
            <Route path={`/chapter/:id/:chapterUrl/:novel/:parserName`} element={<Chapter />} />
            <Route path={`/genres/:genres`} element={<Genres />} />
            <Route path={`/library`} element={<Library />} />
            <Route path={`/advancedSearch`} element={<AdvancedSearch />} />
            <Route path={`/advancedSearch/:q`} element={<AdvancedSearch />} />
        </Routes>
    )
}