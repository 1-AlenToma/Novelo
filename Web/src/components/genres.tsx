
import * as React from 'react'
import { useContext, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import appContext from '../Context';
import useState from '@alentoma/usestate';
import EncryptedLink from './UI/encryptedLink';
import '../css/genres.css'
import ItemListIncPagination from './UI/itemListIncPagination';
import { Filter, LightItem } from '../cl';
import ImageRendere from './UI/image';
import Loader from './loader';
import { v4 as uuidv4 } from 'uuid';
export default () => {
    const params = useParams() as { genres: string | undefined };
    const state = useState({
        loading: true,
        genres: params.genres,
        status: undefined as string | undefined,
        language: undefined as string | undefined,
        sort: undefined as string | undefined,
        data: [] as LightItem[],
        page: 1,
        init: false,
        refresher: uuidv4(),
        stop: false
    }, false);
    const context = useContext(appContext);
    const navigate = useNavigate();

    const timeout = React.useRef(undefined as any);


    const load = async () => {
        if (state.page > 1 && state.stop)
            return;
        else state.stop = false;
        clearTimeout(timeout.current)
        state.loading = true;
        timeout.current = setTimeout(async () => {
            const page = state.page++;
            var filter = context.currentParser.defaultFilter();
            filter.active = state.status;
            filter.genres = state.genres ? [state.genres] : filter.genres;
            filter.sortType = state.sort;
            var data = (await context.currentParser.search(filter, page)).filter(x => !state.data.find(a => x.novel === a.novel));
            if (data.length > 0) {
                if (page > 1)
                    data = [...state.data, ...data];
                state.data = data;
            } else state.stop = true;
            state.loading = false;
            state.init = true;
        }, 100);
    }

    const refresh = () => {
        state.refresher = uuidv4();
    }

    context.addEvent("ScrollEnd", "genres", () => {
        if (!state.loading) {
            refresh();
        }
    });
    useEffect(() => {
        load();
        return () => context.removeEvent("ScrollEnd", "genres");
    }, [state.refresher])


    useEffect(() => {
        return () => context.removeEvent("ScrollEnd", "genres");
    }, [])

    useEffect(() => {
        if (!state.init)
            return;
        state.page = 0;
        refresh();
    }, [state.genres, state.language, state.sort, state.status])

    return (
        <div>
            <div className="genres">
                <h2 className='title'>Genre / Category</h2>
                <div>
                    {
                        context.currentParser.parserSearchSettings.genres?.values?.map(x => (
                            <button onClick={() => {
                                state.genres = x.value;
                            }} key={x.name} className={"btn " + (x.value == state.genres ? "selected" : "")}>{x.name}</button>
                        ))
                    }
                </div>
                {
                    (context.currentParser.parserSearchSettings.statuses?.values ?? []).length > 0 ? (
                        <>
                            <h2 className='title'>Status</h2>
                            <div>
                                {
                                    context.currentParser.parserSearchSettings.statuses?.values?.map(x => (
                                        <button key={x.name} onClick={() => state.status = x.value} className={"btn " + (x.value == state.status ? "selected" : "")}>{x.name}</button>
                                    ))

                                }
                            </div>
                        </>
                    ) : null
                }


                {
                    (context.currentParser.parserSearchSettings.languages?.values ?? []).length > 0 ? (
                        <>
                            <h2 className='title'>Language</h2>
                            <div>
                                {
                                    context.currentParser.parserSearchSettings.languages?.values?.map(x => (
                                        <a key={x.name} onClick={() => state.language = x.value} className={"btn " + (x.value == state.language ? "selected" : "")}>{x.name}</a>
                                    ))

                                }
                            </div>
                        </>
                    ) : null
                }

                {
                    (context.currentParser.parserSearchSettings.sortTypes?.values ?? []).length > 0 ? (
                        <>
                            <h2 className='title'>Sort</h2>
                            <div>
                                {
                                    context.currentParser.parserSearchSettings.sortTypes?.values?.map(x => (
                                        <button key={x.name} onClick={() => {
                                            if (!context.currentParser.parserSearchSettings.multiSelection)
                                                state.genres = undefined;
                                            state.sort = x.value
                                        }} className={"btn " + (x.value == state.sort ? "selected" : "")}>{x.name}</button>
                                    ))

                                }
                            </div>
                        </>
                    ) : null
                }

                <Loader isLoading={state.loading} />


                <ItemListIncPagination className='products' endreached={() => {
                    load();
                }} items={state.data} renderItem={(x, i) => (
                    <div className='product' key={x.novel}>
                        <EncryptedLink to={"/detail/"} args={[x.title]} encryptedArgs={[x.novel,x.parserName]}>
                            <ImageRendere imageItem={x} />
                        </EncryptedLink>

                        <EncryptedLink to={"/detail/"} args={[x.title]} encryptedArgs={[x.novel, x.parserName]}>
                            <p>{x.title}</p>
                        </EncryptedLink>
                    </div>
                )} />


            </div>
        </div>
    )
}