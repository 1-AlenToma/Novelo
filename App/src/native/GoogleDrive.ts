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
     * ADD / UPDATE: Uploads raw Novelo_Backup.zip binary to Google Drive
     */
    async addBackupZip(localZipPath: string): Promise<boolean> {
        const accessToken = await this.getDriveAccessToken();
        if (!accessToken) return false;

        const cleanPath = localZipPath.replace(/^file:\/\//, "");
        if (!RNFS.exists(cleanPath)) {
            console.error("Local backup zip does not exist:", cleanPath);
            return false;
        }

        try {
            // Read the local zip file as a raw binary Blob (no multipart boundary headers)
            const fileUri = `file://${cleanPath}`;
            const fileRes = await fetch(fileUri);
            const blob = await fileRes.blob();

            const existing = await this.getBackupInfo();
            let fileId = existing?.id;

            // Create metadata entry first if backup doesn't exist yet
            if (!fileId) {
                const metaRes = await fetch(DRIVE_API, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: BACKUP_FILE_NAME,
                        parents: ["appDataFolder"],
                    }),
                });

                if (!metaRes.ok) {
                    throw new Error(`Failed to create Drive metadata: ${await metaRes.text()}`);
                }

                const metaData = await metaRes.json();
                fileId = metaData.id;
            }

            // Upload raw zip bytes directly via uploadType=media
            const uploadRes = await fetch(`${DRIVE_UPLOAD_API}/${fileId}?uploadType=media`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/zip",
                },
                body: blob,
            });

            if (!uploadRes.ok) {
                throw new Error(`Drive upload failed: ${uploadRes.status} ${await uploadRes.text()}`);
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
