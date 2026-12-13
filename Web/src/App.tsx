// @ts-ignore CSS side-effect imports are handled by the bundler.
import './App.css';
import Header from './components/header';
import { IconContext } from "react-icons";
import AppContext, { Events, IContext } from './Context';
import { useEffect, useRef } from 'react'
import OnlineParser, { IOnlineParser } from './cl/onlineParserTranslator';
import { HttpClient, NovelReaderSettings } from './cl';
import { BrowserRouter as Router } from 'react-router-dom';
import Route from './components/Route';
import Loader from './components/loader';
import makeState from '@alentoma/usestate';
import Language from './languages/languages.json'
import ILanguage from './interface/language';
import React from 'react';
import './extension'
import DataLoader from './cl/database/DbContextProviders';
import Dialog from './components/UI/dialog';
import Share from './components/UI/share'
import Alert from '@mui/material/Alert';


const __Dev__ = true;
function App() {
  const state = makeState({
    parsers: OnlineParser.getParser(),
    loading: true,
    inLoading: false,
    repository: DataLoader(),
    currentParser: undefined as IOnlineParser | undefined,
    windowSize: { width: window.innerWidth, height: window.innerHeight },
    isMobile: window.innerWidth <= 768,
    novelReaderSettings: {} as NovelReaderSettings,
    events: new Map<string, Function>(),
    alertText: undefined as undefined | string,
    shareURL: undefined as undefined | string
  }, false);

  const timeout = useRef(undefined as any);
  function handleWindowSizeChange() {
    state.windowSize = { width: window.innerWidth, height: window.innerHeight };
    state.isMobile = window.innerWidth <= 768;
  }

  const onScroll = (e: any) => {
    clearTimeout(timeout.current)
    if ((window.innerHeight + window.scrollY + 150) >= document.body.offsetHeight) {
      timeout.current = setTimeout(() => {
        triggerEvents("ScrollEnd", e);
      }, 200);
    } else if (window.scrollY <= 0) {
      timeout.current = setTimeout(() => {
        triggerEvents("ScrollStart", e);
      }, 200);
    }
  }

  const windowClick = (e: any) => {
    triggerEvents("WindowClick", e);
  }

  const selectionchange = (e: any) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const text = selection.toString();
    const target = e.target;
    triggerEvents("SelectionChange", {
      range,
      rect,
      text,
      target
    });

  }

  useEffect(() => {
    window.addEventListener('resize', handleWindowSizeChange);
    window.addEventListener('scroll', onScroll);
    window.addEventListener('click', windowClick);
    window.document.addEventListener("selectionchange", selectionchange);
    return () => {
      window.removeEventListener('resize', handleWindowSizeChange);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('click', windowClick);
      window.document.removeEventListener("selectionchange", selectionchange);
    }
  }, []);

  const triggerEvents = (event: Events, args?: any) => {
    state.events.forEach((value, key) => {
      if (key.startsWith(event.toString())) {
        value(args);
      }
    })
  }



  const context = {
    share: (url: string) => {
      state.shareURL = url;
    },
    alert: (text: string) => {
      state.alertText = text;
    },
    repository: state.repository,
    scrollTo: (y, x) => {
      var scroll = document.querySelector(".center") as HTMLDivElement | null;
      if (scroll) {
        window.scrollTo({ left: x, top: y });
      }
    },
    addEvent: (event, id, fn) => {
      var key = (event + "." + id);
      state.events.set(key, fn);
    },
    removeEvent: (event, id) => {
      var key = (event + "." + id);
      state.events.delete(key);
    },
    currentLanguage: Language['en-GB'] as ILanguage,
    isMobile: state.isMobile,
    windowSize: state.windowSize,
    currentParser: state.currentParser,
    parsers: state.parsers,
    setCookies: (name, value) => {
      try {
        var item = value as any;
        if (typeof value === "object") {
          item = JSON.stringify(item);
        }

        localStorage.setItem(name, item);
      } catch (e) {
        console.log(e);
      }
      return value;
    },
    getCookies: (name) => {
      return localStorage.getItem(name);

    },
    changeParser: async (name) => {
      state.inLoading = true;
      var p = state.parsers.find(x => x.name == name || x.displayName == name);
      if (p) {
        if (!await HttpClient.isOnline(p.url))
          alert("parser is not available");
        else {
          await p.loadSettings();
          state.repository.selectedParser = p.displayName as string;
          state.currentParser = p
          state.inLoading = false
          return true
        }
      }
      state.inLoading = false;
      return false;
    }
  } as IContext


  useEffect(() => {
    if (state.parsers.length > 0 && state.currentParser === undefined) {
      context.changeParser((state.repository.selectedParser || state.repository.selectedParser.isEmptyOrSpaces() ? state.parsers[0].displayName ?? "" : state.repository.selectedParser ?? ""));
    }
  }, [state.parsers])

  useEffect(() => {
    state.loading = state.currentParser === undefined;

  }, [state.currentParser])

  if ((state.loading || !state.novelReaderSettings || !state.novelReaderSettings.backGroundColor) && state.currentParser === undefined)
    return (<Loader isLoading={true} />)

  return (
    <Router>
      <IconContext.Provider value={{ color: "blue", className: "global-class-name" }}>
        <AppContext.Provider value={context}>
          <div className="APP">
            <Header />
            <section className='center'>
              <Loader isLoading={state.inLoading} />
              <Route />
            </section>

            <Dialog visible={state.alertText !== undefined} title='Attention' actions={[
              {
                text: "OK",
                action: () => state.alertText = undefined
              }
            ]} >
              <Alert variant="filled" severity="error">
                {state.alertText}
              </Alert>
            </Dialog>
            <Share shareBtn={["Email", "FaceBook", "Reddit", "Twitter"]} visible={state.shareURL !== undefined} onChange={() => state.shareURL = undefined} url={state.shareURL ?? ""} />
          </div>
        </AppContext.Provider>
      </IconContext.Provider>
    </Router>
  );
}

export default App;
