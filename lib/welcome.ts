/** The landing page (public/welcome/index.html) is for people who haven't
 *  installed the app. An inline script in the layout sends a first visit to
 *  "/" there, before the database starts loading. It stays out of the way of:
 *  - the installed app (standalone display),
 *  - anyone who came from the landing page ("/?app" marks them as entered),
 *  - anyone already using the app in a browser tab: any effectivelog.* key in
 *    localStorage, or the PGlite IndexedDB database already existing.
 *  Only "/" redirects; deep links open the app as before. */
export const ENTERED_KEY = "effectivelog.entered";
export const WELCOME_PATH = "/welcome/";

export const WELCOME_SCRIPT = `(function(){try{
if(location.pathname!=="/")return;
if(navigator.standalone===true||matchMedia("(display-mode: standalone)").matches)return;
var K="${ENTERED_KEY}",ls=localStorage;
if(/[?&]app(=|&|$)/.test(location.search)){ls.setItem(K,"1");return;}
if(ls.getItem(K)==="1")return;
for(var i=0;i<ls.length;i++){if((ls.key(i)||"").indexOf("effectivelog.")===0){ls.setItem(K,"1");return;}}
var go=function(){location.replace("${WELCOME_PATH}")};
if(window.indexedDB&&indexedDB.databases){indexedDB.databases().then(function(l){
if(l.some(function(d){return d.name&&d.name.indexOf("effective-log")>=0})){ls.setItem(K,"1")}else go()},go)}else go();
}catch(e){}})();`;
