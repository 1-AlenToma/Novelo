import * as React from 'react'
import { HttpClient } from '../../cl';
import { ImageHandler } from '../../cl/lightItem';
import OnlineParser from '../../cl/onlineParserTranslator';
import Loader from '../loader';

interface Iimage {
    parserName: string,
    image: string | ImageFunction | ImageHandler,
    title: string
}

type ImageFunction = () => Promise<string>;
export default class ImageRendere extends React.Component<{ imageItem: Iimage, style?: React.CSSProperties, className?: string, finaleSize?: boolean, onLoaded?:(url: string)=> void }, { imageItem: Iimage, imageUrl: any | undefined }>{
    constructor(props: any) {
        super(props);
        this.state = {
            imageItem: this.props.imageItem,
            imageUrl: undefined as any | undefined
        }
    }

    async getImage(img: string) {
        if (!img || img.length <= 3) {

            return require("../../images/empty.jpg");
        } else {
            try {
                //   img = await HttpClient.apiImageToBase64String(img)

                img = HttpClient.compine("imageHandler",
                    "url=" + encodeURIComponent(HttpClient.enscriptString(img) + ".jpg"),
                    "source=" + encodeURIComponent(HttpClient.enscriptString(this.state.imageItem.parserName)),
                    "title=" + encodeURIComponent(HttpClient.enscriptString(this.state.imageItem.title)),
                    "finaleSize=" +  (this.props.finaleSize ? "1" : "0")
                );
            } catch (e) {

            }
        }
        return img;
    }


    async componentDidMount() {
        try {
            var imgUrl = "";
            if (!this.state.imageItem.image || typeof this.state.imageItem.image === "string") {
                imgUrl = await this.getImage(this.state.imageItem.image)
            }
            else {
                var item = this.state.imageItem.image as any;
                var img = ""
                if (item.selector) {
                    img = new OnlineParser().jq(await HttpClient.getHtml(item.url, true)).select(item.selector).attr(item.attr ? item.attr : "src").text(false).uri(item.parserURI);
                } else
                    img = await item();
                imgUrl = await this.getImage(img);

            }

            this.setState({ imageUrl: imgUrl });
            if (this.props.onLoaded)
                this.props.onLoaded(imgUrl);

        } catch (error) {
            console.log(error);
            this.setState({ imageUrl: require("../../images/empty.jpg") });
        }
    }

    render() {

        if (this.state.imageUrl)
            return <img style={this.props.style} alt={this.props.imageItem.title} className={this.props.className} src={this.state.imageUrl} onError={() => this.setState({ imageUrl: require("../../images/empty.jpg") })} />;
        return (
            <div className='loaderImageContainer'>
                <Loader isLoading={true} />
            </div>
        )
    }

}
