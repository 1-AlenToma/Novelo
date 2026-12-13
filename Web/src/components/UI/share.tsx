import * as React from 'react';
import {
    EmailShareButton,
    FacebookShareButton,
    HatenaShareButton,
    InstapaperShareButton,
    LineShareButton,
    LinkedinShareButton,
    LivejournalShareButton,
    MailruShareButton,
    OKShareButton,
    PinterestShareButton,
    PocketShareButton,
    RedditShareButton,
    TelegramShareButton,
    TumblrShareButton,
    TwitterShareButton,
    ViberShareButton,
    VKShareButton,
    WhatsappShareButton,
    WorkplaceShareButton
} from "react-share";
import Dialog from './dialog';
type Share = "FaceBook" | "Reddit" | "Twitter" | "Email";
export default ({ url, shareBtn, visible, onChange }: { url: string, shareBtn: Share[], visible: boolean, onChange: (visible: boolean) => void }) => {

    const share = () => {
        url = url.uri(window.location.origin);

        return shareBtn.map((x, i) => {
            switch (x) {
                case "Email":
                    return <EmailShareButton key={x + 1} url={url} ><a className='btn'>Email</a></EmailShareButton>
                case "FaceBook":
                    return <FacebookShareButton key={x + 1} url={url}><a className='btn'>Facebook</a></FacebookShareButton>
                case "Reddit":
                    return <RedditShareButton key={x + 1} url={url}><a className='btn'>Reddit</a></RedditShareButton>
                case "Twitter":
                    return <TwitterShareButton key={x + 1} url={url}><a className='btn'>Twitter</a></TwitterShareButton>
                default:
                    return undefined;
            }
        }).filter(x => x !== undefined);
    }

    if (url === undefined || url.isEmptyOrSpaces())
        return null;

    return (
        <Dialog visible={visible} onClose={() => onChange(false)} title='Share' actions={[
            {
                text: "Close",
                action: () => onChange(false)
            }
        ]} >
            <div style={{ minWidth: 150 }}>
                {share()}
            </div>
        </Dialog>
    )

}