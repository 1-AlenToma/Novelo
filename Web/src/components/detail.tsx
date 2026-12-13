import * as React from 'react';
import { FaSearch, FaBars, FaInfo, FaShareAlt } from 'react-icons/fa';
import { useEffect, useContext } from 'react';
import appContext from '../Context';
import { v4 as uuidv4 } from 'uuid';
import { IOnlineParser } from '../cl/onlineParserTranslator';
import useState from '@alentoma/usestate';
import { Chapter, DetaliItem, DetaliItemSettings, DetaliItemType, HttpClient, LightItem, NovelReviews, Section } from '../cl';
import Loader from './loader'
import ScrollableDiv from './scrollableDiv';
import { Link, useNavigate } from 'react-router-dom';
import '../css/detail.css'
import usestate from '@alentoma/usestate';
import ImageRendere from './UI/image';
import { Tab, Tabs, TabList, TabPanel } from 'react-tabs';
import ItemList from './UI/itemList';
import EncryptedLink, { parseLink } from './UI/encryptedLink';
import '../css/home.css';
import useParams from './UI/useParams';
import ConfirmBox from './UI/dialog';


const ItemDesciption = ({ name, value, className }: { name: string, value?: string, className?: string }) => {
    if (!value || value.isEmptyOrSpaces())
        return null;
    var v = value;
    if (/\:[a-zA-Z]/gmi.test(v))
        v = v.replace(":", ": ");

    return (
        <p className={"undertitle " + (className ?? "")}>{name + (name && !name.isEmptyOrSpaces() ? ": " : "")}{v} </p>
    )
}


export default () => {
    const params = useParams<{ id: string, novel: string, parserName: string, selectedIndex?: string }>();
    const context = useContext(appContext);
    const navigation = useNavigate();
    const state = usestate({
        item: undefined as undefined | DetaliItem,
        loading: true,
        cover: "",
        detailLoading: true,
        detail: undefined as undefined | NovelReviews,
        selecetedTab: params.selectedIndex ? parseInt(params.selectedIndex.toString()) : 0,
        recumendations: [] as LightItem[],
        autorData: [] as LightItem[],
        authorLoading: true,
        favorit: false,
        currentParser: undefined as IOnlineParser | undefined,
        favItem: undefined as DetaliItemSettings | undefined,
        cOpen: false,
        confirmed: false,
        moreInfo: undefined as string | undefined
    }, false);

    useEffect(() => {
        if (state.item) {
            const fItem = context.repository.favoritNovels.find(x => x.novel === state.item?.novel);
            if (fItem)
                state.favItem = fItem;
            else state.favItem = undefined;
        }
    }, [state.favorit])


    useEffect(() => {
        (async () => {
            var parser = context.parsers.find(x => x.name == params.parserName);
            state.currentParser = parser;
            if (parser) {
                var item = await parser.getNovel(params.novel);
                state.item = item;
                state.loading = false;
                state.favorit = context.repository.favoritNovels.find(x => x.novel === item.novel) != undefined;
                var detail = item.detaliItemType === DetaliItemType.Novel ? await parser.NovelInformations.getDetaliItem(params.id) : undefined;
                if ((detail === undefined || !detail.genres || detail.genres.length <= 0) && typeof item.info != "string")
                    detail = item.info as NovelReviews;
                else {
                    state.moreInfo = detail?.url;
                    if (detail && detail.genres) {
                        var iInfo = item.info as NovelReviews;
                        if (iInfo && iInfo.genres && iInfo.genres.length > 0) {
                            iInfo.genres.forEach(x => {
                                if (detail && detail.genres && !detail.genres.find(a => a.toLowerCase().indexOf(x.toLowerCase()) !== -1)) {
                                    detail.genres.splice(0, 0, x);
                                }
                            })
                        }
                    }
                }
                state.detail = detail;
                state.detailLoading = false;
                if (detail && detail.recummendations && detail.recummendations.length) {
                    state.recumendations = detail.recummendations;
                }

                if (detail && detail.authorUrl && !detail.authorUrl.isEmptyOrSpaces()) {
                    var aData = await parser.NovelInformations.getByAuthor(detail.authorUrl);
                    state.authorLoading = false;

                    if (aData.length > 0) {
                        state.autorData = aData.filter(x => x.title.indexOf(item.title) === -1);
                    }
                }
            }
        })()
    }, [])

    const clearContent = (): string => {
        if (state.item == undefined)
            return "";
        var str = (state.item.description ?? "").htmlText(true);
        var words = ["Description", "Details", "Synopsis", "Summary"];
        var addHeader = true;
        for (var i = 0; i < words.length; i++)
            if (str.indexOf(words[i]) != -1) {
                addHeader = false;
                break;
            }
        if (addHeader)
            str = "Description " + str;
        var identifiers = ["#Synopsis:", "#Details:", "#Description:", "#Summary:"]
        str = str.replace("Description", "")
            .replace("Details", "")
            .replace("Synopsis", "")
            .replace("Summary", "")
        str = str.split("\n").map(x => `<p>${identifiers.find(a => x == a) ? x.replace(/\#|\:/g, "") : x}</p>`).join("");


        str = `<div class="desciption">${str}</div>`
        return str
    };


    useEffect(() => {
        if (state.confirmed)
            addTofavorit();
    }, [state.confirmed])


    const description = clearContent();

    const read = () => {
        if (state.item && state.item.chapters.length > 0) {
            var detaliItem = context.repository.favoritNovels.find(x => x.novel == state.item?.novel);
            navigation(parseLink("/chapter", [state.item?.title ?? ""], [state.item.chapters[(detaliItem?.chapterIndex ?? 0)].chapterUrl, state.item.novel, state.item.parserName], true));
        }
    }

    const addTofavorit = () => {

        if (state.favorit && !state.confirmed) {
            state.cOpen = true;
            return;
        }
        state.confirmed = false;
        if (state.item && state.item.chapters.length > 0) {
            var detaliItem = context.repository.favoritNovels.find(x => x.novel == state.item?.novel);
            if (detaliItem)
                context.repository.favoritNovels.removeAt(context.repository.favoritNovels.findIndex(x => x.novel == state.item?.novel));
            else context.repository.favoritNovels.push(new DetaliItemSettings(state.item.image, state.item.title, state.item.novel, state.item.parserName, 0, state.item.detaliItemType, true));
        }

        state.favorit = !state.favorit;
    }


    return (
        <div className='detail'>
            <ConfirmBox visible={state.cOpen} title={"Please Confirm"} onClose={() => state.cOpen = false} actions={[
                {
                    text: "YES",
                    action: () => {
                        state.confirmed = true;
                        state.cOpen = false;
                    },
                },
                {
                    text: "NO",
                    action: () => state.cOpen = false
                }
            ]}>
                Removing this will delete all you progress so far. Are you sure?
            </ConfirmBox>
            <Loader isLoading={state.loading} />
            {
                state.item != undefined ? (
                    <div className='cover' >
                        <ImageRendere imageItem={state.item} finaleSize={true} onLoaded={url => state.cover = url} />
                        <ScrollableDiv className='novelDetail'>
                            <div>
                                <p className='title'>{state.item?.title}</p>
                                <Loader isLoading={state.detailLoading} />
                                {
                                    state.detail ? (
                                        <>
                                            <ItemDesciption name={context.currentLanguage.author} value={state.detail.author} />
                                            <ItemDesciption name={context.currentLanguage.alternativeNames} value={state.detail.alternativeNames} />
                                            <ItemDesciption name={context.currentLanguage.languageLabel} value={state.detail.lang} />
                                            <ItemDesciption name={""} value={state.detail.completed} />
                                            <ItemDesciption name={context.currentLanguage.rate} value={state.detail.uvotes} />
                                            <ItemDesciption name={"Chs"} value={state.item.chapters.length.toString()} />
                                            {
                                                state.favItem && state.item && state.item.chapters.length > 0 ? (
                                                    <ItemDesciption name={"CurrentProgress"} value={(state.favItem.chapterIndex + 1) + "/" + state.item.chapters.length} />
                                                ) : null
                                            }
                                            <ItemDesciption name={"Parser"} value={context.parsers.find(x => x.name === state.item?.parserName)?.displayName} />
                                            {
                                                state.detail.genres && state.detail.genres.length > 0 && state.currentParser !== undefined ? (
                                                    <p className='undertitle flex'>{context.currentLanguage.genres + ": "}
                                                        {
                                                            state.detail.genres.map((x, i) => (
                                                                <span key={i + x}>
                                                                    {
                                                                        state.currentParser?.parserSearchSettings.genres?.values?.find(a => a.name.toLowerCase().indexOf(x.toLowerCase()) !== -1) ? (
                                                                            <EncryptedLink title={x} className='btn' to={"/Genres"} args={[state.currentParser?.parserSearchSettings.genres?.values?.find(a => a.name.toLowerCase().indexOf(x.toLowerCase()) !== -1)?.value]} >{x}</EncryptedLink>
                                                                        ) : (
                                                                            <a key={x} className='btn disabled'>
                                                                                {x}
                                                                            </a>
                                                                        )
                                                                    }
                                                                </span>

                                                            ))
                                                        }
                                                    </p>
                                                ) : null
                                            }

                                        </>
                                    ) : null
                                }


                            </div>
                            <div className='flex'>
                                <EncryptedLink to='/share' disablenavigation={true} onClick={() => context.share(parseLink("/detail", [params.id], [params.novel, params.parserName], true))} className='btn read'><FaShareAlt  color="white"  /></EncryptedLink>
                                <EncryptedLink to='/chapter' disablenavigation={true} onClick={read} className='btn read'>Read</EncryptedLink>
                                <EncryptedLink to='/addChapter' disablenavigation={true} onClick={addTofavorit} className='btn read'>{state.favorit ? "Remove from Library" : "Add to Library"}</EncryptedLink>


                                {
                                    state.moreInfo ? (
                                        <a href={state.moreInfo} target="_blank" className='btn read'> View on NovelUpdates </a>
                                    ) : null
                                }
                            </div>

                        </ScrollableDiv>
                        <div className='blur' style={{ backgroundImage: `url("${state.cover}")` }} />

                    </div>
                ) : null
            }

            <Tabs selectedIndex={state.selecetedTab} onSelect={(i) => {
                state.selecetedTab = i;
                navigation(`/detail/${params.id + "/" + params.o.novel + "/" + params.o.parserName + "/" + i}`);

            }}>
                <TabList>
                    <Tab><FaInfo color='black' size={20} /></Tab>
                    <Tab><FaBars color='black' size={20} /></Tab>
                </TabList>

                <TabPanel>
                    <h4 className='contentTitle'>{"Summary"}</h4>
                    <p className='content' dangerouslySetInnerHTML={{ __html: description ?? "" }}>
                    </p>

                    {
                        state.detail && state.detail.tags && state.detail.tags.length > 0 ? (
                            <>
                                <h4 className='contentTitle'>{"Tags"}</h4>
                                <ScrollableDiv>
                                    <p className='undertitle flex'>
                                        {
                                            state.detail.tags.map(x => (
                                                <a key={x} className='btn'>
                                                    {x}
                                                </a>
                                            ))
                                        }
                                    </p>
                                </ScrollableDiv>
                            </>
                        ) : null
                    }
                    <div className='products'>
                        {
                            state.recumendations.length > 0 ? (

                                <div className='section'>
                                    <h4 className='contentTitle'>{context.currentLanguage.recommendations}</h4>
                                    <ScrollableDiv>
                                        {state.recumendations.map(x => (
                                            <div className='product' key={x.novel}>
                                                <EncryptedLink to={"/advancedSearch"} title={"Search for " + x.title} clean={true} encryptedArgs={[x.title]}>
                                                    <ImageRendere imageItem={{ ...x, parserName: "NovelInformation" }} />
                                                </EncryptedLink>

                                                <EncryptedLink to={"/detail/"} args={[x.title]} encryptedArgs={[x.novel, x.parserName]}>
                                                    <p>{x.title}</p>
                                                </EncryptedLink>
                                            </div>
                                        ))}
                                    </ScrollableDiv>
                                </div>

                            ) : null
                        }

                        {
                            state.autorData.length > 0 ? (
                                <div className='section'>
                                    <h4 className='contentTitle'>{context.currentLanguage.SameAuthor}</h4>
                                    <ScrollableDiv>
                                        {state.autorData.map(x => (
                                            <div className='product' key={x.novel}>
                                                <EncryptedLink to={"/advancedSearch"} title={"Search for " + x.title} clean={true} encryptedArgs={[x.title]}>
                                                    <ImageRendere imageItem={{ ...x, parserName: "NovelInformation" }} />
                                                    <p>{x.title}</p>
                                                </EncryptedLink>
                                            </div>
                                        ))}
                                    </ScrollableDiv>
                                </div>
                            ) : null
                        }
                    </div>
                </TabPanel>
                <TabPanel>
                    {
                        state.item && state.item.chapters && state.item.chapters.length > 0 ? (
                            <ItemList searchKey='name' items={state.item.chapters} renderItem={(x: Chapter) =>
                            (
                                <EncryptedLink clean={true} to='/chapter' args={[x.name]} encryptedArgs={[x.chapterUrl, params.novel, params.parserName]} className='undertitle' title={x.name}>{x.name}</EncryptedLink>
                            )
                            } />
                        ) : null
                    }

                </TabPanel>
            </Tabs>
        </div >
    )
}