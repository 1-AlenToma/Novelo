import * as React from 'react';
import { FaSearch, FaBars } from 'react-icons/fa';
import { BiHomeHeart } from "react-icons/bi";
import '../css/header.css'
import { useEffect, useContext, useRef } from 'react';
import appContext from '../Context';
import { IOnlineParser } from '../cl/onlineParserTranslator';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import usestate from '@alentoma/usestate';
import FloatingMenu from './UI/floatingMenu';
import { LightItem } from '../cl'
import ToggleItem from './UI/toggleItem';
import EncryptedLink, { parseLink } from './UI/encryptedLink';
import { AiFillAndroid, AiOutlineSearch, AiOutlineBars } from "react-icons/ai";

export default () => {
    const state = usestate({
        showMenu: false,
        text: "",
        searchData: [] as LightItem[],
        parserIsOpen: false,
        genresIsOpen: false,
    }, false)
    const input = useRef<HTMLElement>();

    const timeout = useRef(undefined as any);

    const context = useContext(appContext);

    const history = useNavigate();

    context.addEvent("WindowClick", "Header", function (e: Event) {
        var target = e.target as HTMLElement;
        if (target.closest(".header") !== null)
            return;
        state.showMenu = false;

    });

    useEffect(() => {
        return () => {
            context.removeEvent("WindowClick", "Header");
        }
    }, [])

    useEffect(() => {

        clearTimeout(timeout.current);
        if (state.text.length <= 2) {
            state.searchData = [];
            return;
        }
        timeout.current = setTimeout(async () => {
            var filter = context.currentParser.defaultFilter();
            filter.title = state.text;
            var data = await context.currentParser.search(filter, 1);
            state.searchData = data;
        }, 500);
    }, [state.text])

    const changeParser = async (x: IOnlineParser) => {
        state.parserIsOpen = false;
        if (await context.changeParser(x.displayName ?? "")) {
            history("/");
        }
    }

    return (
        <div className='header'>
            <div className='header-logo'>
                <EncryptedLink to='/' title='Novel Manager'>
                    <img className='logo' src={require("../images/ic_launcher.png")} alt='Novel Manager' />
                    <p>
                        Novel Manager
                    </p>
                </EncryptedLink>
            </div>
            <input id="myid" type="checkbox" checked={state.showMenu} onChange={()=> {}} />
            <label htmlFor='myid'>
                <FaBars className='tr' name="bar" size={30} color="#fff" onClick={() => state.showMenu = !state.showMenu} />
            </label>
            <div className="active">
                <div className='search'>
                    <div>
                        <FloatingMenu value={state.text} options={{ placeholder: 'Search here' }} type='INPUT' onchange={(str) => state.text = str} onSelect={(index) => {
                            if (index > 0) {
                                var item = state.searchData[index];
                                state.text = "";
                                history(parseLink("/detail", [item.title], [item.novel, item.parserName, 0], true));
                                window.location.reload();

                            }
                        }}>
                            {
                                state.searchData.map(x => (<a key={x.novel}>{x.title}</a>))
                            }
                        </FloatingMenu>
                        <FaSearch className='tr' name="search" size={21} color='gray' />
                    </div>
                </div>
                <div>
                    <ul>
                        <li>
                            <ToggleItem onChange={(v) => state.parserIsOpen = v} isOpened={state.parserIsOpen} handler={(
                                <label className='link'>
                                    <AiOutlineBars size={20} color='white' />
                                    Parser: {context.currentParser?.displayName}
                                </label>)} >
                                <ul>
                                    {
                                        context.parsers.map(x => (
                                            <li key={x.displayName}><EncryptedLink title={x.displayName} onClick={async () => await changeParser(x)} to={"/"} >{x?.displayName}</EncryptedLink></li>
                                        ))
                                    }
                                </ul>
                            </ToggleItem>
                        </li>
                    </ul>
                </div>
                {
                    context.currentParser.parserSearchSettings.genres && context.currentParser.parserSearchSettings.genres.values && context.currentParser.parserSearchSettings.genres.values.length > 0 ? (
                        <div>
                            <ul>
                                <li>
                                    <ToggleItem onChange={(v) => state.genresIsOpen = v} isOpened={state.genresIsOpen} handler={(
                                        <label className='link'>
                                            <AiOutlineBars size={20} color='white' />
                                            Genres
                                        </label>)} >
                                        <ul>
                                            {
                                                context.currentParser.parserSearchSettings.genres?.values?.map(x => (
                                                    <li key={x.name+context.currentParser.displayName}><EncryptedLink onClick={() => state.genresIsOpen = false} title={x.name} to={"/Genres"} args={[x.value]} >{x?.name}</EncryptedLink></li>
                                                ))
                                            }
                                        </ul>
                                    </ToggleItem>
                                </li>
                            </ul>
                        </div>
                    ) : null
                }
                <div className="tgItem">
                    <EncryptedLink className='link' to="/advancedSearch">
                        <>
                            <AiOutlineSearch size={20} color='#fff' />
                            Advanced Search
                        </>
                    </EncryptedLink>
                </div>
                <div className="tgItem">
                    <EncryptedLink className='link' to="/library" >
                        <>
                            <BiHomeHeart size={20} color='#fff' />
                            My Library
                        </>
                    </EncryptedLink>
                </div>
                <div className="tgItem">
                    <a className='link' href="https://play.google.com/store/apps/details?id=com.novelmanager&gl=SE" target="_blank" title="NovelManager - Fiction Novels App">
                        <AiFillAndroid size={20} color='white' />
                        Download App
                    </a>
                </div>
            </div>
        </div >
    )
}