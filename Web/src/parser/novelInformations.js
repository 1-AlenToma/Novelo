export default (Section, Chapter, HttpClient, DetaliItem, LightItem, ParserSearchSettings, Filter, labelValue, DetaliItemType, NovelReviews, client, ImageHandler, parseHtml, plugins) => {
    var item = {};
    item.root = "https://www.novelupdates.com";
    item.search = async (name) => {
        try {
            if (!name)
                return undefined
            var html = await HttpClient.postForm("https://www.novelupdates.com/wp-admin/admin-ajax.php", { action: "nd_ajaxsearchmain", strType: "desktop", strOne: name, strSearchType: "series" });
            var container = parseHtml(html, item.root).find("a");
            return container.where(x => name.trim().length == (x.select(".search_hl").hasElement() ? x.select(".search_hl") : x.select("span")).text(false).trim().length && (name.toLowerCase().indexOf((x.select(".search_hl").hasElement() ? x.select(".search_hl") : x.select("span")).text(false).toLowerCase()) != -1)).attr("href").url();
        } catch (error) {
            console.log(error)
            return undefined;
        }
    }

    item.getByAuthor = async (url) => {
        var container = parseHtml(await HttpClient.getHtml(url), item.root);
        var result = [];
        container.find(".search_main_box_nu").forEach(x => {
            result.push(
                new LightItem(x.select(".search_img_nu img").attr("src").url(), x.select(".search_title a").text(),"",  x.select(".search_title a").url(), "")
            )
        });

        return result;
    }

    item.getDetaliItem = async (novelName) => {
        var url = `series/${novelName.replace(/[ ]/g, "-")}/`.uri(item.root);
        if (!url)
            return undefined;
        try {
            var container = parseHtml(await HttpClient.getHtml(url), item.root);
            var titem = new NovelReviews();

            titem.genres = container.find("#seriesgenre a").textArray();
            titem.description = container.select("#editdescription").text(true);
            titem.uvotes = container.select(".uvotes").text(false);
            titem.alternativeNames = container.select("#editassociated").text(false).replace(/<br>/, ",");
            titem.author = container.find("div#showauthors > a").text(false);
            titem.lang = container.select("#showlang > a").text(false)
            titem.completed = container.select("#showtranslated > a").text(false) === "Yes" ? "Status: Completed" : "Status: Ongoing";
            titem.authorUrl = container.select("#showauthors > a").attr("href").text(false);
            titem.tags = container.find("#showtags a").textArray();
            titem.recummendations = container.find(".wpb_wrapper .genre").where(x => (x.attr("title").text(false)).indexOf("Recommended") > -1).map(x => {
                const func = async () => {
                    var html = parseHtml(await HttpClient.getHtml(x.attr("href").text(false).uri(item.root), true), item.root);
                    return html.select(".seriesimg img").attr("src").url();
                }
                return new LightItem(func, x.text(false), "", x.attr("href").text().uri(item.root), "")
            });

            if (!titem.genres || titem.genres.length <= 0)
                return undefined;
            titem.url = url;
            return titem;
        } catch (error) {
            console.log(error)
            return undefined;
        }
    }

    return item;
}