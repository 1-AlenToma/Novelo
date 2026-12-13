import * as React from 'react';
import { FaSearch, FaBars, FaInfo } from 'react-icons/fa';
import { BsFillGearFill } from "react-icons/bs";
import { AiFillAndroid, AiFillHome } from "react-icons/ai";
import { BiArrowBack } from "react-icons/bi";
import { useEffect, useContext } from 'react';
import appContext from '../Context';
import { v4 as uuidv4 } from 'uuid';
import { IOnlineParser } from '../cl/onlineParserTranslator';
import useState from '@alentoma/usestate';
import { Chapter, DetaliItem, HttpClient, LightItem, NovelReviews, Section, NovelReaderSettings, DetaliItemSettings } from '../cl';
import Loader from './loader'
import ScrollableDiv from './scrollableDiv';
import { Link, useNavigate } from 'react-router-dom';
import usestate from '@alentoma/usestate';
import ImageRendere from './UI/image';
import { Tab, Tabs, TabList, TabPanel } from 'react-tabs';
import ItemList from './UI/itemList';
import EncryptedLink, { parseLink } from './UI/encryptedLink';
import '../css/genres.css';
import FloatingMenu from './UI/floatingMenu';
import ToggleItem from './UI/toggleItem';
import ScrollBooster from 'scrollbooster';
import { MenuItem, Select, Slider, Switch, LinearProgress } from '@mui/material';
import ItemListIncPagination from './UI/itemListIncPagination'
import { LoadingButton } from '@mui/lab';
import useParams from './UI/useParams';



export default () => {
    const context = useContext(appContext);
    const params = useParams<{ q?: string }>()
    var state = useState({
        loading: true,
        data: [] as LightItem[],
        text: params.q ?? "",
        universalSearch: false,
        progress: 0
    })

    const timer = React.useRef(undefined as any)

    const load = async () => {
        state.loading = true;
        state.progress = 0;
        var parser = !state.universalSearch ? [context.currentParser] : context.parsers;
        var data = [] as LightItem[];
        if (!state.text.isEmptyOrSpaces()) {
            await parser.asyncForeach(async (x, i) => {
                var filter = x.defaultFilter();
                filter.title = state.text;
                var d = await x.search(filter, 1);
                if (d && d.length > 0)
                    data = [...data, ...d];
                state.progress = (parser.length / parseFloat((i + 1).toString())) * 100;
            });
            state.progress = 100;
        }

        state.data = data;
        state.loading = false;
    }


    useEffect(() => {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => {
            load();
        }, 500);
    }, [state.universalSearch, state.text])

    return (
        <div className='genres'>

            <h2 className='title'>Advanced Search</h2>
            <div className='searchContainer search'>
                <div>
                    <input type="text" placeholder='Search here..' value={state.text} onChange={(e) => state.text = e.target.value} />
                    <LoadingButton loading={state.loading} loadingPosition="start" style={{ color: "red" }} endIcon={<FaSearch color='gray' />} />

                </div>
                <Switch checked={state.universalSearch} onChange={() => state.universalSearch = !state.universalSearch} />
                <p>UniveralSearch - Search through all parsers</p>
            </div>
            {
                state.loading && state.universalSearch ? (
                    <LinearProgress variant="buffer" value={state.progress} />
                ) : null
            }


            <ItemListIncPagination className='products' endreached={() => {

            }} items={state.data} renderItem={(x, i) => (
                <div className='product' key={x.novel}>
                    <EncryptedLink to={"/detail/"} args={[x.title]} encryptedArgs={[x.novel, x.parserName]}>
                        <>
                            <ImageRendere imageItem={x} />
                            {
                                state.universalSearch ? (
                                    <div className='footer'>
                                        {
                                            context.parsers.find(a => a.name === x.parserName)?.displayName
                                        }
                                    </div>
                                ) : null
                            }
                        </>
                    </EncryptedLink>

                    <EncryptedLink to={"/detail/"} args={[x.title]} encryptedArgs={[x.novel, x.parserName]}>
                        <p>{x.title}</p>
                    </EncryptedLink>

                </div>
            )} >

            </ItemListIncPagination>



        </div>
    )
}