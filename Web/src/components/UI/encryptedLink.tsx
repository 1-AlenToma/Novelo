import * as React from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { HttpClient } from '../../cl';
import usestate from '@alentoma/usestate';

export const parseLink = (to: string, args?: any[], encryptedArgs?: any[], clean?: boolean) => {
    var url = to;
    args?.forEach(x => {
        var str = (x ?? "").toString();
        if (clean)
            str = x.replace(/[ ]/gmi, "-");
        
        str = encodeURI(str.replace(/\?/gmi, ""));
        url = str.uri(url)
    });
    encryptedArgs?.forEach(x => {
        var item = HttpClient.enscriptString(x).toString();
        url = item.uri(url);
    })
    return url;
}

export default ({ clean, className, title, to, children, args, encryptedArgs, onClick, disablenavigation }: { disablenavigation?: boolean, onClick?: Function, clean?: boolean, className?: string, title?: string, to: string, children?: string | JSX.Element | JSX.Element[], args?: string[], encryptedArgs?: string[] }) => {
    const state = usestate({
        path: "",

    })
    const navigate = useNavigate();

    React.useEffect(() => {
        state.path = parseLink(to, args, encryptedArgs, clean);
    }, [])


    return (
        <a className={className} onClick={(e) => {
            e.preventDefault();
            if (onClick != undefined) {
                onClick();
            }
            if (disablenavigation !== true)
                navigate(state.path);
            return false;
        }} title={title} href={state.path}>
            {children}
        </a>
    )
}