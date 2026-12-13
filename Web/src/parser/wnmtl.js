export default (Section, Chapter, HttpClient, DetaliItem, LightItem, ParserSearchSettings, Filter, labelValue, DetaliItemType, NovelReviews, client, ImageHandler, parseHtml, plugins) => {
    const returnObject = {};
    const hClient = new client();
    hClient.addStaticHeader("site-domain", "wnmtl.org");
    returnObject.id = "1.wnmtlorg";
    returnObject.detaliItemType = DetaliItemType.Novel;
    returnObject.parserLanguage = "en";
    returnObject.name = 'Wnmtl';
    returnObject.displayName = "W-MTL";
    returnObject.latestUrl = 'http://www.wnmtl.org';
    returnObject.url = 'http://www.wnmtl.org';
    returnObject.searchUrl = "";
    returnObject.panination = true;
    returnObject.searchPagination = true;
    returnObject.icon = 'https://novelfull.com/web/images/favicon.ico';
    returnObject.parserSearchSettings = new ParserSearchSettings();
    returnObject.parserSearchSettings.genres = {
        multiSelection: false,
        values: [
            new labelValue('Fantasy', 1),
            new labelValue('Sci-fi', 2),
            new labelValue('Sports', 3),
            new labelValue('Urban', 4),
            new labelValue('Eastern Fantasy', 5),
            new labelValue('Horror&Thriller', 6),
            new labelValue('Video Game', 7),
            new labelValue('History', 8),
            new labelValue('War', 9),
            new labelValue('Urban Romance', 10),
            new labelValue('Fantasy Romance', 11),
            new labelValue('Historical Romance', 12),
            new labelValue('Teen', 13),
            new labelValue('LGBT+', 14),
            new labelValue('Romance', 15),
            new labelValue('OTHERS+', 16),
        ],
    }

    returnObject.parserSearchSettings.genres = undefined; // dont use yet something is wrong
    returnObject.getSections = (keys) => {
        var sections = [
            new Section("latest", "Latest Update", "Latest", true)
        ]

        return sections.filter(x => !keys || keys.includes(x.name));
    }

    returnObject.translateSection = async (section, page) => {
        if (section.identifier == "Latest")
            return await returnObject.latest(page);
        else
            return await returnObject.search(section.filter || returnObject.defaultFilter(), page);
    }

    returnObject.defaultFilter = () => {
        return new Filter();
    }

    returnObject.search = async (filter, page) => {
        var url = "https://www.wnmtl.org/search?cssSelector=.book&keyword=" + filter.title;
        var container = returnObject.parser.jq(await HttpClient.getHtml(url));
        return container.find(".book").map(x => {

            return new LightItem(
                x.select(".book-cover").attr("src").url(),
                x.select(".book-name").text(false),
                '',
                x.select("a").attr("href").url(),
                returnObject.name
            );
        })
    }
    // we have to make it work later
    returnObject.Oldsearch = async (filter, page) => {
        var url = "https://api.mystorywave.com/story-wave-backend/api/v1/content/books/rank/readCounts?&pageNumber=" + page + "&pageSize=100"
        if (filter.genres && filter.genres.length > 0) {
            url = url + "&genre=" + filter.genres[filter.genres.length - 1];
        } else url = url = "https://api.mystorywave.com/story-wave-backend/api/v1/content/books/search?keyWord=" + filter.title + "&pageNumber=" + page + "&pageSize=100"
        var container = await hClient.GetJson(url);
        return container.data.list.map(x => {
            return new LightItem(
                x.coverImgUrl,
                x.title,
                '',
                "https://api.mystorywave.com/story-wave-backend/api/v1/content/books/" + x.id, returnObject.name
            );
        });
    }

    returnObject.getChapters = async (novelUrl) => {
        var chapters = [];
        var id = novelUrl.split("/").last();
        id = id.replace(/[^0-9.]/gmi, "");
        var url = "https://api.mystorywave.com/story-wave-backend/api/v1/content/chapters/page?sortDirection=ASC&bookId=" + id + "&pageNumber=1&pageSize=100000"
        var container = await hClient.GetJson(url);
        if (container.data && container.data.list)
            container.data.list.forEach((x, i) => {
                chapters.push(new Chapter((x.chapterOrder != undefined ? x.chapterOrder : i + 1) + "-" + x.title, "https://api.mystorywave.com/story-wave-backend/api/v1/content/chapters/" + x.id));
            })

        return chapters;
    }

    returnObject.getNovel = async (novelUrl) => {
        var url = novelUrl + "?cssSelector=.loading-overlay.hide"
        var container = returnObject.parser.jq(await HttpClient.getHtml(url));

        var chapters = await returnObject.getChapters(novelUrl);
        var novelReviews = new NovelReviews();
        novelReviews.genres = [container.select(".gnere-name").text(false)]
        novelReviews.author = container.select(".author-name").text(false);
        novelReviews.uvotes = container.select(".rate-value").text(false) + " / 5";
        var item = new DetaliItem(
            container.select(".cover img").attr("src").url(),
            container.select(".book-name").text(false) + "talala",
            container.select(".synopsis").cleanInnerHTML(),
            novelUrl,
            chapters,
            novelReviews,
            returnObject.name,
            undefined,
        );

        console.log(item);
        return item;
    }


    returnObject.getChapter = async (url) => {
        var container = await hClient.GetJson(url);
        var data = container.data.content.split("\n");
        data = data.filter(x => x && x.length > 0).map(x => "<p>" + x + "</p>").join("");
        return parseHtml(data).cleanInnerHTML();
    }

    returnObject.latest = async (page) => {
        var url = returnObject.latestUrl + "?cssSelector=.book";
        var container = returnObject.parser.jq(await HttpClient.getHtml(url));
        var result = [];

        container.find(".book").forEach(x => {
            result.push(
                new LightItem(
                    x.select(".book-cover").attr("src").url(),
                    x.select(".book-name").text(false),
                    '',
                    x.select("a").attr("href").url(),
                    returnObject.name
                ));
        })

        return result;
    }

    return returnObject;

};