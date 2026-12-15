import buildstate from "react-smart-state";



export const GlobalContext = buildstate({
    selectedPage: "Home",
    host: "http://127.0.0.1:61735/"
}).globalBuild();