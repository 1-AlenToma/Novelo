import { ImageInfo } from "../Types";
import FileHandler from "./FileHandler";

export class ImageTempCacher extends FileHandler {

    getCleanUrl(url: string, parserName?: string) {
        try {
            if (typeof url == "string" && url.has("header")) {
                const h = JSON.parse(url.split("header")[1].substring(1));
                url = url.split("header")[0].trim();
                return {
                    url,
                    parserName: h?.parserName ?? parserName
                };
            }

            return {
                url,
                parserName: parserName
            };
        } catch (e) {
            console.error("error parsing", url, e);
            throw e;
        }
    }



    async get<T extends Object>(url: string, parserName?: string): Promise<ImageInfo<T> | undefined> {
        if (!url)
            return undefined
        const urlInfo = this.getCleanUrl(url, parserName);
        if (urlInfo.parserName)
            urlInfo.url = urlInfo.parserName.path(`${urlInfo.url.endsWith(".json") ? urlInfo.url : urlInfo.url.cleanFileName()}.json`);
        if (urlInfo.url.startsWith("Cached_"))
            urlInfo.url = urlInfo.url.trimStr("Cached_");
        if (await this.exists(urlInfo.url)) {
            let content = await this.read(urlInfo.url);
            let date = new Date(content.safeSplit("\n", 0));
            let base64 = content.safeSplit("\n", 1);
            let dimensions = this.getBase64ImageDimensions(base64);
            return {
                base64,
                date,
                dimensions
            } as ImageInfo<T>
        }

        return undefined;
    }

    async addImage<T extends object>(base64: string, url: string, parserName?: string): Promise<ImageInfo<T> | undefined> {
        const urlInfo = this.getCleanUrl(url, parserName);
        if (urlInfo.parserName)
            urlInfo.url = urlInfo.parserName.path(`${urlInfo.url.endsWith(".json") ? urlInfo.url : urlInfo.url.cleanFileName()}.json`);
        if (urlInfo.url.startsWith("Cached_"))
            urlInfo.url = urlInfo.url.trimStr("Cached_");
        await this.write(urlInfo.url, `${new Date().toDateString()}\n${base64}`);

        return this.info<T>(base64);
    }

    info<T extends Object>(base64: string): ImageInfo<T> {
        return {
            base64,
            dimensions: this.getBase64ImageDimensions(base64)
        } as ImageInfo<T>
    }

    getBase64ImageDimensions(base64: string): { width: number; height: number } | null {
        // 1. Strip the data URI prefix if present (e.g., "data:image/png;base64,")
        const cleanBase64 = base64.replace(/^data:image\/\w+;base64,/, '');

        // 2. Decode only the first ~40KB (more than enough to cover headers/SOF markers)
        const binaryString = atob(cleanBase64.slice(0, 50000));
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }

        // 3. Check PNG (Starts with: 89 50 4E 47)
        if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
            const width = (bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19];
            const height = (bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23];
            return { width, height };
        }

        // 4. Check GIF (Starts with: "GIF8")
        if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
            const width = bytes[6] | (bytes[7] << 8);
            const height = bytes[8] | (bytes[9] << 8);
            return { width, height };
        }

        // 5. Check JPEG (Starts with: FF D8)
        if (bytes[0] === 0xFF && bytes[1] === 0xD8) {
            let offset = 2;
            while (offset < bytes.length) {
                if (bytes[offset] !== 0xFF) break;
                const marker = bytes[offset + 1];
                // SOF0 (0xC0) or SOF2 (0xC2) markers contain the image dimensions
                if (marker === 0xC0 || marker === 0xC2) {
                    const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
                    const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
                    return { width, height };
                }
                const segmentLength = (bytes[offset + 2] << 8) | bytes[offset + 3];
                offset += 2 + segmentLength;
            }
        }

        // 6. Check WebP (Starts with: "RIFF" ... "WEBP")
        if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
            const chunkHeader = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
            if (chunkHeader === 'VP8 ') {
                const width = ((bytes[26] | (bytes[27] << 8)) & 0x3fff);
                const height = ((bytes[28] | (bytes[29] << 8)) & 0x3fff);
                return { width, height };
            }
            if (chunkHeader === 'VP8L') {
                const bits = bytes[21] | (bytes[22] << 8) | (bytes[23] << 16) | (bytes[24] << 24);
                const width = (bits & 0x3FFF) + 1;
                const height = ((bits >> 14) & 0x3FFF) + 1;
                return { width, height };
            }
            if (chunkHeader === 'VP8X') {
                const width = (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)) + 1;
                const height = (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16)) + 1;
                return { width, height };
            }
        }

        return null; // Unsupported or invalid image format
    }
}