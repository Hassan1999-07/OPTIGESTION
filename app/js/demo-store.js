/* Website demo: data kept in memory only (each visit starts fresh), no installation */
(function(){var mem={};var st={getItem:function(k){return Object.prototype.hasOwnProperty.call(mem,k)?mem[k]:null},setItem:function(k,v){mem[k]=String(v)},removeItem:function(k){delete mem[k]},clear:function(){mem={}},key:function(i){return Object.keys(mem)[i]||null},get length(){return Object.keys(mem).length}};
try{var lang=(location.hash.match(/lang-(fr|ar|bi)/)||[])[1];mem.ogp_lang=lang||'fr';try{if(lang||/embed\.html$/.test(location.pathname)||!localStorage.getItem('ogp_lang'))localStorage.setItem('ogp_lang',lang||'fr')}catch(_){}}catch(e){}
window.optigestionDesktop={initializeStorage:function(){return st},faceModel:async function(){return {ready:true}}};
window.OG_DEMO=true;})();
