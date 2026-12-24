import { MethodKeys, SyncTask } from "../Types";

export type EventTriggerKey = "DisableWhenInBackground" | (string & {});
type Listener<K extends EventTriggerKey = EventTriggerKey, T extends any[] = any[]> = (key: K, ...args: T) => void | Promise<void>;


export default class EventTrigger<RETURN, K extends EventTriggerKey = EventTriggerKey, M extends PropertyKey = PropertyKey> {
    private listeners = new Map<string, { keys: K[]; fn: Listener<K> }>();
    private idCounter = 0;
    readonly dataToProcess = new Map<string, SyncTask<K, any, any>>();
    readonly runningTasks = new Map<string, () => void>();
    readonly runUntilFinishTasks = new Map<string, () => void>();
    readonly bindTasktypes: { type: K; data: M; toast?: string }[] = [];

    constructor(...bindTasktypes: { type: K; data: M; toast?: string }[]) {
        this.bindTasktypes = bindTasktypes;
    }

    runToFinishTask<Fn extends MethodKeys<this>>(key: string, item: SyncTask<K, this, Fn>) {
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

    addTask<Fn extends MethodKeys<this>>(key: string, item: SyncTask<K, this, Fn>) {
        return new Promise<boolean>((resolve) => {
            if (!this.dataToProcess.has(key)) {
                const taskConfig = this.bindTasktypes.find((x) => x.type === item.type);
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

    async sync<Fn extends MethodKeys<this>>(taskKey: string, task: SyncTask<K, this, Fn>) {
        try {
            const onStart = this.runningTasks.get(taskKey);
            if (onStart) {
                onStart();
                this.runningTasks.delete(taskKey);
            }

            const methodName = this.bindTasktypes.find((x) => x.type === task.type)?.data;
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

    compute(func: (data: RETURN) => void, ...keys: K[]) {
        const [data, setData] = useState<RETURN | undefined>();

        useEffect(() => {
            return this.use(func as any, ...keys)
        }, [])

        return data;
    }


    value(...keys: K[]) {
        let [value, setValue] = useState<RETURN>();

        useEffect(() => {
            return this.use((key, value) => {
                setValue(value);
            }, ...keys)
        }, [])

        return value;
    }

    /**
     * Trigger a single key
     */
    async trigger<T extends RETURN[] = RETURN[]>(key: K, ...values: T) {
        for (const { keys, fn } of this.listeners.values()) {
            if (keys.includes(key)) {
                if (!keys.includes("DisableWhenInBackground" as any) || !context.appState.inBackground)
                    await fn(key, ...values);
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