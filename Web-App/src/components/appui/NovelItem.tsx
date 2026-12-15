import { LightInfo } from "../../types"



export const NovelItem = (props: LightInfo & { Horizental?: boolean }) => {

    return props.Horizental ? (
        <div className="NovelItem">
            <h2>{props.name}</h2>
        </div>
    ) : null
}