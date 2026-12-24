import { AllowedMethods, MethodKeys, MethodParams, SyncTask } from "../Types";
import StateBuilder from "react-smart-state";

export type EventTriggerKey = "DisableWhenInBackground" | (string & {});
type Listener<K extends EventTriggerKey = EventTriggerKey, T extends any[] = any[]> = (key: K[], ...args: T) => void | Promise<void>;


export default class EventTrigger<RETURN, K extends EventTriggerKey = EventTriggerKey, M extends string = ""> {
    private listeners = new Map<string, { keys: K[]; fn: Listener<K> }>();
    private idCounter = 0;
    readonly dataToProcess = new Map<string, SyncTask>();
    readonly runningTasks = new Map<string, () => void>();
    readonly runUntilFinishTasks = new Map<string, () => void>();
    readonly bindTasktypes: { type: M; data: K; toast?: string }[] = [];

    constructor(...bindTasktypes: { type: M; data: K; toast?: string }[]) {
        this.bindTasktypes = bindTasktypes;
    }

    runToFinishTask<Fn extends AllowedMethods<T, M>, T extends this = this>(
        key: string,
        item: {
            type: Fn;
            data: T[Fn] extends (...args: infer P) => any ? P : never;
            executeAndForget?: boolean;
        }
    ) {
        return new Promise<void>(async (resolve) => {
            if (this.dataToProcess.has(key)) {
                resolve();
                return;
            }
            this.runUntilFinishTasks.set(key, () => resolve());
            const added = await this.addTask(key, item);
            if (!added) {
                this.runUntilFinishTasks.delete(key);
                resolve();
            }
        });
    }

    addTask<Fn extends AllowedMethods<T, M>, T extends this = this>(key: string, item: {
        type: Fn;
        data: T[Fn] extends (...args: infer P) => any ? P : never;
        executeAndForget?: boolean;
    }) {
        return new Promise<boolean>((resolve) => {
            if (!this.dataToProcess.has(key)) {
                const taskConfig = this.bindTasktypes.find((x) => x.type === item.type as any);
                if (taskConfig?.toast) {
                    context.alertDialog.toast({
                        title: "Task Added",
                        message: taskConfig.toast,
                        type: "Success",
                    });
                }
                this.runningTasks.set(key, () => resolve(true));
                this.dataToProcess.set(key, item);
            } else {
                resolve(false);
            }
        });
    }

    async sync<Fn extends AllowedMethods<T, M>, T extends this = this>(taskKey: string, task: {
        type: Fn;
        data: T[Fn] extends (...args: infer P) => any ? P : never;
        executeAndForget?: boolean;
    }) {
        try {
            const onStart = this.runningTasks.get(taskKey);
            if (onStart) {
                onStart();
                this.runningTasks.delete(taskKey);
            }

            const methodName = this.bindTasktypes.find((x) => x.type === task.type as any)?.type ?? task?.type;
            if (methodName && typeof (this as any)[methodName] === "function") {
                await (this as any)[methodName](...(task.data as any[]));
            }
        } catch (e) {
            console.error("Task failed:", taskKey, e);
        } finally {
            const onFinish = this.runUntilFinishTasks.get(taskKey);
            if (onFinish) {
                onFinish();
                this.runUntilFinishTasks.delete(taskKey);
            }
            this.dataToProcess.delete(taskKey);
        }
    }

    get safeCounter() {
        if (this.idCounter + 1 >= Number.MAX_SAFE_INTEGER)
            this.idCounter = 0;
        return this.idCounter++;
    }

    set safeCounter(value: any) {

    }

    /**
     * Subscribe to one or multiple keys
     */
    use<T extends any[] = any[]>(fn: Listener<K, T>, ...keys: K[]) {
        const id = `l_${this.safeCounter}`;

        this.listeners.set(id, { keys, fn });

        return () => {
            this.listeners.delete(id);
        };
    }

    useCompute(func: (key: K[], data: RETURN) => RETURN | null, ...keys: K[]) {
        const state = StateBuilder({
            data: undefined as any
        }).ignore("data").build();
        const tempValue = useRef<RETURN | undefined>();
        const funcRef = useRef(func);
        funcRef.current = func; // Always keep latest callback without re-subscribing

        const disableInBg = keys.includes("DisableWhenInBackground" as K);

        // 1. Unconditional hook call (safe under React Rules of Hooks)
        context.useEffect(() => {
            if (disableInBg && !context.appState.inBackground) {
                state.data = tempValue.current;
            }
        }, "appState.inBackground");

        const updateValue = (next: RETURN) => {
            tempValue.current = next;
            if (!disableInBg || !context.appState.inBackground) {
                state.data = next;
            }
        };

        useEffect(() => {
            return this.use((key, incoming: RETURN) => {
                const computed = funcRef.current(key, incoming);
                if (computed === null) return;
                updateValue(computed);
            }, ...keys);
        }, [keys.join(",")]);

        return {
            data: state.data as RETURN | undefined,
            setData: updateValue,
        };
    }


    useValue<Type = RETURN>(...keys: K[]) {
        const { data, setData } = this.useCompute((_, val) => val, ...keys);
        return {
            value: data as any as Type,
            setData,
        };
    }

    /**
     * Trigger a single key
     */
    async trigger<T extends RETURN[] = RETURN[]>(key: K, ...values: T) {
        for (const { keys, fn } of this.listeners.values()) {
            const bindings = keys.includes("*" as any) ? this.bindTasktypes.filter(x => x.data === key).map(x => x.type) : [];
            if (keys.includes(key) || bindings.length > 0) {
                await fn([key, ...(bindings as any)], ...values);
            }
        }
    }

    /**
     * Remove all listeners
     */
    clear() {
        this.listeners.clear();
    }
}