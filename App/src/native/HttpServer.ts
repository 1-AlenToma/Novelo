import * as httpService from 'react-native-nitro-http-server';
import { NetworkInfo } from 'react-native-network-info';
import { keyBuilder, get } from "../assets/WebAssets";
import { Asset } from "expo-asset";
import Fonts from "../assets/Fonts";
import MapCacher from "./MapCacher";
import { Base64 } from 'js-base64';
import { ImageInfo } from '../Types';
let noImage = require("../assets/noimage.png");


const tempImageData = new MapCacher<ImageInfo<{ cn?: string }>>(200);


class HttpServer {
    address: string = "";
    port: number = 61735;
    lastPageCache: string = "Ok";
    private ip: string = "";
    started: boolean = false;
    private server?: httpService.HttpServer;

    async setIp() {
        let ip = await NetworkInfo.getIPAddress();
        this.ip = ip && /[1-9]/g.test(this.ip) && __DEV__ ? ip : "127.0.0.1";
        this.address = `http://${this.ip}:${this.port}/${context.version}`;
        console.warn("running server at ", this.address);
    }

    getRoute(route: string) {
        return `/${context.version}${route}`;
    }

    queryString = (path, route) => {
        const routeParts = route.split('/').filter(Boolean);
        const pathParts = path.split('/').filter(Boolean);

        const result = {};

        for (let i = 0; i < routeParts.length; i++) {
            const routePart = routeParts[i];
            const pathPart = pathParts[i];

            if (routePart.startsWith('{') && routePart.endsWith('}')) {
                const key = routePart.slice(1, -1);
                result[key] = decodeURIComponent(pathPart);
            }
        }

        return result as any;
    };

    async start() {
        await this.setIp();
        if (this.started) return;
        this.started = true;
        this.server = new httpService.HttpServer();
        this.server.start(this.port, async (request) => {
            const { method, path } = request;
            if (method === "OPTIONS") {
                return {
                    statusCode: 204,
                    headers: {
                        "Access-Control-Allow-Origin": "*",
                        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                        "Access-Control-Allow-Headers": "Content-Type, Authorization",
                        "Access-Control-Max-Age": "86400", // Cache preflight for 24 hours so it doesn't repeat on every request
                    },
                    body: "",
                };
            }
            // parse paramsJson if any
            let paramsJson: any = {};
            try {
                if (request.body) paramsJson = JSON.parse(request.body);
            } catch (e) { }
            //  console.log(`Received request: ${method} ${path}`, "body:", paramsJson);
            // console.warn("path", this.getRoute("/imagesSize/"), path, path.startsWith(this.getRoute("/imagesSize/")), method)
            try {
                // ----------------------
                // ROUTING
                // ----------------------
                if (path === this.getRoute("/getLastPage") && method === "GET") {
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "text/html; charset=UTF-8"
                        },
                        body: this.lastPageCache,
                    };
                }

                if (path === this.getRoute("/api/parserGroup") && method === "POST") {
                    let parser = context.parser.find(paramsJson.name);
                    let data = await parser.group(paramsJson.value, paramsJson.page);
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json; charset=UTF-8"
                        },
                        body: JSON.stringify(data),
                    };
                }


                if (path === this.getRoute("/api/search") && method === "POST") {
                    let parser = context.parser.find(paramsJson.name);
                    let data = await parser.search(paramsJson.option);
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json; charset=UTF-8"
                        },
                        body: JSON.stringify(data),
                    };
                }

                if (path === this.getRoute("/api/chapter") && method === "POST") {
                    let parser = context.parser.find(paramsJson.name);
                    let data = await parser.chapter(paramsJson.url);
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json; charset=UTF-8"
                        },
                        body: JSON.stringify({ data: data }),
                    };
                }

                if (path === this.getRoute("/api/detail") && method === "POST") {
                    let parser = context.parser.find(paramsJson.name);
                    let data = await parser.detail(paramsJson.url);
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json; charset=UTF-8"
                        },
                        body: JSON.stringify(data),
                    };
                }

                if (path === this.getRoute("/api/novelInfo") && method === "POST") {
                    let parser = context.parser.find(paramsJson.name);
                    let data = await parser.novelInfo(paramsJson.item);
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json; charset=UTF-8"
                        },
                        body: JSON.stringify(data),
                    };
                }


                if (path === this.getRoute("/api/getByAuthor") && method === "POST") {
                    let parser = context.parser.find(paramsJson.name);
                    let data = await parser.getByAuthor(paramsJson.url);
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json; charset=UTF-8"
                        },
                        body: JSON.stringify(data),
                    };
                }

                if (path === this.getRoute("/api/ping") && method === "GET") {
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "text/html; charset=UTF-8"
                        },
                        body: "IsOnline",
                    };
                }

                if (path === this.getRoute("/api/parsers") && method === "GET") {
                    const prs = context.parser.all.map(x => ({
                        name: x.name,
                        type: x.type,
                        url: x.url
                    }))
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json; charset=UTF-8"
                        },
                        body: JSON.stringify(prs),
                    };
                }



                if (path === this.getRoute("/api/appSettings") && method === "GET") {
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json; charset=UTF-8"
                        },
                        body: JSON.stringify(context.appSettings),
                    };
                }

                if (path === this.getRoute("/api/saveAppSettings") && method === "POST") {
                    await context.batch(async () => {
                        for (let k in paramsJson) {
                            if (k in context.appSettings)
                                context.appSettings[k] = paramsJson[k];
                        }
                        await context.appSettings.saveChanges();
                    })
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "text/css; charset=UTF-8"
                        },
                        body: "ok",
                    };
                }

                if (path.startsWith(this.getRoute("/api/parserSettings/")) && method === "GET") {
                    let { name } = this.queryString(path, this.getRoute("/api/parserSettings/{name}"));
                    let settings = await context.parser.find(name).load()
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json; charset=UTF-8"
                        },
                        body: JSON.stringify(settings),
                    };
                }


                if (path === this.getRoute("/novelCss") && method === "GET") {
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "text/css; charset=utf-8"
                        },
                        body: get("bookCss"),
                    };
                }

                if (path.startsWith(this.getRoute("/novelFonts/")) && method === "GET") {
                    try {
                        const fontName = paramsJson.fontName || path.split("/").pop();

                        let asset = Asset.fromModule(require("../assets/gfont.ttf"));
                        await asset.downloadAsync();
                        let fontUri = asset.localUri;
                        asset = Asset.fromModule(Fonts[fontName]);
                        await asset.downloadAsync();
                        const fontItem = {
                            icons: fontUri,
                            font: asset.localUri
                        };

                        return {
                            statusCode: 200,
                            contentType: "text/css; charset=utf-8",
                            headers: {
                                "Access-Control-Allow-Origin": "*", // allow WebView fetch
                            },
                            body: keyBuilder("fontCss")
                                .key(`font`, fontItem.font)
                                .key(`icons`, fontItem.icons)
                                .key("fontName", fontName).get(),
                        };
                    } catch (e) {
                        console.error(e);
                        return { statusCode: 500, body: "Error" };
                    }
                }

                if (path.startsWith(this.getRoute("/imagesSize")) && method === "POST") {

                    const { srcS } = paramsJson;
                    //console.warn("validating image sizes", srcS)
                    const data: { width: number; height: number; src: string }[] = []
                    for (let img of srcS as { src: string; id: string }[]) {
                        let src = img.src;
                        if (src) {
                            src = src.decodeURIComponentSafe();
                            const imgKey = `${src}${context.player.book.name}${context.player.currentChapter.name}${context.player.novel.parserName}`;
                            let item = tempImageData.get(imgKey) ?? await context.imageTempCache.get(src, context.player.novel.parserName);
                            if (item && item.dimensions) {
                                tempImageData.set(imgKey, item);
                                data.push({ ...item.dimensions, ...img });
                            }
                        }
                    }
                    // console.warn(data.niceJson())
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify(data)
                    };

                }

                if (path.startsWith(this.getRoute("/ImageComponent/")) && method === "GET") {
                    let { url } = this.queryString(path, this.getRoute("/ImageComponent/{url}"));
                    url = url?.decodeURIComponentSafe() ?? noImage;
                    let _source = noImage;
                    const rHeaders = request.headers ?? {};
                    const headers = {
                        Referer: rHeaders.referer,
                        "User-Agent": rHeaders["user-agent"]
                    }
                    for (let item in headers) {
                        if (headers[item] == undefined)
                            delete headers[item];
                    }

                    try {
                        if (url) {
                            if (url && typeof url === "string" && url.startsWith("[")) {
                                // image selector
                                _source = await context.parser.current.fetchSelectorImage(url);
                            } else if (url && typeof url === "string" && !await url.isBase64UrlAsync() && url.toString().isLocalPath(true)) {
                                console.log("isLocalPath", url.trimStr("/"))
                                let data = await context.imageCache.read(url.trimStr("/"));
                                if (data && !data.empty()) {
                                    _source = data;
                                }

                            } else if (url && url.toString().has()) {

                                if (typeof url == "string" && url.has("header")) {
                                    let img = await context.parser.current.http.imageUrlToBase64(url, headers);
                                    url = img?.base64;
                                } else if (url && typeof url == "string" && url.startsWith("Cached_"))
                                    url = (await context.imageTempCache.read(url.trimStr("Cached_")))?.safeSplit("\n", 1);
                                else if (url && typeof url == "string" && await url.isBase64UrlAsync())
                                    url = await url.toBase64UrlAsync();
                                else url = (await context.parser.current.http.imageUrlToBase64(url, headers))?.base64;

                                _source = url ?? noImage;
                            }
                        }
                    } catch (e) {
                        console.error("imageErro", e)
                        _source = noImage;
                    }
                    let uint8 = typeof _source == "string" && await _source.isBase64UrlAsync() ? Base64.toUint8Array((await _source.toBase64UrlAsync()).split(',')[1]) : _source
                    return {
                        statusCode: 200,
                        headers: {
                            "Access-Control-Allow-Origin": "*",
                            "Content-Type": "image/png",
                            "Content-Length": typeof uint8 == "object" ? uint8.byteLength.toString() : uint8,
                        },
                        body: typeof uint8 == "object" ? uint8.buffer as any : uint8, // Nitro supports Uint8Array as binary body
                    };

                }

                // ----------------------
                // IMAGES (return bytes)
                // ----------------------
                if (path.startsWith(this.getRoute("/images/")) && method === "GET") {
                    try {
                        const { src, id } = this.queryString(path, this.getRoute("/images/{src}/{id}"));
                        const decodedSrc = (src as string).replace(/\?(\s)?time(\s)?=.*/ig, "").trim().decodeURIComponentSafe();
                        const imgKey = `${decodedSrc}${context.player.book.name}${context.player.currentChapter.name}${context.player.novel.parserName}`;

                        let data = tempImageData.get(imgKey);
                        if (/\?(\s)?time(\s)?=.*/ig.test(path)) {
                            data = undefined;
                            tempImageData.set(imgKey, undefined);
                        }

                        if (!data) {
                            data = (await context.player.getImage({ src: decodedSrc, id })).firstOrDefault();
                            if (!data || !data.cn)
                                console.warn("image could not be found")

                        }
                        let base64Data = data && (data.base64 || (data.cn && typeof data.cn == "string")) ? (await (data.cn ?? data.base64).toBase64UrlAsync()).split(',')[1] : undefined;
                        if (base64Data && base64Data.has()) {
                            data = context.imageTempCache.info(base64Data);
                            tempImageData.set(imgKey, data);

                            // write data to a temporary file
                            let uint8 = Base64.toUint8Array(base64Data);

                            return {
                                statusCode: 200,
                                headers: {
                                    "Access-Control-Allow-Origin": "*",
                                    "Content-Type": "image/png",
                                    "Content-Length": uint8.byteLength.toString(),
                                    "X-Image-Width": data?.dimensions?.width?.toString() || "0",
                                    "X-Image-Height": data?.dimensions?.height?.toString() || "0",
                                },
                                body: uint8.buffer as any, // Nitro supports Uint8Array as binary body
                            };
                        } else {
                            return { statusCode: 404, body: "" };
                        }
                    } catch (e) {
                        console.error("HttpServerError", e);
                        return { statusCode: 500, body: "" };
                    }
                }

                if (path === this.getRoute("/novelScript") && method === "GET") {
                    return {
                        statusCode: 200,
                        contentType: "application/javascript",
                        headers: { "Access-Control-Allow-Origin": "*" },
                        body: get("bookJs", ["__DEV__", __DEV__ ?? false]),
                    };
                }
            } catch (e) {
                console.error("HttpServerError", path, paramsJson, e);
                return { statusCode: 500, body: "", headers: { "Access-Control-Allow-Origin": "*" } };
            }

            // fallback
            return { statusCode: 404, body: "Not found", headers: { "Access-Control-Allow-Origin": "*" } };
        }, {
            host: "0.0.0.0",
            autoRestart: true
        });

        // await this.server.start();
    }

    useServer() {
        context.useEffect(() => {
            if (context.appState.inBackground) return;
            this.checkStatus();
        }, "appState.inBackground");

        useEffect(() => {
            // if (context.appState.inBackground)
            this.checkStatus();

            return () => {
                this.stop();
            }
        }, []);
    }

    async checkStatus() {
        if (!this.started || !this.server || !await this.server.isRunning()) {
            console.warn("Server is not running, restarting...");
            await this.stop();
            this.started = false;
            await this.start();
        } else {
            console.warn("Server is running");
        }
    }

    async stop() {
        if (!this.started || !this.server) return;
        await this.server.stop();
        this.started = false;
        console.warn("Server stopped");
    }
}

const httpServer = new HttpServer();
export default httpServer;