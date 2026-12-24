// @ts-nocheck
/** 
** File created by files-assets-linker-editor 
** config: d:\Projects\Novelo\App\src\file-assets-linker.json
** lib: https://github.com/1-AlenToma/files-assets-linker-editor
*/
class Builder{#t=[];#n="";constructor(t){this.#n=t}key(t,n){if(t==null||t==null||t.trim().length==0||n==null||n==null)throw"key or value cannot be null";return this.#t.push([t,n]),this}get(){return data.get(this.#n,...this.#t)}}
/**
** Enable the file compressor by setting 'compress = true' in 'file-assets-linker.json'.
** 
** This avoids the need for 'JSON.stringify' when handling JS, CSS, and HTML files.
**
** Compressed files are encrypted and not human-readable. Their contents can only
** be accessed through the 'keyBuilder' or 'get' methods described below.
*/
class Compressor{#s=[","];#t="";#h="#";#r="A-Za-z";#d=t=>new RegExp(`[${this.#r}\\-+()^~!.?&{}\\[\\]=*/;:_|$@\xA3% ]`,"u").test(t);#e=t=>/[0-9]+/.test(t);#n=",";#i=null;constructor(t){this.#t=t;try{new RegExp("\\p{L}","u"),this.#r="\\p{L}"}catch{this.#r="A-Za-z"}}#l(){return this.#o("files-assets-linker-editor","")}#o(t,s=this.#h){return t.split("").map((i,e)=>t.charCodeAt(e)).join(s)}#p(t,s=this.#h){let i="",e=t.split(s).map(h=>parseInt(h.trim()));for(let h=0;h<e.length;h+=1e4)i+=String.fromCharCode(...e.slice(h,h+1e4));return i}#a(){this.#t=this.#t.replace(/([0-9]+)/g,(t,s)=>(this.#s.includes(s)||this.#s.push(s),this.#s.indexOf(s).toString()));for(let t of this.#t)this.#e(t)||!this.#s.includes(t)&&!this.#d(t)&&this.#s.push(t)}compress(){if(this.isCompressed(this.#t))return this.#t;this.#a(),this.#i="";let t=[],s=0;for(;this.#t.charAt(s);){let i=this.#t.charAt(s);if(this.#e(i))for(;this.#e(this.#t.charAt(s+1));)s++,i+=this.#t.charAt(s);if(s++,this.#e(i)){t.push(i);continue}let e=this.#s.indexOf(i);e!=-1?t.push(e):t.push(i)}for(let i of t){const e=this.#i.at(-1);this.#e(i)&&this.#e(e)&&(this.#i+=this.#h),this.#i+=i}return this.#i=`${this.#i}${this.#n}${this.#o(JSON.stringify(this.#s))}${this.#n}${this.#l()}`,this.#i}isCompressed(t){let s=this.#l();return t.endsWith(s)}deCompress(){let t=this.#i??this.#t;if(!this.isCompressed(t))return t;const s=this.#l();let i=t.split(this.#n);t=i[0],this.#s=JSON.parse(this.#p(i[1]));let e=new RegExp(`${this.#h}?([0-9]+)${this.#h}?`,"g");return t.replace(e,(o,r)=>{let n=this.#s[parseInt(r.trim())];return n==null&&console.warn(r,"could not be found"),n})}}

class FuncMapper{#e=void 0;#t=void 0;constructor(e){this.#e=e}execWithTimer(e,t,...r){return this.clearTimer(),this.#t=setTimeout(()=>{this.exec(e,...r)},t),this}exec(e,...t){try{if(e.includes("(")){if(t.length>0)throw"self Callable function cant have args, try using script instead"}else{const c=t.map(i=>JSON.stringify(i)).join(",");e=`${e}(${c});`}let r=`try{${e}}catch(e){console.warn("exec could not be executed",e);}
true;`;this.#e.injectJavaScript?.(r)}catch(r){console.error("exec could not execute method",e,r)}return this}script(e){try{let t=`try{${e}}catch(e){console.warn("script could not be executed",e);}
true;`;this.#e.injectJavaScript?.(t)}catch(t){console.error("script could not be executed",e,t)}return this}postMessage(e){try{this.#e.postMessage?.(e)}catch(t){console.error(t)}return this}webView(){return this.#e}clearTimer(){return clearTimeout(this.#t),this}}


type IChapterXhtml = {keys: "title"|"novelType"|"cleanedHtml";mappedMethods:"";}
type IContainerXml = {keys: "";mappedMethods:"";}
type IContentOpf = {keys: "title"|"identifier"|"description"|"novelType"|"author"|"sourceUrl"|"date"|"genres"|"metaCover"|"novelChapters"|"generatedImages";mappedMethods:"";}
type ICoverXhtml = {keys: "title"|"description";mappedMethods:"";}
type IStyleCss = {keys: "";mappedMethods:"";}
type ITocNcx = {keys: "identifier"|"title"|"tocItems";mappedMethods:"";}
type FileKeyMap = {chapterXhtml:IChapterXhtml;containerXml:IContainerXml;contentOpf:IContentOpf;coverXhtml:ICoverXhtml;styleCss:IStyleCss;tocNcx:ITocNcx;}
const ___keysUsed = ["generatedImages","novelChapters","cleanedHtml","description","identifier","novelType","metaCover","sourceUrl","tocItems","author","genres","title","date"] as const;
type IFileNames = "chapterXhtml"|"containerXml"|"contentOpf"|"coverXhtml"|"styleCss"|"tocNcx";
type IGetter = <T extends IFileNames>(fileKey:T,...keyValues:[key: FileKeyMap[T]["keys"], value: any][]) => string;
type IBuilder<T extends IFileNames> = {key:(key:FileKeyMap[T]["keys"], value: any) => IBuilder<T>;get:()=> string;}
type IServiceView = {injectJavaScript:(js:string) => void; }
type BuilderFn = <T extends IFileNames>(fileKey: T) => IBuilder<T>;
type IFuncMapper<T extends IFileNames> = { exec:(method:FileKeyMap[T]["mappedMethods"]  | string & {}, ...args:any[]) => IFuncMapper<T>; execWithTimer:(method:FileKeyMap[T]["mappedMethods"]  | string & {}, ...args:any[]) => IFuncMapper<T>; clearTimer:() => IFuncMapper<T>; script:(js:string) => IFuncMapper<T>; postMessage:(msg:string) => IFuncMapper<T>; webView:<W>()=> W; }
type IFuncMapperFn = <T extends IFileNames>(service: IServiceView)=> IFuncMapper<T>;
const globalVar = "AssetsLinkEditor";
const data = {"chapterXhtml":{"content":"6?xml version=7#1.2#7 encoding=7utf-3#7?8 6html xmlns=7http://www.w4.org/5/xhtml7#8#6head8#6title8--AssetsLinkEditor-keys-title6/title8#6link href=7../style.css7 rel=7stylesheet7 type=7text/css7/8#6/head8#6body class=7--AssetsLinkEditor-keys-novelType7#8#6div class=7chapter-epub-container7#8--AssetsLinkEditor-keys-cleanedHtml6/div8#6/body8#6/html8,91#34#44#34#44#34#49#34#44#34#48#34#44#34#56#34#44#34#51#34#44#34#49#57#57#57#34#44#34#60#34#44#34#92#34#34#44#34#62#34#93,10210510810111545971151151011161154510810511010710111445101100105116111114"},"containerXml":{"content":"3?xml version=4#1.2#4?5 3container version=4#1.2#4 xmlns=4urn:oasis:names:tc:opendocument:xmlns:container4#5#3rootfiles5#3rootfile full-path=4OEBPS/content.opf4 media-type=4application/oebps-package+xml4/5#3/rootfiles5#3/container5,91#34#44#34#44#34#49#34#44#34#48#34#44#34#60#34#44#34#92#34#34#44#34#62#34#93,10210510810111545971151151011161154510810511010710111445101100105116111114"},"contentOpf":{"content":"6?xml version=7#1.2#7 encoding=7utf-3#7?8 6package xmlns=7http://www.idpf.org/4/opf7 xmlns:opf=7http://www.idpf.org/4/opf7 version=7#5.2#7 unique-identifier=7BookId7#8#6metadata xmlns:dc=7http://purl.org/dc/elements/1.1/7 xmlns:opf=7http://www.idpf.org/4/opf7#8#6dc:title8--AssetsLinkEditor-keys-title6/dc:title8#6dc:language8en6/dc:language8#6dc:identifier id=7BookId7#8--AssetsLinkEditor-keys-identifier6/dc:identifier8#6dc:description8--AssetsLinkEditor-keys-description6/dc:description8#6dc:type8--AssetsLinkEditor-keys-novelType6/dc:type8#6dc:creator opf:role=7aut7#8--AssetsLinkEditor-keys-author6/dc:creator8#6dc:source8--AssetsLinkEditor-keys-sourceUrl6/dc:source8#6dc:date opf:event=7publication7#8--AssetsLinkEditor-keys-date6/dc:date8#6dc:publisher8Novelo6/dc:publisher8#6!-- 9each --AssetsLinkEditor-keys-genres --8#6dc:subject8$item6/dc:subject8#6!-- 9endeach --8#6meta name=7noveltype7 content=7--AssetsLinkEditor-keys-novelType7/8#6!-- 9if --AssetsLinkEditor-keys-metaCover --8#6meta name=7cover7 content=7cover-image7/8#6!-- 9endif --8#6/metadata8#6manifest8#6item id=7ncx7 href=7toc.ncx7 media-type=7application/x-dtbncx+xml7/8#6item id=7style7 href=7style.css7 media-type=7text/css7/8#6!-- 9if --AssetsLinkEditor-keys-metaCover --8#6item id=7cover-image7 href=7images/cover.jpg7 media-type=7image/jpeg7/8#6item id=7cover-page7 href=7chapters/cover.xhtml7 media-type=7application/xhtml+xml7/8#6!-- 9endif --8#6!-- 9each --AssetsLinkEditor-keys-novelChapters --8#6item id=7chapter$index7 href=7chapters/$index.xhtml7 media-type=7application/xhtml+xml7/8#6!-- 9endeach --8#6!-- 9each --AssetsLinkEditor-keys-generatedImages --8#6item id=7img$index7 href=7$item7 media-type=7image/jpeg7/8#6!-- 9endeach --8#6/manifest8#6spine toc=7ncx7#8#6!-- 9if --AssetsLinkEditor-keys-metaCover --8#6itemref idref=7cover-page7/8#6!-- 9endif --8#6!-- 9each --AssetsLinkEditor-keys-novelChapters --8#6itemref idref=7chapter$index7/8#6!-- 9endeach --8#6/spine8#6/package8,91#34#44#34#44#34#49#34#44#34#48#34#44#34#56#34#44#34#50#48#48#55#34#44#34#50#34#44#34#60#34#44#34#92#34#34#44#34#62#34#44#34#35#34#93,10210510810111545971151151011161154510810511010710111445101100105116111114"},"coverXhtml":{"content":"8?xml version=9#1.2#9 encoding=9utf-3#9?10 8html xmlns=9http://www.w4.org/5/xhtml9#10#8head10#8title10--AssetsLinkEditor-keys-title Cover8/title10#8/head10#8body style=9margin:2;padding:2#9#10#8div style=9text-align:center9#10#8img src=9../images/cover.jpg9 alt=9Cover9 style=9max-width:6%;height:auto9/10#8/div10#8div10#8h7#10Description8/h7#10--AssetsLinkEditor-keys-description8/div10#8/body10#8/html10,91#34#44#34#44#34#49#34#44#34#48#34#44#34#56#34#44#34#51#34#44#34#49#57#57#57#34#44#34#49#48#48#34#44#34#50#34#44#34#60#34#44#34#92#34#34#44#34#62#34#93,10210510810111545971151151011161154510810511010710111445101100105116111114"},"styleCss":{"content":"body{font-family:serif;margin:1em;line-height:1.2;color:11#3}.chapter-epub-container{width:4%;box-sizing:border-box;padding:5;margin:5}h1{font-size:6em;color:11#7a8e6}p{font-size:1em}body img{max-width:9%}.Manga img{margin:auto;margin-bottom:2px;display:block}br{display:none}strong{font-weight:10!important}.italic0i{display:inline!important;font-style:italic!important},91#34#44#34#44#34#49#34#44#34#53#34#44#34#51#51#51#34#44#34#49#48#48#34#44#34#48#34#44#34#50#34#44#34#52#34#44#34#57#48#34#44#34#57#56#34#44#34#55#48#48#34#44#34#35#34#93,10210510810111545971151151011161154510810511010710111445101100105116111114"},"tocNcx":{"content":"6?xml version=7#1.2#7 encoding=7utf-3#7?8 6!DOCTYPE ncx PUBLIC 7-//NISO//DTD ncx 4-1//EN7 7http://www.daisy.org/z5/4/ncx-4-1.dtd7#8#6ncx xmlns=7http://www.daisy.org/z5/4/ncx/7 version=7#4-1#7#8#6head8#6meta name=7dtb:uid7 content=7--AssetsLinkEditor-keys-identifier7/8#6meta name=7dtb:depth7 content=7#1#7/8#6meta name=7dtb:totalPageCount7 content=7#2#7/8#6meta name=7dtb:maxPageNumber7 content=7#2#7/8#6/head8#6docTitle8#6text8--AssetsLinkEditor-keys-title6/text8#6/docTitle8#6navMap8#6!-- 9each --AssetsLinkEditor-keys-tocItems --8#6navPoint id=7navPoint-$index1#7 playOrder=7$index1#7#8#6navLabel8#6text8$item.title6/text8#6/navLabel8#6content src=7$item.filename7/8#6/navPoint8#6!-- 9endeach --8#6/navMap8#6/ncx8,91#34#44#34#44#34#49#34#44#34#48#34#44#34#56#34#44#34#50#48#48#53#34#44#34#51#57#56#54#34#44#34#60#34#44#34#92#34#34#44#34#62#34#44#34#35#34#93,10210510810111545971151151011161154510810511010710111445101100105116111114"},"get":function get(f,...y){try{let o=function(e){return e.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")},u=function(e){try{return typeof e=="object"&&e?JSON.stringify(e):e}catch(t){return console.warn(t),e}},$=function(e){try{if(!e||typeof e!="string")return!1;const t=e.toString().trim();return!t.startsWith("{")&&!t.startsWith("[")?!1:(JSON.parse(t),!0)}catch{return!1}},w=function(e){if($(e))return e;if(e!=null&&e!=null){const t=e.toString().toLowerCase();if(["true","false","null"].includes(t))return t;if(!isNaN(e)&&e.trim()!=="")return e}return JSON.stringify(e)};var J=o,O=u,A=$,K=w;let r=data[f];if(r&&typeof r=="object"){if(r=r.content,!r)return r;new Compressor(r).isCompressed(r)&&(data[f].content=r=new Compressor(r).deCompress())}else{if(!r)return r;new Compressor(r).isCompressed(r)&&(data[f]=r=new Compressor(r).deCompress())}if(y.length<=0)return r;const c="(\\\\)?";let d=[];for(let e of y){const t=e[0],i=e[1],s=u(i),n=o(t),l=o(t.replace(/\./g,"-"));d.push({key:t,safeKey:n,cssSafeKey:l,rawValue:i,value:s,verValue:w(s)})}for(let e of d.sort((t,i)=>i.key.length-t.key.length)){const{key:t,safeKey:i,cssSafeKey:s,rawValue:n,value:l,verValue:b}=e;let m=new RegExp(`<!--\\s*#each\\s+--${globalVar}-keys-(${s})\\s*-->([\\s\\S]*?)<!--\\s*#endeach\\s*-->`,"gi"),k=new RegExp(`<!--\\s*#if\\s+--${globalVar}-keys-(${s})\\s*-->([\\s\\S]*?)<!--\\s*#endif\\s*-->`,"gi"),V=new RegExp(`var${c}\\(\\s*--${globalVar}-keys-(${s})\\s*${c}\\)`,"gi"),S=new RegExp(`var${c}\\(\\s*${globalVar}-keys-(${s})\\s*${c}\\)`,"gi"),C=new RegExp(`--${globalVar}-keys-(${s})`,"gi"),R=new RegExp(`${globalVar}\\.keys\\.(${i})`,"gi");const _=!!n&&n!=="false"&&n!=="null";r=r.replace(m,(x,E,g)=>{if(!Array.isArray(n)||n.length===0)return"";const N=g.replace(/\r?\n[ \t]*$/,"");return n.map((a,h)=>{let p=N.replace(/\$index1\b/g,h+1).replace(/\$index\b/g,h);return a&&typeof a=="object"&&(p=p.replace(/\$item\.([a-zA-Z0-9_]+)\b/g,(T,j)=>a[j]??"")),p.replace(/\$item\b/g,typeof a=="object"?JSON.stringify(a):a)}).join("")}).replace(k,(x,E,g)=>_?g:"").replace(V,l).replace(S,l).replace(C,l).replace(R,b)}return r}catch(o){throw console.error("files-assets-linker-editor.get.Error:",o),o}}
,"keyBuilder":<T extends IFileNames>(file:T) => new Builder(file) as IBuilder<T>,"funcMapper":<T extends IFileNames>(service:IServiceView) => new FuncMapper(service) as IFuncMapper<T>};
export default data;
const chapterXhtml = data.chapterXhtml.content;
const containerXml = data.containerXml.content;
const contentOpf = data.contentOpf.content;
const coverXhtml = data.coverXhtml.content;
const styleCss = data.styleCss.content;
const tocNcx = data.tocNcx.content;
const get: IGetter = (fileKey, ...keyValues)=> data.get(fileKey, ...keyValues);
const keyBuilder: BuilderFn = (file)=> data.keyBuilder(file);
const funcMapper: IFuncMapperFn = (service)=> data.funcMapper(service);
export {
___keysUsed,
chapterXhtml,
containerXml,
contentOpf,
coverXhtml,
styleCss,
tocNcx,
get,
keyBuilder,
funcMapper
}

export type 
{
IFileNames,
IServiceView,
FileKeyMap,
IGetter,
IBuilder,
BuilderFn,
IFuncMapper,
IFuncMapperFn
}
