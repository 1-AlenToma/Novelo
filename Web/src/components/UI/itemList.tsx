import * as React from 'react';
import { FaSearch, FaBars, FaInfo } from 'react-icons/fa';
import { useEffect, useContext } from 'react';
import { v4 as uuidv4 } from 'uuid';
import useState from '@alentoma/usestate';
import ReactPaginate from 'react-paginate';
import FloatingMenu from './floatingMenu';


export default ({ searchKey, items, itemsPerPage, click, renderItem, className }: { searchKey?: string, items: any[], itemsPerPage?: number, click?: (item: any, index: number) => void, renderItem?: (item: any) => JSX.Element, className?: string }) => {
    const state = useState({
        pageCount: 0,
        itemOffset: 0,
        items: [] as any[],
        itemsPerPage: itemsPerPage ?? 100,
        text: "",
        searchItems: [] as any[]
    })


    useEffect(() => {
        // Fetch items from another resources.
        const endOffset = state.itemOffset + (state.itemsPerPage);
        var dt = items.slice(state.itemOffset, endOffset);
        state.items = dt;
        state.pageCount = Math.ceil(items.length / (state.itemsPerPage));
    }, [state.itemOffset, itemsPerPage]);


    useEffect(() => {
        if (searchKey && state.text.length > 0)
            state.searchItems = state.items.filter(x => x[searchKey].toLowerCase().indexOf(state.text.toLowerCase()) !== -1)
        else state.searchItems = [];
    }, [state.text]);

    // Invoke when user click to request another page.
    const handlePageClick = (event: any) => {
        const newOffset = (event.selected * state.itemsPerPage) % items.length;
        state.itemOffset = newOffset;
    };

    const render = (x: any, i: number, searchItem?: boolean) => {
        return (
            <div onClick={() => click?.(x, i)} key={uuidv4()} className={(searchItem !== true ? "paginationItem" : "paginationSeachItem")}>
                {
                    renderItem ? renderItem(x) : x
                }
            </div>
        )
    }

    return (
        <>
            <ReactPaginate
                className='pagination'
                breakLabel="..."
                nextLabel="next >"
                onPageChange={handlePageClick}
                pageRangeDisplayed={5}
                pageCount={state.pageCount}
                previousLabel="< previous"
            />

            <div className='paginationItemContainer'>
                {searchKey ? (
                    <div className='search'>
                        <div>

                            <FloatingMenu value={state.text} options={{ placeholder: 'Search here' }} type='INPUT' onchange={(str) => state.text = str} onSelect={(index) => {
                                if (state.searchItems.length > index)
                                    click?.(state.searchItems[index], index);
                            }}>
                                {
                                    state.searchItems.map((x, i) => (render(x, i, true)))
                                }
                            </FloatingMenu>
                            <FaSearch className='tr' name="search" size={21} color='gray' />
                        </div>

                    </div>
                ) : null}
                {
                    state.items.map((x, i) => (
                        render(x, i)
                    ))
                }
            </div>
        </>
    );
}