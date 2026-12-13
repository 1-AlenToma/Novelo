import * as React from 'react'
import usestate from '@alentoma/usestate';
import '../../css/floatingMenu.css'


export default ({ type, children, onSelect, onchange, value, options, relativeTo }: {relativeTo?: "Parent" | "Element", type?: "INPUT" | "Button", value: string, onchange?: (text: string) => void, onSelect: (x: number) => void, children?: JSX.Element[], options?: any }) => {
    const state = usestate({
        show: false,
        activeClass: ""
    }, false)
    const ref = React.useRef<HTMLDivElement>();
    const header = React.useRef<HTMLElement>();

    React.useEffect(() => {
        setPos();
        state.activeClass = state.show ? "active" : ""
    }, [ref.current, children, state.show])




    React.useEffect(() => {
        const onWindowChange = (e: Event) => {
            state.show = false;
        }

        const click = (e: any) => {
            var target = e.target as HTMLElement;
            if (target.tagName.toString().indexOf("BODY") != -1 || target.classList.contains("floatingMenu") || target.closest(".floatingMenu") != null || target.classList.contains("floatingInput"))
                return;

            state.show = false;
        }

        window.addEventListener("resize", onWindowChange);
        window.addEventListener("click", click);


        return () => {
            window.removeEventListener("resize", onWindowChange);
            window.removeEventListener("click", onWindowChange);
        }
    }, []);

    const keyDownn = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (!children || children.length <= 0 || !ref.current)
            return;
        var ui = ref.current;
        var selectedIndex = -1;
        const key = e.key as "ArrowDown" | "ArrowUp" | "Escape" | "Enter";
        var items = ui.querySelectorAll(".floatingItem");
        items.forEach((x, i) => {
            if (x.classList.contains("selected"))
                selectedIndex = i;
        });

        const clearSelection = () => {
            ui.querySelectorAll(".selected").forEach(x => x.classList.remove("selected"));
            items = ui.querySelectorAll(".floatingItem");
        }

        const addClass = (index: number) => {
            var item = undefined as Element | undefined;
            ui.querySelectorAll(".floatingItem").forEach((x, i) => {
                if (index == i) {
                    x.classList.add("selected");
                    item = x;
                }
                else x.classList.remove("selected")
            })

            return item;
        }



        if (key === "ArrowDown" || key === "ArrowUp") {
            clearSelection();
            state.show = true;
            var el = undefined as Element | undefined;
            if (key === "ArrowDown") {
                if (selectedIndex < 0 || selectedIndex >= items.length - 1) {
                    el = addClass(0);
                }
                else {
                    el = addClass(selectedIndex + 1)
                }
            } else if (key === "ArrowUp") {
                if (selectedIndex <= 0 || selectedIndex >= items.length - 1) {
                    el = addClass(items.length - 1)
                }
                else {
                    el = addClass(selectedIndex - 1);
                }
            }

            el?.scrollIntoView();
        } else if (key === "Enter") {
            onSelect(selectedIndex);     
            state.show = false;     
        } else if (key === "Escape") state.show = false;

    }

    const setPos = () => {
        try {
            setTimeout(() => {
              
                if (header.current && ref.current) {
                    var dis =   ref.current.style.display;
                    var element = header.current;
                    var elPos = element.getBoundingClientRect();
                    var p = relativeTo == "Element" ? ref.current.getBoundingClientRect() : (element.parentElement?.getBoundingClientRect() ?? ref.current.getBoundingClientRect());
                    ref.current.style.position = "fixed";
                    ref.current.style.top = (elPos.top + elPos.height) + "px";
                    ref.current.style.left = (elPos.right - p.width - (p.width - elPos.width) - 8) + "px";
                    ref.current.style.display = "block";
                    ref.current.style.width = elPos.width + "px";
                    
                    if (p.left + p.width > window.outerWidth) {
                       ref.current.style.left = (window.outerWidth - p.width - 20) + "px";
                    }

                    if (dis !== "block")
                      setPos();
                }
            }, 100);
        } catch (e) {
            console.log(e);
        }
    }



    var op = Object.assign({}, options);
    return (
        <>

            <input onKeyDown={keyDownn} onFocus={() => {
                state.show = true;
            }} ref={x => {
                if (x)
                    header.current = x;
            }} type="search" className='floatingInput' onChange={(e) => {
                onchange?.(e.target.value);
                state.show = true;
            }} value={value} {...op} />
            {
                children && children.length > 0 && state.show ? (
                    <div ref={(c) => {
                        if (c !== null && c) {
                            ref.current = c;
                             setPos();
                        }
                    }} className={"floatingMenu " + state.activeClass} >
                        {
                            children.map((x, i) => (
                                <a className='floatingItem' onClick={() => {
                                  
                                    onSelect(i);
                                    state.show = false;
                                }} onMouseOver={(e) => {
                                    var el = e.target as HTMLElement | null;
                                    if (el && !el.classList.contains("floatingItem"))
                                        el = el.closest(".floatingItem")
                                    if (el)
                                        el.classList.add("selected")
                                }} onMouseOut={(e) => {
                                    var el = e.target as HTMLElement | null;
                                    if (el && !el.classList.contains("floatingItem"))
                                        el = el.closest(".floatingItem")
                                    if (el)
                                        el.classList.remove("selected")
                                }}>
                                    {x}
                                </a>
                            ))
                        }
                    </div>
                ) : null
            }

        </>
    )
}