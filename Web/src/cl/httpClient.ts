import { parseHtml } from 'node-html-scraper'
import { memoizeAsync, memoize } from 'utils-decorators';
import cryptoJs from 'crypto-js';
import { Base64 } from 'js-base64'
const serverURL = "http://83.233.76.9:51189/api/"
const localUrl = "http://192.168.1.59:51187/api/"
const _Dev_ = true;

interface IUrlSettings {
    url: string,
    refreshable: boolean,
    keepDataFor?: number;
}

export class client {
    additionalHeader: Map<string, string> = new Map<string, string>();
    staticHeader: Map<string, string> = new Map<string, string>();
    operations: Map<string, AbortController> = new Map<string, AbortController>();

    addStaticHeader = (key: string, value: string) => {
        if (!this.staticHeader.has(key))
            this.staticHeader.set(key, value);
        return this;
    }

    addHeader = (key: string, value: string) => {
        if (!this.additionalHeader.has(key))
            this.additionalHeader.set(key, value);
        return this;
    }



    compine = (api: string, ...args: string[]) => {
        var url = (_Dev_ ? localUrl : serverURL) + api;
        if (args.length > 0) {
            url += "?";
            args.forEach((x, i) => {
                if (i <= 0)
                    url += x;
                else url += "&" + x;
            });
        }

        return url;
    }


    getBody(url: string | IUrlSettings) {
        var body = {
            data: typeof url === "string" ? url : url.url
        }

        if (typeof url !== "string")
            body = { ...body, ...url };
        delete (body as any).url;
        body.data = this.enscriptString(body.data);
        return body;
    }

    @memoizeAsync({
        expirationTimeMs: 1000 * 60 * 60
    })
    async getHtml(url: string | IUrlSettings, isImage?: boolean) {
        const uurl = this.compine("html");
        var container = parseHtml('<div>test</div>');
        try {
            let headers = new Headers({
                Accept: 'application/json',
                'Content-Type': 'application/json',
            });


            var data = await this.fetchWithTimeout(uurl, {
                headers: headers,
                method: 'post',
                isImage: isImage,
                body: JSON.stringify(this.getBody(url))
            });

            if (data.status === undefined)
                return container;

            if (!data.ok || data.status === 1020) {
                const message = `An error has occured:${data.status}`;
            } else {
                var html = this.descriptString(await data.text());
                html = html.replace(/<!DOCTYPE html>/g, "").
                    replace(/[[class]]/g, "").
                    replace(/[[id]]/g, "");
                // this is to fix some html format errors
                container = parseHtml(html);
            }
        } catch (e) {
            console.log(e);
        }
        return container;
    }

    @memoize(1000 * 60 * 60,)
    parseHtml(html: string) {
        return parseHtml(`<div>${html}</div>`)
    }

    async wait(delay: number) {
        return new Promise((resolve) => setTimeout(resolve, delay));
    }

    clearOperations() {
        this.operations.forEach(x => {
            try {
                x.abort();
            } catch (error) {

            }
        })

        this.operations.clear();
    }

    async fetchWithTimeout(url: string, options: any) {
        let hasTimedOut = false;
        var key = url + (options.body ? JSON.stringify(options.body) : "");

        if (this.operations.has(key) && !options.isImage)
            this.operations.get(key)?.abort();

        this.operations.set(key, new AbortController());


        const { timeout = 12000 } = options;
        if (!options.totaltimeout)
            options.totaltimeout = 0;

        const header = options.headers;
        if (header) {
            this.additionalHeader.forEach((value, key) => {
                if (header.append !== undefined) {
                    header.append(key, value);
                }
            });


            this.staticHeader.forEach((value, key) => {
                if (header.append !== undefined) {
                    header.append(key, value);
                }
            });
        }

        var response = {} as Response;
        const id = setTimeout(() => {
            hasTimedOut = true;
            this.operations.get(key)?.abort();
        }, timeout);
        try {

            response = await fetch(url, {
                ...options,
                signal: this.operations.get(key)?.signal
            });
            this.additionalHeader.clear();
            clearTimeout(id);
            this.operations.delete(key);
            if (response.status == 429 || hasTimedOut) { // to many request then retry
                await this.wait(1000)
                response = await this.fetchWithTimeout(url, options);
            }
            return response;
        } catch (error: any) {
            this.operations.delete(key);
            if (error?.toString()?.indexOf("Aborted") === -1) // ignore abort
                console.log("error" + error.toString());
            if (hasTimedOut && options.totaltimeout < 3) {
                var time = timeout + 500
                options.totaltimeout++
                console.log("operation has timedout, increase timmeout to :" + time);
                options.timeout = time;
            } else console.log(error)
        }

        return response as Response;

    }

    async isOnline(url: string, index?: number): Promise<boolean> {
        if (!index)
            index = 0;
        const uurl = this.compine("isOnline");
        let headers = new Headers({
            Accept: 'application/json',
            'Content-Type': 'application/json',
        });

        var data = await this.fetchWithTimeout(uurl, {
            headers: headers,
            method: 'post',
            body: JSON.stringify(this.getBody(url))
        });
        var v = await data.text();
        return v === "true"
    }
    @memoizeAsync({
        expirationTimeMs: 1000 * 60 * 60
    })
    async getImage(url: string) {
        var args = url.split("?").last<string>();
        if (args) {
            var variables = {} as any
            args.split("&").map(x => {
                variables[x.split("=")[0]] = x.split("=").last<string>();
            });

            if (variables.url) {
                var container = await httpClient.getHtml(variables.url);
                return container.select(variables.selector).attr(variables.attr + " | src");
            }
        }
        return "";
    }

    @memoizeAsync({
        expirationTimeMs: 1000 * 60 * 60
    })
    async GetText(url: string): Promise<string | undefined> {
        var uurl = this.compine("text");
        try {
            let headers = new Headers({
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.141 Safari/537.36',
            });

            var data = await this.fetchWithTimeout(uurl, {
                //credentials: 'include',
                method: 'post',
                cache: 'no-cache',
                headers: headers,
                body: JSON.stringify(this.getBody(url))
            });

            if (data.status === undefined)
                return undefined;

            if (!data.ok) {
                const message = `An error has occured:${data.status}`;
                console.log(message);
            } else {
                return await data.text();
            }
        } catch (e) {
            console.log(e);
        }
        return undefined;

    }
    @memoizeAsync({
        expirationTimeMs: 1000 * 60 * 60
    })
    async GetJson(url: string): Promise<any | undefined> {
        try {
            let headers = new Headers({
                Accept: 'application/json',
                'Content-Type': 'application/json',
            });
            var uurl = this.compine("getJson");
            var data = await this.fetchWithTimeout(uurl, {
                //credentials: 'include',
                method: 'post',
                headers: headers,
                body: JSON.stringify(this.getBody(url))
            });
            if (data.status === undefined)
                return undefined;

            if (!data.ok) {
                const message = `An error has occured:${data.status}`;
                console.log(message);
            } else {
                return await data.json();
            }
        } catch (e) {
            console.log(e);
        }
        return undefined;

    }
    @memoizeAsync({
        expirationTimeMs: 1000 * 60 * 60,
    })
    async postForm(url: any, item?: any) {
        try {
            var uurl = this.compine("postForm");
            if (!item)
                item = {};
            item.data = this.enscriptString(url);
            let headers = new Headers({
                Accept: 'application/json',
                'Content-Type': 'application/json',
            });
            var data = await this.fetchWithTimeout(uurl, {
                //credentials: 'include',
                method: 'POST',
                body: JSON.stringify(item),
                headers: headers
            });

            if (data.status === undefined)
                return undefined;

            if (!data.ok) {
                const message = `postForm:An error has occured:${data.status}`;
                console.log(item);
                console.log(message);
            } else {
                var text = await data.text();
                try {
                    return text && text.indexOf(':') != -1 && text.indexOf('{') != -1 && text.indexOf('}') != -1 ? JSON.parse(text) : text;
                } catch (e) {
                    return text;
                }
            }

            return undefined;
        } catch (e) {
            console.log(e);
            console.log(item);
        }
    }
    @memoizeAsync({
        expirationTimeMs: 1000 * 60 * 60
    })
    async postJson(url: any, item?: any) {
        try {
            console.log('sending postJson');
            let headers = new Headers({
                Accept: 'application/json',
                'Content-Type': 'application/json',
            });
            if (!item)
                item = {};
            item.data = this.enscriptString(url);
            var uurl = this.compine("postJson");
            var data = await this.fetchWithTimeout(uurl, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(item),
            });


            if (data.status === undefined)
                return undefined;
            console.log(JSON.stringify(item));
            if (!data.ok) {
                const message = `An error has occured:${data.status}`;
                console.log(message);
            } else {
                var text = await data.text();
                try {
                    return text && text.indexOf(':') != -1 ? JSON.parse(text) : text;
                } catch (e) {
                    return text;
                }
            }

            return undefined;
        } catch (e) {
            console.log(e);
        }
    }

    async apiImageToBase64String(url: string) {
        return new Promise<string>(async (resolve) => {
            var uri = this.compine("img");
            try {
                let headers = new Headers({
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                });

                var data = await this.fetchWithTimeout(uri, {
                    //credentials: 'include',
                    headers: headers,
                    method: 'POST',
                    isImage: true,
                    body: JSON.stringify({ url: this.enscriptString(url) })
                });


                if (data.status === undefined)
                    return undefined;

                if (!data.ok || data.status === 1020) {
                    const message = `An error has occured:${data.status}`;
                    console.log(message);
                    resolve("");
                } else {
                    var txt = await data.text();
                    console.log("txtiimga", txt)
                    resolve(txt);
                }
            } catch (e) {
                console.log(e);
                resolve("");
            }
        });
    }


    async imageToBase64String(url: string) {
        console.log(`Sending imageToBase64String request to ${url}`);
        return new Promise<string>(async (resolve) => {
            try {
                let headers = new Headers({
                    'Content-Type': 'image/jpeg',
                    referer: url,
                    'User-Agent':
                        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/87.0.4280.141 Safari/537.36',
                });

                var data = await this.fetchWithTimeout(url, {
                    //credentials: 'include',
                    headers: headers,
                    method: 'GET',
                    isImage: true
                });


                if (data.status === undefined)
                    return undefined;

                if (!data.ok || data.status === 1020) {
                    const message = `An error has occured:${data.status}`;
                    console.log(message);
                    resolve("");
                } else {
                    var blob = await data.blob();
                    var reader = new FileReader();
                    reader.onloadend = function () {
                        resolve(reader.result as string);
                    }
                    reader.readAsDataURL(blob);
                }
            } catch (e) {
                console.log(e);
                resolve("");
            }
        });
    }


    enscriptString = (str: any) => {
        if (typeof str !== "string" || str === undefined || str === null || str.length <= 4)
            return str;
        str = str.trim();
        str = JSON.stringify({ str });
        if (!str.startsWith("¤") && !str.startsWith("#")) {
            var d = cryptoJs.AES.encrypt(str, "NovelManager.App.Encryption").toString();
            return "¤¤" + Base64.btoa(d);
        }
        return str;

    }

    descriptString = (str: any) => {
        if (typeof str !== "string" || str === undefined || str === null || str.length <= 4)
            return str;
        str = str.trim();
        var nextChar = str[1];

        if (str.startsWith("#") || str.startsWith("¤")) {
            str = str.substring(1);
            if (nextChar === "¤") {
                str = str.substring(1);
                str = Base64.atob(str);
            }
            var bytes = cryptoJs.AES.decrypt(str, "NovelManager.App.Encryption");
            var originalText = JSON.parse(bytes.toString(cryptoJs.enc.Utf8)).str;
            return originalText;
        }

        return str;
    }

    enCrypt<T>(items: T) {
        if (!items)
            return items;
        if (Array.isArray(items))
            items.forEach(x => this.deCrypt(x));
        var keys = ["parserName", "chapterUrl", "image", "novel", "selectedParser", "source", "author", "value"];

        Object.keys(items).forEach(key => {
            var item = (items as any)[key]
            if (item && item !== null) {
                if (Array.isArray(item)) {
                    console.log("array:", key);
                    item.forEach((x: any) => this.enCrypt(x));
                }
                else if (typeof item === 'object' && !Array.isArray(item)) {
                    console.log("Object:", key);
                    this.enCrypt(item);
                }
                else if (keys.find(x => x === key)) {
                    if (item != undefined && typeof item === "string" && !(item as string).startsWith("#")) {
                        (items as any)[key] = "#" + cryptoJs.AES.encrypt(item, "NovelManager.App.Encryption").toString();
                    }

                }
            }
        });
        return items;
    }

    deCrypt<T>(items: T) {
        if (!items)
            return items;
        if (Array.isArray(items))
            items.forEach(x => this.deCrypt(x));


        var keys = ["parserName", "chapterUrl", "image", "novel", "selectedParser", "source", "author", "value"];

        Object.keys(items).forEach(key => {
            var item = (items as any)[key]
            if (item && item !== null) {
                if (Array.isArray(item))
                    item.forEach((x: any) => this.deCrypt(x));
                else if (typeof item === 'object' && !Array.isArray(item))
                    this.deCrypt(item);
                else if (keys.find(x => x === key)) {
                    if (item != undefined && typeof item === "string" && (item as string).startsWith("#")) {
                        var bytes = cryptoJs.AES.decrypt((item as string).substring(1), "NovelManager.App.Encryption");
                        var originalText = bytes.toString(cryptoJs.enc.Utf8);
                        (items as any)[key] = originalText;
                    }

                }
            }
        })


        return items;
    }

    escapeRegex(str: string) {
        return str.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    }

    cloneItem<T>(item: any, appended: any, ignoreKeys?: string[]) {
        var newItem = {} as any;
        if (appended === undefined)
            return item;
        Object.keys(item).forEach((x) => {
            if (Object.keys(appended).find((f) => f == x) && appended[x] !== undefined && (!ignoreKeys || !ignoreKeys.includes(x)))
                newItem[x] = appended[x];
            else newItem[x] = item[x];
        });
        return (newItem as T);
    }
}

const httpClient = new client();
export default httpClient;
