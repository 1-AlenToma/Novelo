import * as React from "react";
import { Text, Button, FormItem, TextInput, Loader, Icon, Modal, TouchableOpacity, View } from "react-native-short-style";
import TextInputView from "./TextInputView";
import { Linking } from "react-native";
import DbContext from "../db/dbContext";
import { GoogleDrivefileInfo } from "../Types";

export const AppServer = () => {
    context.useHook("googleDrive.signedIn");
    const state = buildState({
        isLoading: false,
        visible: false,
        uplodedFileInfo: null as GoogleDrivefileInfo | null
    }).ignore("uplodedFileInfo").build();

    useEffect(() => {
        (async () => {
            state.uplodedFileInfo = await context.googleDrive.getBackupInfo();
        })();
    }, [state.isLoading])

    const serverSave = async () => {
        try {
            state.isLoading = true;
            if (!await context.alertDialog.confirm({
                yesText: "Overwrite Backup",
                cancelText: "Cancel",
                title: "Please Confirm",
                message: "This will overwrite your existing cloud backup with your current library data. Are you sure you want to continue?"
            }))
                return;
            await context.batch(async () => {
                console.info("loading server")
                await context.db.uploadDbToServer();

            });
        } catch (e) {
            console.error(e);
        } finally {
            state.isLoading = false
        }
    }

    const localSave = async () => {
        try {

            state.isLoading = true;

            if (!await context.alertDialog.confirm({
                yesText: "Download Backup",
                cancelText: "Cancel",
                title: "Please Confirm",
                message: "This will download your backup and merge it with your current library without deleting existing local books. Do you want to continue?"
            }))
                return;
            await context.batch(async () => {
                console.info("loading local")
                await context.db.downloadDbFromServer();
            });
        } catch (e) {
            console.log(e);
        }
        finally {
            state.isLoading = false;
        }
    }


    return (<>
        <TouchableOpacity
            css="invert settingButton"
            onPress={() => state.visible = true}>
            <Icon
                type="AntDesign"
                name="cloud-server"
                css="invertco"
            />
            <Text>
                Server Backup
                <Text css="desc co-red" ifTrue={!context.googleDrive.signedIn}>{"\n"}SignIn to Connect Novelo to Google drive</Text>
                <Text css="desc co-green" ifTrue={context.googleDrive.signedIn}>{"\n"}Connected Google drive</Text>
                <Text css="desc co-green" ifTrue={context.googleDrive.signedIn && state.uplodedFileInfo != null}>{"\n"}LastUpdate: {new Date(state.uplodedFileInfo?.modifiedTime).toDateString()}</Text>
            </Text>
        </TouchableOpacity>
        <Modal css="he-300 invert" header="Google Drive Sign in" addCloser={true} isVisible={state.visible} onHide={() => state.visible = false}>
            <Loader loading={state.isLoading} text="checking the server">
                <Text>Once signed in, Novelo automatically backs up your library once a day.</Text>
                <View css="invert fl-1 ali-flex-end">
                    <View css="fl-1 he-100% wi-100% juc-center ali-center" ifTrue={!context.googleDrive.signedIn}>
                        <Button icon={<Icon type="AntDesign" name="login" />} onPress={() => context.googleDrive.signIn()} text="Sign in to google drive" css="par-5" />
                    </View>
                    <View css="he-100% wi-100% juc-center ali-center" ifTrue={context.googleDrive.signedIn}>
                        <Button icon={<Icon type="AntDesign" name="logout" />} onPress={() => context.googleDrive.signOut()} text="Sign Out" css="par-5" />
                        <Button icon={<Icon type="Entypo" name="save" />} onPress={localSave} text="Sync server to local" css="mal-5 par-5" />
                        <Button icon={<Icon type="Entypo" name="save" />} onPress={serverSave} text="Sync local to server" css="mal-5 par-5" />
                    </View>
                </View>
            </Loader>
        </Modal>
    </>
    )
}