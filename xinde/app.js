'use strict';
const q=s=>document.querySelector(s), $all=s=>Array.from(document.querySelectorAll(s));
const main=q('#main'), query=q('#query');
const symbols={
 save:'<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.8L5 21V4a1 1 0 0 1 1-1Z"/>',
 sun:'<circle cx="12" cy="12" r="4.4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.2 1.2m11.6 11.6L19 19M19 5l-1.2 1.2M6.2 17.8 5 19"/>',
 moon:'<path d="M21 14.2A9.2 9.2 0 0 1 9.8 3a9.2 9.2 0 1 0 11.2 11.2Z"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',external:'<path d="M5 19 19 5M6 5h13v13"/>',
};
const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+symbols[name]+'</svg>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let saved=[],recent=[],timer;
const moonav=q('#toggle');
function sync(){
 saved=read('saved',[]);recent=read('recent',[]);
 root.dataset.mode=read('mode',root.dataset.mode);
 const night=root.dataset.mode==='dark';
 moonav.title=night?'切换日间模式':'切换夜间模式';
 moonav.setAttribute('aria-label',moonav.title);moonav.innerHTML=icon(night?'sun':'moon');
}
moonav.onclick=()=>{root.dataset.mode=root.dataset.mode==='dark'?'light':'dark';write('mode',root.dataset.mode);sync()};
function toast(value){
 const t=q('#toast');t.textContent=value;t.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>t.classList.remove('show'),2000);
}
function feature(b){
 const pinned=saved.includes(b.id), pr=read('progress-'+b.id,0), resume=pr>.02&&pr<.97;
 const chapters=b.sections.map(([id,n,label])=>'<li><a href="'+b.path+'#'+id+'"><i>'+n+'</i>'+esc(label)+icon('arrow')+'</a></li>').join('');
 return '<article class="feature"><div class="bookrow"><a class="cover" href="'+b.path+'" aria-label="阅读《'+esc(b.title)+'》">'+coverOf(b)+'</a>'+
 '<div class="detail"><div class="eyebrow">'+b.topic+'<span></span>个人心得</div><h1><a href="'+b.path+'">'+esc(b.title).replace('AI','<span> AI </span>')+'</a></h1>'+
 '<div class="byline"><span>原作者 <strong>'+esc(b.author)+'</strong></span><a href="'+b.source+'" target="_blank" rel="noopener noreferrer" title="小红书号 IamYQY">小红书 ↗</a><a href="'+b.homepage+'" target="_blank" rel="noopener noreferrer">个人主页 ↗</a></div>'+
 '<p class="summary">'+esc(b.desc)+'</p><div class="buttons"><a class="cta" href="'+b.path+(pr>=.97?'#preface':'')+'">'+(resume?'继续阅读':pr>=.97?'重新阅读':'开始阅读')+icon('arrow')+'</a>'+
 '<button class="save" data-save="'+b.id+'" aria-pressed="'+pinned+'">'+icon('save')+(pinned?'已收藏':'收藏')+'</button>'+(resume?'<span class="percent">已读 '+Math.round(pr*100)+'%</span>':'')+'</div></div></div>'+
 '<div class="chapters"><div><h2>章节目录</h2><span>共 '+b.sections.length+' 章</span></div><ol>'+chapters+'</ol></div></article>';
}
function find(term){
 const terms=term.toLowerCase().split(/\s+/);
 const matches=s=>terms.every(t=>s.toLowerCase().includes(t));
 const entries=[];
 for(const b of library){
  if(matches([b.title,b.author,b.tags,b.topic,b.desc].join(' ')))entries.push([b.path,b.title,'全文 · '+b.author]);
  for(const [id,n,label,...subs] of b.sections){
   for(const [hash,name] of [[id,label],...subs]){
    if(matches(name))entries.push([b.path+'#'+hash,name,b.title+' · 第 '+n+' 章']);
   }
  }
 }
 return '<div class="results"><h1>搜索结果</h1>'+(entries.length?entries.map(([link,name,where])=>'<a href="'+link+'"><span>'+esc(name)+'<small>'+esc(where)+'</small></span>'+icon('arrow')+'</a>').join(''):'<p>没有找到相关内容。可以试试「选题」「写作」或作者名。</p>')+'<button id="clear">清除搜索</button></div>';
}
function render(){
 sync();
 const term=query.value.trim(), shelf=location.hash.startsWith('#shelf'),historyMode=location.hash==='#shelf/recent';
 $all('nav a').forEach(a=>{
  if(!term&&a.hash===(location.hash==='#contact'?'#contact':shelf?'#shelf':'#home'))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 document.title=(term?'搜索':shelf?'我的书架':'发现心得')+' · 心得书房';
 if(term){main.innerHTML=find(term);return}
 const shown=shelf?(historyMode?recent:saved).map(id=>library.find(b=>b.id===id)).filter(Boolean):library;
 const title=shelf?'<div class="shelfnav"><h2>我的书架</h2><a href="#shelf" aria-current="'+(!historyMode)+'">我的收藏</a><a href="#shelf/recent" aria-current="'+historyMode+'">最近阅读</a></div>':'';
 const empty='<div class="empty">'+icon('save')+'<h2>'+(historyMode?'还没有阅读记录':'还没有收藏的心得')+'</h2><a href="#home">去发现心得 →</a></div>';
 main.innerHTML=title+(shown.length?shown.map(feature).join(''):empty)+(shelf?'<p class="privacy">收藏和阅读进度仅保存在当前浏览器。</p>':'');
}
function go(){
 query.value='';render();
 if(location.hash==='#contact')q('#contact').scrollIntoView();
 else scrollTo(0,0);
}
main.addEventListener('click',e=>{
 const btn=e.target.closest('[data-save]');
 if(btn){
  const id=btn.dataset.save,adding=!saved.includes(id);
  const list=adding?[id,...saved]:saved.filter(x=>x!==id);
  if(!write('saved',list)){toast('当前浏览器无法保存收藏');return}
  render();toast(adding?'已加入我的书架':'已取消收藏');
 }else if(e.target.closest('#clear'))go();
});
query.addEventListener('input',()=>{render();scrollTo(0,0)});
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&document.activeElement!==query){e.preventDefault();query.focus();query.select()}
 if(e.key==='Escape'&&document.activeElement===query){query.value='';render();query.blur()}
});
q('#copy').onclick=async()=>{
 const a=q('.contact-line a');
 try{await navigator.clipboard.writeText(a.textContent);toast('邮箱已复制')}
 catch{const range=document.createRange();range.selectNodeContents(a);getSelection().removeAllRanges();getSelection().addRange(range);toast('已选中邮箱，可手动复制')}
};
$all('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{if(location.hash===a.hash)go()}));
addEventListener('hashchange',go);
addEventListener('pageshow',e=>{if(e.persisted)render()});
addEventListener('storage',render);
go();
