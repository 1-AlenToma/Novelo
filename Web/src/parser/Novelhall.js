export default (Section, Chapter, HttpClient, DetaliItem, LightItem, ParserSearchSettings, Filter, labelValue, DetaliItemType, NovelReviews, client, ImageHandler, parseHtml, plugins) => {
    const returnObject = {};
    returnObject.id = "1.novelhall";
    returnObject.parserLanguage = "en";
    returnObject.name = 'NovelHall';
    returnObject.displayName = "Novel-Channel"
    returnObject.detaliItemType = DetaliItemType.Novel;
    returnObject.latestUrl = 'https://www.novelhall.com/lastupdate-{p}.html';
    returnObject.url = 'https://www.novelhall.com/';
    returnObject.searchUrl = 'https://www.novelhall.com/index.php?s=so&module=book&keyword={q}';
    returnObject.panination = true;
    returnObject.searchPagination = true;
    returnObject.icon = 'https://www.novelhall.com/favicon.ico';
    returnObject.parserSearchSettings = new ParserSearchSettings();
    returnObject.parserSearchSettings.genres = {
        multiSelection: false,
        values: [
        ],
    };

    returnObject.loadSettings = async () => {
        try {
            if (returnObject.parserSearchSettings.genres.values.length <= 0) {
                var container = returnObject.parser.jq(await HttpClient.getHtml(returnObject.url))
                container.find(".dropdown-menu a").where(x => x.attr("href").attValue().indexOf("genre") !== -1).forEach(a => {
                    returnObject.parserSearchSettings.genres.values.push(new labelValue(a.text(false), a.attr("href").url()));
                });
            }
        } catch (e) {
            console.log();
        }
    }

    returnObject.parserSearchSettings.sortTypes = {
        multiSelection: false,
        values: [
            new labelValue('Completed', 'completed-{p}.html'),
        ],
    };
    returnObject.getSections = (keys) => {
        var sections = [
            new Section("latest", "Latest Update", "Latest", true),
            new Section("completed", "Completed Novel", "Search", false, new Filter(undefined, 'completed-{p}.html')),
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

    returnObject.getGenres = async (filter) => {
        var url = filter.genres[0];
        var container = returnObject.parser.jq(await HttpClient.getHtml(url));
        return container.find('.book-info').map((x) => {
            return new LightItem(x.closest("li").select(".book-img img").attr("src").url(),
                x.select('a').text(false),
                '',
                x.select('a').attr("href").url(),
                returnObject.name
            );
        });


    }

    returnObject.search = async (filter, page) => {

        if (filter.genres && filter.genres.length > 0) {
            return await returnObject.getGenres(filter);
        }
        var url = returnObject.searchUrl;
        if (filter.sortType && filter.sortType.length > 0)
            url = filter.sortType.uri(returnObject.url);

        var url = url.replace("{q}", filter.title || "").replace("{p}", page);
        var container = returnObject.parser.jq(await HttpClient.getHtml(url));
        var result = [];
        container.find('.container table tr').forEach((x) => {
            var a = x.find("td").eq(0).select("a").attr("href").text().indexOf("genre") === -1 ? x.find("td").eq(0).select("a") : x.find("td").eq(1).select("a");
            result.push(new LightItem(new ImageHandler(returnObject.url, a.attr("href").url(), ".book-img img"), a.text(false), '', a.attr("href").url(), returnObject.name));
        });
        return result;
    }

    returnObject.getNovel = async (novelUrl) => {
        var container = returnObject.parser.jq(await HttpClient.getHtml(novelUrl));
        var chapters = container.find("#morelist li a").map(x => new Chapter(x.text(false), x.attr("href").url()));
        var item = new NovelReviews();

        item.genres = container.find(".book-info .red").textArray();
        item.author = container.find(".book-info .blue").where(x => x.innerHTML().toLowerCase().indexOf("author") != -1).eq(0).remove("p").text(false).replace(/author:/gi, "");
        item.completed = container.find(".book-info .blue").where(x => x.innerHTML().toLowerCase().indexOf("status") != -1).text(false).replace(/status:/gi, "");
        return new DetaliItem(container.select('.book-img img').attr("src").url()
            , container.select('.book-info h1').text(false),
            container.find('.intro > span').remove(".blue").last().cleanInnerHTML(),
            novelUrl,
            chapters,
            item,
            returnObject.name,
            undefined);
    }
    returnObject.getChapter = async (url) => {
        return returnObject.parser.jq(await new client().getHtml(url)).select('.entry-content').cleanInnerHTML();
    }
    returnObject.latest = async (page) => {
        var url = returnObject.latestUrl.replace('{p}', page.toString());
        var container = returnObject.parser.jq(await HttpClient.getHtml(url));
        var result = [];
        var result = [];
        container.find('.container table tr').forEach((x) => {
            var a = x.find("td").eq(1).select("a");
            result.push(new LightItem(new ImageHandler(returnObject.url, a.attr("href").url(), ".book-img img"), a.text(false), '', a.attr("href").url(), returnObject.name));
        });
        return result;
    }
    return returnObject;
};