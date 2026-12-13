import * as React from 'react';
import { FaSearch, FaBars } from 'react-icons/fa';
import '../css/library.css'
import { useEffect, useContext, useRef } from 'react';
import appContext from '../Context';
import { IOnlineParser } from '../cl/onlineParserTranslator';
import { Link, useNavigate } from 'react-router-dom';
import usestate from '@alentoma/usestate';
import FloatingMenu from './UI/floatingMenu';
import { DetaliItemSettings, LightItem } from '../cl'
import ToggleItem from './UI/toggleItem';
import EncryptedLink, { parseLink } from './UI/encryptedLink';
import { AiFillAndroid } from "react-icons/ai";
import ImageRendere from './UI/image';
import Loader from './loader';



export default () => {
    const context = useContext(appContext);
    const navigate = useNavigate();
    const state = usestate({
        loading: false
    })

    const removeLibrary = (item: DetaliItemSettings) => {
        state.loading = true;
        context.repository.favoritNovels.removeAt(context.repository.favoritNovels.findIndex(x => x.novel == item.novel))
        state.loading = false;
        return false
    }


    const read = async (item: DetaliItemSettings) => {
        state.loading = true;
        var parser = context.parsers.find(x => x.name === item.parserName);
        if (parser) {
            var novel = await parser.getNovel(item.novel);
            if (novel && novel.chapters.length > 0) {
                const path = parseLink("/chapter", [item.title], [novel.chapters[item.chapterIndex].chapterUrl, item.novel, item.parserName], true);
                navigate(path);

            }
        }

        return false
    }



    return (
        <div className="library">
            <h2 className='title'> Library </h2>
            <p className='undertitle'> Track your progress as you read. </p>
            <Loader isLoading={state.loading} />
            {
                !state.loading ? (

                    <div className="products">
                        {
                            context.repository.favoritNovels.map(x => (
                                <div className='product'>
                                    <EncryptedLink to={"/detail"} args={[x.title]} title={x.title} encryptedArgs={[x.novel, x.parserName]} >
                                        <ImageRendere imageItem={{ ...x, parserName: "NovelInformation" }} />
                                        <div>
                                            <p className='title'>{x.title}</p>
                                            <div>
                                                <p className='undertitle'>CurrentChapter:</p>
                                                <p className='undertitle'>{x.chapterIndex +1}</p>
                                            </div>
                                            <div>
                                                <p className='undertitle'>Source:</p>
                                                <p className='undertitle'>{context.parsers.find(p=> p.name === x.parserName)?.displayName}</p>
                                            </div>

                                        </div>
                                    </EncryptedLink>
                                    <div className='bottom'>
                                        <button onClick={(e) => removeLibrary(x)} className='btn'> Remove From Library </button>
                                        <button onClick={() => read(x)} className='btn'> Read </button>
                                    </div>
                                </div>
                            ))
                        }

                    </div>
                ) : null
            }
        </div>
    )
}