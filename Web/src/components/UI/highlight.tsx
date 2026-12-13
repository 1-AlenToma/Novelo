import * as React from 'react';
import { HttpClient, TextReplacment } from '../../cl'
import Highlighter from "react-highlight-words";


export default ({ text, options }: { text: string, options?: TextReplacment[] }) => {
    const [color, setColor] = React.useState("red")
    const op = options ? options.map(x=> new RegExp(HttpClient.escapeRegex(x.edithWith ?? ""), "gi")) : [];
    React.useEffect(()=> {
        if (options){
            for(var o of options){
                if (o.color === undefined)
                    continue;
               var r = new RegExp(HttpClient.escapeRegex(o.edithWith ?? ""), "gi");
                if (r.test(text)){
                    setColor(o.color);
                    break;
                }
            }
        }
    }, [])

    return (
       <p>
            <Highlighter textToHighlight={text} highlightClassName="YourHighlightClass" highlightStyle={{backgroundColor: color}} autoEscape={false} searchWords={op} />
       </p>
    )
}