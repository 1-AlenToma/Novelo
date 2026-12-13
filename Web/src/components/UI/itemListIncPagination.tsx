import * as React from 'react';
import { useEffect, useContext } from 'react';
import { v4 as uuidv4 } from 'uuid';
import useState from '@alentoma/usestate';
import ScrollBooster from 'scrollbooster';
import ScrollableDiv from '../scrollableDiv';
import '../../css/pagination.css'

export default ({ items, click, renderItem, className, endreached, children }: {children?: JSX.Element | JSX.Element[], endreached?: () => void, items: any[], click?: (item: any, index: number) => void, renderItem?: (item: any, index: number) => Element | JSX.Element | React.ReactNode, className?: string }) => {
    const state = useState({
        items: [] as any[],
        text: "",
        searchItems: [] as any[],
        page: 0,
        itemsPerPage: endreached ? 1000 : 100
    }, false)
    const scroll = React.useRef<ScrollBooster>();
    const timeout = React.useRef(undefined as any);

    useEffect(() => {
        loadData();
    }, []);



    useEffect(() => {
        loadData();
    }, [items]);

    const loadData = () => {
        if (endreached === undefined) {
            var p = state.page + 1;
            var data = items.slice((p - 1) * state.itemsPerPage, p * state.itemsPerPage);

            if (p <= 0)
                state.items = data;
            else state.items = [...state.items, ...data];

            state.page = p;
        } else state.items = items;
    }

    const render = (x: any, i: number, searchItem?: boolean) => {
        const onClick = click ? () => click(x, i) : undefined;
        return (
            <div onClick={onClick} key={i + "paginationItem"} className={(searchItem !== true ? "paginationItem" : "paginationSeachItem")}>
                {
                    renderItem ? renderItem(x, i) : x
                }
            </div>
        )
    }

    const onScroll = (e: any) => {
        clearTimeout(timeout.current)
        timeout.current = setTimeout(() => {
            var myDiv = e.target as HTMLDivElement
            if (myDiv.offsetHeight + myDiv.scrollTop >= myDiv.scrollHeight) {
                if (endreached === undefined)
                    loadData();
                else endreached();
            }
        }, 200);
    }

    if (state.items.length <= 0)
        return null;

    return (

        <div className={"pagination inItemPagination " + className} onScroll={onScroll}>
            {
                state.items.map((x, i) => (
                    render(x, i)
                ))
            }
            {children}
        </div>

    );
}