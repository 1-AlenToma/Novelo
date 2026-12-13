import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { HttpClient } from "../../cl";

interface IParamsValue<T extends {}>  {
    o: T;
}


export default <T extends {}>() => {
    const params = useParams() as T
    var item = { ...params, o: { ...params } } as T;
    

    Object.keys(params).forEach(x => {
        var value = (item as any)[x];
        if (!(typeof value !== "string" || value === undefined || value === null || value.length <= 4))
            (item as any)[x] = HttpClient.descriptString(value);
    });

    return item as T & IParamsValue<T>;
}


