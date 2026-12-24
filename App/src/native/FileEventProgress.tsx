import { ProgressBar, Text, View } from "react-native-short-style";
import { useTimer } from "../hooks";
import { IProgress } from "../Types";
import EventTrigger, { EventTriggerKey } from "./EventTrigger";


export class FileEventProgress<K extends EventTriggerKey = EventTriggerKey, M extends string = ""> extends EventTrigger<IProgress & { loading?: boolean }, K | "*" | "Loading", M> {
    private addProgressToBgService?: boolean;
    _loading: boolean = false;
    progressBarKeys: K[] = [];
    constructor(addProgressToBgService?: boolean, ...bindTasktypes: { type: M; data: K; toast?: string }[]) {
        super(...bindTasktypes)
        this.addProgressToBgService = addProgressToBgService;
    }

    set loading(value: boolean) {
        this._loading = value;
        this.trigger("Loading", { loading: value });
    }

    get loading() {
        return this._loading;
    }

    useProgress(key?: M, id?: any) {
        const timer = useTimer(500);
        const vl = this.useCompute((keys, value) => {
            if (this.addProgressToBgService && value.text && value.progress !== undefined && value.progress > 0 && value.progress <= 100)
                context.bgService.updateProgressBar(value.text, value.progress);
            if (key && !keys.includes(key as any)) {
                return;
            }
            if (id !== undefined && id !== null && value.id !== id)
                return null;
            if (value && value.progress !== undefined && value.progress >= 100)
                timer(() => vl.setData(undefined));
            return value;
        }, "*", "DisableWhenInBackground" as any);

        useEffect(() => {
            if (vl === undefined && this.addProgressToBgService)
                context.bgService.updateProgressBar("", undefined);
        }, [vl])

        return vl.data;
    }

    ProgressBar = ({ css, color }: { css?: string, color?:string }) => {
        if (this.progressBarKeys.length === 0) {
            throw new Error("progressBarKeys cant be empty");
        }

        const state = this.useValue(...this.progressBarKeys, "DisableWhenInBackground" as any);
        this.useValue("Loading", "DisableWhenInBackground" as any);

        const text = state.value?.text;
        const displayText = text?.includes("/") ? text.safeSplit("/", -1) : text;

        return (
            <View
                css={x => x.joinLeft("he:30 clearwidth zi:99999 clb").joinRight(css)}
                ifTrue={this.loading === true && state.value?.progress !== undefined}
            >
                <ProgressBar
                    value={(state.value?.progress ?? 0.1) / 100}
                    text={text}
                    color={state.value?.color ?? color}
                >
                    <Text css="fow-bold co-white pal-5 tea-center" ifTrue={displayText != undefined}>
                        {displayText}
                    </Text>
                </ProgressBar>
            </View>
        );
    }
}