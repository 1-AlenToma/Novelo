export default (Section, Chapter, HttpClient, DetaliItem, LightItem, ParserSearchSettings, Filter, labelValue, DetaliItemType, NovelReviews, client, ImageHandler, parseHtml, plugins) => {
    const returnObject = {};
    returnObject.id = "1.boxnovel";
    returnObject.parserLanguage = "en";
    returnObject.name = 'BoxNovel';
    returnObject.displayName = returnObject.name;
    returnObject.detaliItemType = DetaliItemType.Novel;
    returnObject.latestUrl = 'https://boxnovel.com/page/{p}';
    returnObject.url = 'https://boxnovel.com';
    returnObject.searchUrl = '';
    returnObject.panination = true;
    returnObject.searchPagination = true;
    returnObject.icon = 'https://boxnovel.com/wp-content/uploads/2018/04/box-icon-150x150.png';
    returnObject.parserSearchSettings = new ParserSearchSettings();
    returnObject.parserSearchSettings.genres = {
        multiSelection: true,
        values: [
        ],
    };

    returnObject.loadSettings = async () => {
        var container = returnObject.parser.jq(await HttpClient.getHtml("https://boxnovel.com/?s=&post_type=wp-manga"));
        container.find(".checkbox-group .checkbox").forEach(x => {
            returnObject.parserSearchSettings.genres.values.push(new labelValue(x.select("label").text(), x.select("input").attr("value").text()));
        })
    }
    returnObject.parserSearchSettings.sortTypes = {
        multiSelection: false,
        values: [
            new labelValue('Latest Release Novel', 'latest'),
            new labelValue('Relevance', ''),
            new labelValue('Rating', 'rating'),
            new labelValue('Trending', 'trending'),
            new labelValue('Most Views', 'views'),
            new labelValue('New', 'new-manga'),
        ],
    };
    returnObject.getSections = (keys) => {
        var sections = [
            new Section("latest", "Latest Update", "Latest", true),
            new Section("new", "New Novels", "Search", false, new Filter(undefined, "new-manga")),
            new Section("Most Views", "Most Views", "Search", false, new Filter(undefined, "views")),
        ]
        return sections.filter(x => !keys || keys.includes(x.name));
    }
    returnObject.translateSection = async (section, page) => {
        if (section.identifier == "Latest") return await returnObject.latest(page);
        else return await returnObject.search(section.filter || returnObject.defaultFilter(), page);
    }
    returnObject.defaultFilter = () => {
        var filter = new Filter();
        return filter;
    };

    //https://boxnovel.com/page/2/?s&post_type=wp-manga&genre%5B0%5D=action&genre%5B1%5D=adventure&op&author&artist&release&adult&m_orderby=latest
    returnObject.search = async (filter, page) => {
        var url = `https://boxnovel.com/page/${page}/?s=${filter.title || ""}&post_type=wp-manga&{genre}&op&author&artist&release&adult&m_orderby=${filter.sortType || ""}`
        if (filter.genres && filter.genres.length > 0) {
            url = url.replace("{genre}", filter.genres.map(x => "genre%5B0%5D=" + x).join("&"))
        } else url = url.replace("&{genre}", "")
        var container = returnObject.parser.jq(await HttpClient.getHtml(url));
        var result = [];
        container.find('.tab-content-wrap .c-tabs-item .tab-thumb a').forEach((x) => {
            result.push(new LightItem(x.select('img').attr("src").url(), x.attr("title").text(), '', x.attr("href").url(), returnObject.name));
        });
        return result;
    }
    returnObject.getChapters = async (novelUrl) => {
        try {
            var chapters = [];
            var container = returnObject.parser.jq(await HttpClient.postForm("ajax/chapters".uri(novelUrl), {key: "test"}));
            container.find('.listing-chapters_wrap a').forEach(x => {
                chapters.push(new Chapter(x.text(false), x.attr("href").url()));
            });
            return chapters.reverse();
        } catch (e) {
            console.log(e)
            throw e
        }
    }
    returnObject.getNovel = async (novelUrl) => {
        var container = returnObject.parser.jq(await HttpClient.getHtml(novelUrl));
        var chapters = await returnObject.getChapters(novelUrl);
        var item = new NovelReviews();
        item.genres = container.find(".genres-content a").textArray();
        item.author = container.find(".author-content a").text(false)
        item.completed = "Status:" + container.find(".post-status .post-content_item").last().select(".summary-content").text(false)
        item.uvotes =  container.select(".total_votes").text(false) + "/5";
        return new DetaliItem(container.select('.summary_image img').attr("src").url(), container.select('.post-title h1').text(false), container.select('.summary__content').cleanInnerHTML(), novelUrl, chapters, item, returnObject.name, undefined);
    }
    returnObject.getChapter = async (url) => {
        return returnObject.parser.jq(await new client().getHtml(url)).select('.reading-content').cleanInnerHTML();
    }
    returnObject.latest = async (page) => {
        var url = returnObject.latestUrl.replace('{p}', page.toString());
        var container = returnObject.parser.jq(await HttpClient.getHtml(url));
        var result = [];
        container.find('.page-listing-item .row').forEach((x) => {
            result.push(new LightItem(x.select('img').attr("src").url(), x.select('.post-title a').text(), '', x.select('.post-title a').attr("href").url(), returnObject.name));
        });
        return result;
    }
    return returnObject;
};