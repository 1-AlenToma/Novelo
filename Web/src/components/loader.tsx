import * as React from 'react'
import '../css/loader.css'
export default ({ isLoading, changeIndicator, style, children }: { children?: JSX.Element | JSX.Element[], changeIndicator?: any[], isLoading: boolean, style?: React.CSSProperties }) => {
    const ref = React.useRef<HTMLElement>();

    const checkParent = () => {
        setTimeout(() => {
            if (ref.current && isLoading) {
                var parent = ref.current.parentElement;
                if (parent) {
                    while (parent && parent.offsetHeight > window.innerHeight)
                        parent = parent?.parentElement;

                    var pos = parent?.getBoundingClientRect();
                    var loader = ref.current.children[0] as HTMLDivElement;
                    if (loader && pos && parent && ref.current && pos.height > 5) {
                        ref.current.style.width = parent.offsetWidth + "px";
                        ref.current.style.height = parent.offsetHeight + "px";
                        ref.current.style.top = pos.top + "px";
                        ref.current.style.left = pos.left + "px";
                        loader.style.position = "absolute";
                        loader.style.left = ((parent.offsetWidth / 2) - 40) + "px";
                        loader.style.top = ((parent.offsetHeight / 2) - 40) + "px";
                    } else checkParent()
                }
            }
        }, 200);
    }
    React.useEffect(() => {
        checkParent();

    }, [isLoading])
    if (changeIndicator) {
        React.useEffect(() => {
            checkParent();

        }, changeIndicator)
    }
    if (isLoading)
        return (
            <div style={style} className='loaderContainer' ref={(c) => ref.current = c ?? undefined}>
                <div className="lds-spinner"><div></div><div></div><div></div><div></div><div></div><div></div><div></div><div></div><div></div><div></div><div></div><div></div>

                </div>
                {children}
            </div>
        )
    return null;
}