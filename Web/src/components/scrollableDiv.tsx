import * as React from 'react'
import ScrollBooster from 'scrollbooster';
import usestate from '@alentoma/usestate';
import appContext from '../Context';
import { useEffect, useContext } from 'react';

export default ({ showScroll, endreached, onScoll, textSelection, children, className, direction, style, refernce }:
    { showScroll?: boolean, endreached?: () => void, onScoll?: (scroll: ScrollBooster) => void, refernce?: React.MutableRefObject<HTMLElement | undefined>, style?: React.CSSProperties, textSelection?: boolean, children?: JSX.Element | JSX.Element[] | React.ReactNode[], className?: string, direction?: "horizontal" | "vertical" | "all" }) => {
    const divRef = React.useRef<HTMLElement>();
    const context = useContext(appContext);
    const scrollTimeout = React.useRef<any>();
    const viewTimeout = React.useRef<any>();
    const state = usestate({
        scroll: undefined as ScrollBooster | undefined
    }, false)

    const mouseOver = (e: Event) => {
        if (divRef.current)
            hasScroll(divRef.current);
    }


    React.useEffect(() => {
        clearTimeout(viewTimeout.current);
        viewTimeout.current = setTimeout(() => {
            if (divRef.current) {

                hasScroll(divRef.current);
                // (divRef.current.children[0] as HTMLElement).style.display = "flex"
                const scroll = new ScrollBooster({
                    viewport: divRef.current,
                    content: divRef.current.children[0] as HTMLElement,
                    scrollMode: "native",
                    direction: direction ?? 'horizontal',
                    emulateScroll: true,
                    bounce: false,

                    inputsFocus: true,
                    onUpdate: (scrollState) => {
                        //  endReached(scrollState.position)
                    }
                });

                if (onScoll)
                    onScoll(scroll)
                state.scroll = scroll;



            }
        }, 1000);
        return () => {
            state.scroll?.destroy();
        }
    }, [divRef.current])

    useEffect(() => {
        if (divRef.current) {
            hasScroll(divRef.current);
            if (state.scroll)
                state.scroll.updateMetrics();
            divRef.current.onmouseover = mouseOver;
        }
    }, [state.scroll])

    const resize = () => {
        if (state.scroll)
            state.scroll.updateMetrics();
    }

    useEffect(() => {
        if (state.scroll)
            state.scroll.updateMetrics();
    })

    useEffect(() => {
        window.addEventListener("resize", resize);
        return () => window.removeEventListener("resize", resize);
    }, [])

    useEffect(() => {
        if (divRef.current) {
            hasScroll(divRef.current);
        }
    }, [context.isMobile])

    useEffect(() => {
        resize();
    }, [children])



    const hasScroll = (div: HTMLElement) => {
        var hasHorizontalScrollbar = div.scrollWidth > div.clientWidth;
        var hasVerticalScrollbar = div.scrollHeight > div.clientHeight;
        if (!showScroll) {
            div.style.overflow = "hidden";
            div.style.overflowY = "hidden";
            div.style.overflowX = "hidden";
        }
        if (hasHorizontalScrollbar || hasVerticalScrollbar) {
            div.style.cursor = context.isMobile ? "grab" : "move";
        } else {
            div.style.cursor = "default";
            if (showScroll) {
                if (direction == "all")
                    div.style.overflow = "auto";
                else if (direction === "horizontal")
                    div.style.overflowY = "auto";
                else
                    div.style.overflowX = "auto";

            }

        }
    }

    const endReached = ({ x, y }: { y: number, x: number }) => {
        clearTimeout(scrollTimeout.current);
        scrollTimeout.current = setTimeout(() => {
            var $elem = divRef.current

            if ($elem && (x > 0 || y > 0)) {
                var newScrollLeft = x,
                    newScrollTop = y,
                    width = $elem.parentElement?.offsetWidth ?? 0,
                    height = $elem.parentElement?.offsetHeight ?? 0,
                    scrollHeight = $elem.scrollHeight,
                    scrollWidth = $elem.scrollWidth;
                var offset = 10;
                if (direction === "horizontal" && ((scrollWidth - newScrollLeft - width) - offset <= 10)) {
                    console.log("EndReached")
                    endreached?.();

                } else if (direction === "vertical" && ((scrollHeight - newScrollTop - height) - offset <= 10)) {
                    console.log("EndReached")
                    endreached?.();
                }
            }
        }, 400);
    }

    return (
        <section className={"horView " + className} style={style} onScroll={(e) => {
            const target = e.target as HTMLSelectElement;
            endReached({ y: target.scrollTop, x: target.scrollLeft })
        }} ref={(c) => {
            divRef.current = c ?? undefined
            if (c && refernce)
                refernce.current = c;
        }}>
            <div>
                {children}
            </div>
        </section>
    )
}