import * as React from 'react';
import { FaSearch, FaBars, FaInfo, FaWordpress, FaShareAlt } from 'react-icons/fa';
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
import { Link, useNavigate, } from 'react-router-dom';
import usestate from '@alentoma/usestate';
import ImageRendere from './UI/image';
import { Tab, Tabs, TabList, TabPanel } from 'react-tabs';
import ItemList from './UI/itemList';
import EncryptedLink, { parseLink } from './UI/encryptedLink';
import '../css/chapter.css';
import FloatingMenu from './UI/floatingMenu';
import ToggleItem from './UI/toggleItem';
import ScrollBooster from 'scrollbooster';
import { Button, MenuItem, Select, Slider, Switch } from '@mui/material';
import ItemListIncPagination from './UI/itemListIncPagination'
import useParams from './UI/useParams'
import { TextReplacment } from '../cl';
import Dialog from './UI/dialog';
import Highlighter from './UI/highlight'
import Share from './UI/share';

export default () => {
    const params = useParams<{ id: string, chapterUrl: string, novel: string, parserName: string }>();
    const context = useContext(appContext);
    const navigate = useNavigate();
    const state = useState({
        loading: true,
        item: undefined as DetaliItem | undefined,
        chapter: undefined as Chapter | undefined,
        textArray: [] as { chapter: Chapter, content: string[], index: number }[],
        selecetdIndex: -1,
        showProperties: false,
        windowSize: { height: 0, width: 0 },
        init: false,
        ...NovelReaderSettings.default(),
        fontsVisible: true,
        detaliItem: undefined as undefined | DetaliItemSettings,
        currentParser: undefined as IOnlineParser | undefined,
        refresh: false
    }, false);
    const textReplacment = useState({
        txt: new TextReplacment("", params.novel)
    });


    const options = context.currentLanguage.novelReaderTextSelectionMenus;
    const addingBehavior = React.useRef(undefined as "Next" | "Prev" | undefined);
    const timeout = React.useRef(undefined as any);
    const scrollEnableTimeout = React.useRef(undefined as any);
    const scrollEnable = React.useRef(false);
    const textSelectionMenu = React.useRef<HTMLElement>();
    const selectedTextElement = React.useRef<{ width: number, height: number, left: number, right: number, top: number, bottom: number, x: number, y: number, text: string }>();
    const extractText = async (html: string) => {
        if (state.selecetdIndex < 0)
            return;
        var txtArray = [] as string[];
        var container = html.toHtml();
        container.cleanInnerHTML();
        var text = container.text(true).replace(/(?=&)(.*?)(;)/g, "").replace(/[;]/g, "");


        if (state.detaliItem && state.detaliItem.textReplacment.length) {
            state.detaliItem.textReplacment.forEach(x => {
                var regexp = new RegExp(HttpClient.escapeRegex(x.editText), "gi");
                text = text.replace(regexp, x.edithWith ?? "");
            });
        }



        if (!context.repository.novelReaderSettings.useAppSentianceBreaker) {
            text.split(/\n/g)?.forEach((x, index) => {
                var text = x?.trim() ?? "";
                if (text && text.length > 1)
                    txtArray.push(text);
            });
        } else {
            txtArray = text.formatText(context.repository.novelReaderSettings.maxCharLength ?? 100);
        }

        return txtArray;
    }


    const clearSelection = () => {
        if (textSelectionMenu.current)
            textSelectionMenu.current.style.display = "none";
        selectedTextElement.current = undefined;
        textReplacment.txt.editText = "";
        textReplacment.txt.color = undefined;
        textReplacment.txt.edithWith = undefined;
    }


    const onMenuClick = (item: { text: string, id: string }) => {
        if (item.id == "Replace") {
            if (!state.detaliItem) {
                context.alert("This function only available when the novel is added to your library, Please add the current novel to your libray");
                return;
            } else if (state.useAppSentianceBreaker) {
                context.alert("This function only available when Use NovelManager Sentence Splitter is unchecked, You can use Use NovelManager Sentence Splitter after finishing replacing the content");
                return;
            }
            textReplacment.txt.editText = textReplacment.txt.edithWith = selectedTextElement.current?.text ?? "";
        }
    }

    useEffect(() => {
        if (state.refresh)
            state.refresh = false;
    }, [state.refresh])

    useEffect(() => {
        if (textSelectionMenu.current) {
            if (selectedTextElement.current) {
                textSelectionMenu.current.style.top = (selectedTextElement.current.bottom) + "px";
                textSelectionMenu.current.style.left = selectedTextElement.current.x + "px";
                textSelectionMenu.current.style.display = "flex";
            } else {
                clearSelection();
            }
        }
    }, [selectedTextElement.current])

    context.addEvent("ScrollEnd", "Chapters", () => {
        if (scrollEnable.current)
            next();
    });

    context.addEvent("WindowClick", "Chapters", (e: any) => {

    });

    context.addEvent("ScrollStart", "Chapters", () => {
        if (scrollEnable.current)
            prev();
    });

    context.addEvent("SelectionChange", "Chapters", (e: any) => {
        var target = e.range.commonAncestorContainer?.parentElement as HTMLElement;
        if (!target || !target.closest || e.text.length <= 2 || target.closest(".content") === null) {
            if (target.closest && target.closest(".textSelectionMenu") == null && target.closest(".MuiPaper-root") === null) {
                clearSelection();
            }
            return;
        }
        e.rect.text = e.text;
        selectedTextElement.current = e.rect as any;
    });

    useEffect(() => {
        if (!state.init)
            return;
        clearTimeout(timeout.current);
        timeout.current = setTimeout(() => {
            context.repository.novelReaderSettings.backGroundColor = state.backGroundColor;
            context.repository.novelReaderSettings.margin = state.margin;
            context.repository.novelReaderSettings.fontFamily = state.fontFamily;
            context.repository.novelReaderSettings.fontSize = state.fontSize;
            context.repository.novelReaderSettings.pitch = state.pitch;
            context.repository.novelReaderSettings.rate = state.rate;
            context.repository.novelReaderSettings.voice = state.voice;
            if (context.repository.novelReaderSettings.useAppSentianceBreaker != state.useAppSentianceBreaker || state.maxCharLength != context.repository.novelReaderSettings.maxCharLength) {
                context.repository.novelReaderSettings.maxCharLength = state.maxCharLength;
                context.repository.novelReaderSettings.useAppSentianceBreaker = state.useAppSentianceBreaker;
                loadChapter(true); // reload
            }
        }, 500);
    }, [state.backGroundColor, state.margin, state.fontFamily, state.fontSize, state.pitch, state.rate, state.voice, state.useAppSentianceBreaker, state.maxCharLength])

    const loadChapter = async (clearAll?: boolean) => {
        try {
            state.loading = true;
            if (!clearAll && state.textArray.find(x => x.index == state.selecetdIndex))
                return;
            if (state.item && state.currentParser) {

                var ch = state.item.chapters[state.selecetdIndex];
                state.chapter = ch;
                if (ch && state.init) {
                    navigate(parseLink("/chapter", [state.item.title], [ch.chapterUrl, state.item.novel, params.parserName], true));
                }
                var content = (await state.currentParser.getChapter(ch.chapterUrl)) as string;
                var data = await extractText(content);

                if (data && ch)
                    if (addingBehavior.current === "Next" && clearAll !== true) {
                        state.textArray.push({ chapter: ch, content: data, index: state.selecetdIndex });
                        addingBehavior.current = undefined;
                    }
                    else {
                        if (addingBehavior.current !== "Prev" || clearAll === true || state.textArray.length <= 0 || state.selecetdIndex <= 0) {
                            context.scrollTo(0, 0);
                            state.textArray = [];
                            state.textArray = [{ chapter: ch, content: data, index: state.selecetdIndex }];
                            addingBehavior.current = undefined;
                        } else {
                            state.textArray.splice(0, 0, { chapter: ch, content: data, index: state.selecetdIndex });
                        }
                    }
            }
        } finally {
            state.loading = false;
            state.init = true;
            if (clearAll)
                state.refresh = true;
        }
    }

    function hexToRgb(hex: string, o: number) {
        var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        var item = result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;

        if (item)
            return `rgb(${item.r},${item.g},${item.b}, ${o})`
        return hex
    }


    const htmlStyle = () => {
        var item = {
            fontSize: state.fontSize,
            backgroundColor: state.backGroundColor,
            color: NovelReaderSettings.backGroundColor.find(x => x.backGroundColor == state.backGroundColor)?.color ?? "black",
            paddingBottom: 5,
            paddingLeft: state.margin,
            paddingRight: state.margin,
        } as any;
        var centerDiv = document.querySelector(".center") as HTMLElement | null;
        if (centerDiv)
            centerDiv.style.backgroundColor = hexToRgb(state.backGroundColor, 0.9);
        return item;
    };


    useEffect(() => {
        if (state.selecetdIndex < 0)
            return;
        if (state.detaliItem)
            state.detaliItem.chapterIndex = state.selecetdIndex;
        loadChapter();
    }, [state.selecetdIndex])

    useEffect(() => {
        clearTimeout(scrollEnableTimeout.current)
        if (state.loading)
            scrollEnable.current = false;
        else {
            scrollEnableTimeout.current = setTimeout(() => {
                scrollEnable.current = true;
            }, 300);
            if (addingBehavior.current === "Prev") {
                var content = document.querySelectorAll(".center .chapterContent")[1]?.children[0]?.getBoundingClientRect();
                if (content)
                    context.scrollTo(content.height, 0);
            }
            addingBehavior.current = undefined;

        }
    }, [state.loading])

    const next = (behavior?: boolean) => {
        addingBehavior.current = behavior === undefined || behavior == true ? "Next" : undefined;
        if (state.item && state.selecetdIndex + 1 < state.item.chapters.length)
            state.selecetdIndex++;
    }

    const prev = (behavior?: boolean) => {
        addingBehavior.current = behavior === undefined || behavior == true ? "Prev" : undefined;
        if (state.item && state.selecetdIndex - 1 >= 0)
            state.selecetdIndex--;
    }

    const to = (index: number, behavior?: boolean) => {
        addingBehavior.current = undefined;
        state.selecetdIndex = index;

    }



    useEffect(() => {
        (async () => {
            var parser = context.parsers.find(x => x.name === params.parserName);
            state.currentParser = parser;

            if (parser) {
                (state as any).setValue({ ...context.repository.novelReaderSettings });
                var item = await parser.getNovel(params.novel);
                var dItem = context.repository.favoritNovels.find(x => x.novel == item.novel);
                state.item = item;
                state.loading = false;
                var selectedIndex = 0;
                if (params.chapterUrl !== undefined)
                    selectedIndex = item.chapters.findIndex(x => params.chapterUrl === x.chapterUrl);


                if (dItem) {
                    dItem.chapterIndex = selectedIndex;
                    state.detaliItem = dItem;
                }

                state.selecetdIndex = selectedIndex;
            }
        })();
        return () => {
            context.removeEvent("ScrollEnd", "Chapters");
            context.removeEvent("ScrollStart", "Chapters");
            context.removeEvent("SelectionChange", "Chapters");
            context.removeEvent("WindowClick", "Chapters");
            var centerDiv = document.querySelector(".center") as HTMLElement | null;
            if (centerDiv)
                centerDiv.style.backgroundColor = "unset";
        };
    }, []);

    if (!state.currentParser)
        return null;

    return (
        <>

            <div className='chapterContent' style={{ border: "none", display: state.fontsVisible ? "unset" : "none" }}>
                <ToggleItem followPosition={true} position="Left" className='lbtnBelwoChapters' handler={(
                    <a className='btn' title='Chapters'> <FaBars size={25} color='white' /></a>
                )}>
                    <>
                        {
                            state.item && state.item.chapters && state.item.chapters.length > 0 ? (
                                <ItemListIncPagination className='chapters' items={state.item.chapters} renderItem={(x, index) => (
                                    <EncryptedLink onClick={() => to(index, false)} className={"link undertitle " + (x.chapterUrl == state.chapter?.chapterUrl ? "selected" : "")}
                                        to="/chapter/" args={[params.id]} encryptedArgs={[x.chapterUrl ?? "", state.item?.novel ?? "", state.item?.parserName]}>
                                        {x.name}
                                    </EncryptedLink>
                                )} />
                            ) : null

                        }
                    </>
                </ToggleItem>

                <ToggleItem className='lbtnBelwoChapters' followPosition={true} position="Left" handler={(
                    <a className='btn' title='Font Settings' ><BsFillGearFill color='white' size={25} className='lbtn' ></BsFillGearFill></a>
                )}>
                    <div className='fonts' >
                        <div>
                            <label className='undertitle'>{context.currentLanguage.color}:</label>
                            <Select value={state.backGroundColor} onChange={(e) => {
                                state.backGroundColor = e.target.value as string;
                            }}>
                                {
                                    NovelReaderSettings.backGroundColor.map((x, i) => (
                                        <MenuItem key={i} value={x.backGroundColor}>{x.name}</MenuItem>
                                    ))
                                }
                            </Select>
                        </div>
                        <div>
                            <label className='undertitle'>{context.currentLanguage.fontFamily}:</label>
                            <Select value={state.fontFamily} onChange={(e) => {
                                state.fontFamily = e.target.value as string;
                            }}>
                                {
                                    Object.keys(NovelReaderSettings.fontFamily).map((x, i) => (
                                        <MenuItem key={x} value={x}>{x}</MenuItem>
                                    ))
                                }
                            </Select>
                        </div>
                        <div>
                            <label className='undertitle'>{context.currentLanguage.fontSize}:</label>
                            <div>
                                <Slider
                                    aria-label="Temperature"
                                    value={state.fontSize}
                                    valueLabelDisplay="auto"
                                    step={2}
                                    marks
                                    min={18}
                                    max={40}
                                    onChange={(e, value) => state.fontSize = (value as number)}
                                />
                            </div>
                        </div>
                        <div>
                            <label className='undertitle'>{context.currentLanguage.margins}:</label>
                            <div>
                                <Slider
                                    aria-label="Temperature"
                                    value={state.margin}
                                    valueLabelDisplay="auto"
                                    step={10}
                                    marks
                                    min={10}
                                    max={60}
                                    onChange={(e, value) => state.margin = (value as number)}
                                />
                            </div>
                        </div>
                        <div>
                            <label className='undertitle'>{context.currentLanguage.useAppSentenceSplitter}:</label>
                            <div>
                                <Switch checked={state.useAppSentianceBreaker} onChange={() => state.useAppSentianceBreaker = !state.useAppSentianceBreaker} />
                            </div>
                        </div>
                        {
                            state.useAppSentianceBreaker ? (
                                <div>
                                    <label className='undertitle'>{context.currentLanguage.maxCharLength}:</label>
                                    <div>
                                        <Slider
                                            aria-label="Temperature"
                                            value={state.maxCharLength}
                                            valueLabelDisplay="auto"
                                            step={20}
                                            marks
                                            min={100}
                                            max={500}
                                            onChange={(e, value) => state.maxCharLength = (value as number)}
                                        />
                                    </div>
                                </div>
                            ) : null
                        }
                    </div>
                </ToggleItem>

                <EncryptedLink to="/" title='Home' className='btn'><AiFillHome size={25} color='white' /></EncryptedLink>
                <EncryptedLink to="/detail" clean={true} title={"Go back to" + state.item?.title} args={[params.id]} encryptedArgs={[params.novel, params.parserName]} className='btn'><BiArrowBack size={25} color='white' /></EncryptedLink>
                <EncryptedLink to="/" disablenavigation={true} onClick={() => context.share(parseLink("/detail", [params.id], [params.novel, params.parserName], true))} title='Share' className='btn'><FaShareAlt size={25} color='white' /></EncryptedLink>
                {
                    state.detaliItem && state.detaliItem.textReplacment.length > 0 ? (
                        <ToggleItem className='lbtnBelwoChapters' followPosition={true} position="Left" handler={(
                            <a className='btn' title='Font Settings' ><FaWordpress color='white' size={25} className='lbtn' ></FaWordpress></a>
                        )}>
                            <>
                                {
                                    !state.refresh ? (
                                        <ItemListIncPagination className='chapters' items={state.detaliItem.textReplacment} renderItem={(x, index) => (
                                            <div className='grid-column-2'>
                                                <p className='link undertitle'> {x.editText + " => "}{x.edithWith} </p>
                                                <a className="btn" onClick={() => {
                                                    if (state.detaliItem)
                                                        state.detaliItem.textReplacment.removeAt(index);
                                                    loadChapter(true);
                                                }}>DELETE</a>
                                            </div>
                                        )} />
                                    ) : null
                                }
                            </>
                        </ToggleItem>
                    ) : null
                }

            </div>
            <div style={{ ...htmlStyle() }} className={"chapterContent " + (NovelReaderSettings.fontFamily as any)[state.fontFamily]} onClick={() => {
                state.fontsVisible = !state.fontsVisible
            }}>
                {

                    state.textArray.map((x, i) => (
                        <div key={i + "-p-"}>
                            <div className='chapterHeader'>
                                <div>
                                    <p onClick={() => {
                                        navigate(parseLink("/detail", [params.id], [params.novel, params.parserName], true));
                                    }} className='bookTitle'>{state.item?.title}</p>
                                    <p style={{ color: NovelReaderSettings.backGroundColor.find(x => x.backGroundColor == state.backGroundColor)?.color ?? "unset" }} className='undertitle'>{x.chapter.name}</p>
                                </div>
                            </div>
                            <div className='content' >

                                {
                                    x.content.map((c, index) => (
                                        <Highlighter key={i + "-c-" + index} text={c} options={state.detaliItem?.textReplacment.filter(x => x.edithWith != undefined && x.color != undefined)} />
                                    ))

                                }


                            </div>
                        </div>
                    ))
                }
                <Loader isLoading={state.loading} />
            </div>
            <div ref={x => textSelectionMenu.current = x ?? textSelectionMenu.current} className='textSelectionMenu'>
                {
                    options.map(x => (
                        <Button onClick={() => onMenuClick(x)} key={x.id} className='btn'> {x.text} </Button>
                    ))
                }
            </div>
            <Dialog visible={!textReplacment.txt.editText.isEmptyOrSpaces()} note={context.currentLanguage.textReplacement.title.note} title={context.currentLanguage.textReplacement.title.title} actions={[
                {
                    text: "Save",
                    action: () => {
                        if (state.detaliItem) {
                            var txt = { ...textReplacment.txt } as any;
                            delete txt.awaitAll;
                            delete txt.hierarkiUseState;
                            delete txt.isWorking;
                            delete txt.watingList;

                            state.detaliItem.textReplacment.push(txt as TextReplacment);
                            loadChapter(true);
                        }
                        clearSelection();
                    }
                }, {
                    text: "Cancel",
                    action: () => {
                        clearSelection();
                    }
                }
            ]}>
                <div className='form'>
                    <label className='textLabel'>
                        {textReplacment.txt.editText}
                    </label>

                    <p className='undertitle'>{context.currentLanguage.textReplacement.replaceWith.title}</p>
                    <p className='note'>{context.currentLanguage.textReplacement.replaceWith.note}</p>
                    <input style={{ backgroundColor: textReplacment.txt.color ?? "transparent" }} type="text" value={textReplacment.txt.edithWith} onChange={(e) => {
                        textReplacment.txt.edithWith = e.target.value;
                    }} />

                    <p className='undertitle'>{context.currentLanguage.textReplacement.highlightColor}</p>
                    <div className="flex">
                        {
                            NovelReaderSettings.backGroundColor.map((x, i) => (
                                <span onClick={() => textReplacment.txt.color = x.backGroundColor} className='color btn' key={x.backGroundColor + i} style={{ backgroundColor: x.backGroundColor }}></span>
                            ))
                        }
                    </div>
                </div>
            </Dialog>

        </>
    )


}