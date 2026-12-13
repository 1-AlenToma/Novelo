import * as React from 'react';
import {
    useEffect,
    useContext
} from 'react';
import {
    v4 as uuidv4
} from 'uuid';
import usestate from '@alentoma/usestate';

import "../../css/toggles.css"

export default ({ isOpened, handler, children, followPosition, className, position, onChange }: { onChange?: (visibility: boolean) => void, position?: "Right" | "Left", className?: string, isOpened?: boolean, followPosition?: boolean, handler: Element | JSX.Element, children: JSX.Element }) => {
    const state = usestate({
        element: null as any,
        isOpened: isOpened ?? false
    }, false);
    const cRef = React.useRef<HTMLElement>();
    const hRef = React.useRef<HTMLElement>();

    const windowChanged = (e: any) => {
        var target = e.target as Element;
        if (target.tagName.toString().indexOf("BODY") !== -1 || target.closest(".MuiModal-root") != null || target.classList.contains("toggler") || target.closest(".toggler") != null || target.classList.contains("tgItem") || target.closest(".tgItem") != null)
            return;

        state.isOpened = false;
    }

    const ajustPosition = () => {
        if (followPosition === true && cRef.current && hRef.current) {

            var cpos = cRef.current.parentElement?.getBoundingClientRect();
            var hpos = hRef.current.getBoundingClientRect();
            var chPos = cRef.current.children[0].getBoundingClientRect();
            if (cpos) {
                cRef.current.style.position = "fixed";
                if (position === undefined) {
                    cRef.current.style.left = (cpos.left + cpos.width) + "px";
                    cRef.current.style.top = (cpos.top + cpos.height) + "px";
                } else if (position == "Left") {
                    cRef.current.style.top = (hpos.top) + "px";
                    cRef.current.style.left = (cpos.left - (chPos.width)) + "px";
                }
            }

        }
    }

    const handlerClick = (e: any) => {
        var trg = e.target as HTMLElement;
        if (trg.classList.contains("toggler") || trg.closest(".toggler") != null)
            return;
        document.querySelectorAll(".toggler > input").forEach(x => {
            (x as HTMLInputElement).click();
        })
        state.isOpened = !state.isOpened;
        ajustPosition();
    }

    const loadHandler = () => {
        if (handler && (handler as any).style) // is html element
        {
            state.element = handler;
        } else {
            state.element = null;
        }
    }

    useEffect(() => {
        loadHandler();
    }, [handler])

    useEffect(() => {
        onChange?.(state.isOpened)
        if (state.isOpened) {
            ajustPosition();
        }
    }, [state.isOpened])

    useEffect(() => {
        state.isOpened = isOpened ?? false;
    }, [isOpened])

    useEffect(() => {
        if (state.element) {
            state.element.removeEventListner("click", handlerClick);
            state.element.addEventListner("click", handlerClick)
        }
    }, [state.element])


    useEffect(() => {
        const sizeChanged = ()=> {
            state.isOpened = false;
        }
        window.addEventListener("click", windowChanged);
        window.addEventListener("resize", sizeChanged);
        return () => {
            window.removeEventListener("click", windowChanged);
            state.element?.removeEventListner("click", handlerClick);
            window.removeEventListener('resize', sizeChanged);
        }
    },
        [])

    return (
        <>
            {
                !state.element ? (
                    <div className={'tgItem ' + (state.isOpened ? "selected" : "")} onClick={handlerClick} ref={(c) => hRef.current = c ?? undefined}>
                        {handler}
                    </div>
                ) : null
            }
            <div className={"toggler " + className}>
                <input type="checkbox" checked={state.isOpened} onClick={() => state.isOpened = false} onChange={() => { }} />
                <div ref={(c) => cRef.current = c ?? undefined}>
                    {children}
                </div>
            </div>
        </>
    )

}