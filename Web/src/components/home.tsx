import * as React from 'react';
import '../css/home.css'
import { useEffect, useContext, useLayoutEffect } from 'react';
import appContext from '../Context';
import { v4 as uuidv4 } from 'uuid';
import useState from '@alentoma/usestate';
import { LightItem, Section } from '../cl';
import Loader from './loader'
import ScrollableDiv from './scrollableDiv';
import Link from './UI/encryptedLink';
import ImageRendere from './UI/image';

const Sections = ({ section }: { section: Section }) => {

    const state = useState({
        data: [] as LightItem[],
        refResher: undefined as string | undefined,
        loading: true,
        currentPage: 0,
        hardLoading: false
    }, false)
    const context = useContext(appContext);
    const timer = React.useRef(undefined as any)

    const loadData = async () => {
        state.loading = true;
        var page = state.currentPage + 1;
        const sk = { ...section, parserName: context.currentParser.name };
        var nData = await context.currentParser.translateSection(sk, page);
        if (nData.length <= 0) {
            state.loading = false;
            if (page <= 1)
                state.data = [];
            return;
        }
        state.currentPage = page;
        if (page > 1)
            nData = [...state.data, ...nData];
        state.data = nData.filter(x => x.parserName == context.currentParser.name);
        state.loading = false;
        state.hardLoading = false;
    }

    useEffect(() => {
        state.refResher = uuidv4();
    }, [])


    useEffect(() => {
        loadData();
    }, [state.refResher])

    useLayoutEffect(() => {
        clearTimeout(timer.current)
        timer.current = setTimeout(async () => {
            state.data = [];
            state.loading = true;
            state.currentPage = 0;
            state.hardLoading = true;
            state.refResher = uuidv4();
        }, 200);
    }, [context.currentParser]);
    return (
        <div className='section' key={state.refResher}>

            <h2 className='title'>{section.text}</h2>
            {
                !state.hardLoading ? (

                    <ScrollableDiv>
                        {state.data.map((x, i) => (
                            <div className='product' key={x.title + i}>
                                <Link to={"/detail/"} args={[x.title]} title={x.title} encryptedArgs={[x.novel, x.parserName]}>
                                    <ImageRendere imageItem={x} />
                                </Link>

                                <Link to={"/detail/"} args={[x.title]} title={x.title} encryptedArgs={[x.novel, x.parserName]}>
                                    <p>{x.title}</p>
                                </Link>
                            </div>
                        ))}

                    </ScrollableDiv>
                ) : null}
            <Loader isLoading={state.loading} style={{ opacity: 0.1 }} />
        </div>
    )
}

export default () => {
    const context = useContext(appContext);
    return (

        <div className='products'>
            {
                context.currentParser.getSections().map((x, i) => (
                    <Sections key={(context.currentParser.displayName ?? "") + i} section={x} />
                ))
            }
        </div>
    )
}