import { GoogleSignin } from "@react-native-google-signin/google-signin";
import RNFS from "react-native-fs-turbo";
import { GoogleDrivefileInfo } from "../Types";
const BACKUP_FILE_NAME = "Novelo_Backup.zip";
const DRIVE_HOST = "https://www.googleapis.com";
const DRIVE_API = `${DRIVE_HOST}/drive/v3/files`;
const DRIVE_UPLOAD_API = `${DRIVE_HOST}/upload/drive/v3/files`;
const DRIVE_APPDATA_SCOPE = `${DRIVE_HOST}/auth/drive.appdata`;

GoogleSignin.configure({
    webClientId: "387063864529-emanfqn09chb2euthn9dn3a4lcskb6pd.apps.googleusercontent.com",
    scopes: [DRIVE_APPDATA_SCOPE],
});

const CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB chunks (must be a multiple of 256 KB for Google Drive)

export class GoogleDrive {
    signedIn: boolean;
    constructor() {
        this.isSignedIn();
    }
    async signIn(): Promise<boolean> {
        try {
            await GoogleSignin.hasPlayServices();
            await GoogleSignin.signIn();
            this.isSignedIn();
            return true;
        } catch (e) {
            console.error("Google Sign-In failed:", e);
            return false;
        }
    }

    async signOut(): Promise<void> {
        try {
            await GoogleSignin.signOut();
            this.signedIn = false;
        } catch (e) {
            console.error("Google Sign-out failed:", e);
        }
    }

    isSignedIn() {
        try {
            return this.signedIn || (this.signedIn = GoogleSignin.hasPreviousSignIn());
        } catch (e) {
            console.error(e);
        }
        return false;
    }

    async getDriveAccessToken(): Promise<string | null> {
        try {
            if (!GoogleSignin.hasPreviousSignIn()) {
                return null;
            }
            await GoogleSignin.signInSilently();
            const { accessToken } = await GoogleSignin.getTokens();
            return accessToken;
        } catch (e) {
            console.error("Failed to get Google Drive token:", e);
            return null;
        }
    }

    /**
     * Finds Novelo_Backup.zip in the hidden appDataFolder
     */
    async getBackupInfo(): Promise<GoogleDrivefileInfo | null> {
        const accessToken = await this.getDriveAccessToken();
        if (!accessToken) return null;

        const query = encodeURIComponent(`name = '${BACKUP_FILE_NAME}' and trashed = false`);
        const res = await fetch(
            `${DRIVE_API}?spaces=appDataFolder&q=${query}&fields=files(id,name,modifiedTime,size)`,
            {
                headers: { Authorization: `Bearer ${accessToken}` },
            }
        );

        if (!res.ok) {
            throw new Error(`Drive search failed: ${res.status} ${await res.text()}`);
        }

        const data = await res.json();
        return data.files?.[0] ?? null;
    }



    /**
     * Helper: Converts a base64 chunk to a Uint8Array for fetch body
     */
    private base64ToUint8Array(base64: string): Uint8Array {
        const binary = atob(base64);
        const len = binary.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    /**
     * ADD / UPDATE: Streams Novelo_Backup.zip in 2 MB chunks via Google Drive Resumable Upload
     */
    async addBackupZip(localZipPath: string, onProgress?: (procent: number) => void): Promise<boolean> {
        const accessToken = await this.getDriveAccessToken();
        if (!accessToken) return false;

        const FilecleanPath = localZipPath.replace(/^file:\/\//, "");
        if (!RNFS.exists(FilecleanPath)) {
            console.error("Local backup zip does not exist:", FilecleanPath);
            return false;
        }

        try {
            const stat = RNFS.stat(FilecleanPath);
            const totalSize = Number(stat.size);
            if (totalSize === 0) {
                throw new Error("Backup zip file is empty (0 bytes).");
            }

            const existing = await this.getBackupInfo();
            const fileId = existing?.id;

            // 1. Initiate a Resumable Upload session (PATCH existing file or POST new file in appDataFolder)
            const initUrl = fileId
                ? `${DRIVE_UPLOAD_API}/${fileId}?uploadType=resumable`
                : `${DRIVE_UPLOAD_API}?uploadType=resumable`;

            const initRes = await fetch(initUrl, {
                method: fileId ? "PATCH" : "POST",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json; charset=UTF-8",
                    "X-Upload-Content-Type": "application/zip",
                    "X-Upload-Content-Length": totalSize.toString(),
                },
                body: JSON.stringify(
                    fileId
                        ? { name: BACKUP_FILE_NAME }
                        : { name: BACKUP_FILE_NAME, parents: ["appDataFolder"] }
                ),
            });

            if (!initRes.ok) {
                throw new Error(`Failed to start resumable upload: ${initRes.status} ${await initRes.text()}`);
            }

            const sessionUri = initRes.headers.get("location");
            if (!sessionUri) {
                throw new Error("Google Drive did not return a resumable upload session URI.");
            }

            // 2. Read & upload 2 MB at a time from disk using react-native-fs-turbo
            let offset = 0;
            while (offset < totalSize) {
                const length = Math.min(CHUNK_SIZE, totalSize - offset);
                const base64Chunk = await RNFS.read(FilecleanPath, length, offset, "base64");
                const binaryChunk = this.base64ToUint8Array(base64Chunk);

                const endByte = offset + binaryChunk.byteLength - 1;
                onProgress?.(totalSize.procent(offset));
                const chunkRes = await fetch(sessionUri, {
                    method: "PUT",
                    headers: {
                        "Content-Length": binaryChunk.byteLength.toString(),
                        "Content-Range": `bytes ${offset}-${endByte}/${totalSize}`,
                    },
                    body: binaryChunk.buffer as ArrayBuffer,
                });

                // 308 = Resume Incomplete (more chunks left), 200/201 = Upload complete
                if (chunkRes.status !== 308 && chunkRes.status !== 200 && chunkRes.status !== 201) {
                    throw new Error(`Chunk upload failed at offset ${offset}: ${chunkRes.status} ${await chunkRes.text()}`);
                }

                offset += binaryChunk.byteLength;
            }

            return true;
        } catch (e) {
            console.error("Google Drive zip upload error:", e);
            return false;
        }
    }



    /**
     * GET: Downloads Novelo_Backup.zip from Google Drive to cache and returns its local file path
     */
    async getBackupZip(): Promise<string | null> {
        const accessToken = await this.getDriveAccessToken();
        if (!accessToken) return null;

        const destPath = `${RNFS.CachesDirectoryPath}/${BACKUP_FILE_NAME}`;

        try {
            const existing = await this.getBackupInfo();
            if (!existing?.id) {
                console.warn("No Novelo_Backup.zip found on Google Drive.");
                return null;
            }

            if (RNFS.exists(destPath)) {
                RNFS.unlink(destPath);
            }

            const downloadRes = await RNFS.downloadFile({
                fromUrl: `${DRIVE_API}/${existing.id}?alt=media`,
                toFile: destPath,
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }).promise;

            if (downloadRes.statusCode !== 200) {
                throw new Error(`Drive download failed: ${downloadRes.statusCode}`);
            }

            return destPath;
        } catch (e) {
            console.error("Google Drive zip download error:", e);
            return null;
        }
    }
}
