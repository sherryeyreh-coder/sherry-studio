(() => {
'use strict'
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
// Keep early clicks in order without making the room wait for analytics.js.
if (!window.studioStats) {
 const queue=[['page','home']]
 const add=(type,id)=>{ if(queue.length<110)queue.push([type,id]) }
 window.studioStats={queue,page:id=>add('page',id),click:id=>add('click',id)}
}
const track=id=>window.studioStats?.click(id)
const primary={fox:'fox_quiz',film:'film_fullscreen',cat:'cat_play',starlit:'starlit_replay',framepack:'framepack_try'}
const named={works:'nav_works',contact:'nav_contact',prev:'previous_work',next:'next_work',flip:'tower_flip',copy:'email_copy',return:'back_detail'}
const room=$('#room'), plate=$('#plate'), lens=$('#lens'), panel=$('#panel'), page=$('#page'), area=$('#objects'), motion=$('#motion'), toggle=$('#time'), hint=$('#discover'), flash=$('#flash')
const icons={
 ne:'M5 19 19 5 M6 5h13v13',close:'M5 5l14 14M5 19 19 5', right:'M3 12h18m-7-7 7 7-7 7',left:'M21 12H3m7-7-7 7 7 7',moon:'M20.8 14.3A9.3 9.3 0 0 1 9.7 3.2 9.3 9.3 0 1 0 20.8 14.3Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8z',shimmer:'M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 1v6m-3-3h6M20 17v5m-2.5-2.5h5',
 copy:'M8 8h12v13H8zM4 16H3V3h12v1',check:'M3 12l6 6L21 5',mail:'M2 5h20v14H2zM2 5l10 8L22 5',expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',rotate:'M21 11a9 9 0 1 0-3 8M21 4v7h-7',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6M7 10h6m-3-3v6',reset:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0zm-2 5 6 6M7 10h6'
}
const icon = id => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(id==='pause'?'2.6':'1.75')+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i))
const asset = name => window.files[name] || 'assets/'+name
const setHint=(el,msg)=>{el.title=msg; el.setAttribute('aria-label',msg)}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const state=window.studio={portrait:false,night:false,reduce:reduced.matches,hover:'',pointer:[0,0],effect:'',t0:0,paused:false}
const zoomBtn=document.createElement('button')
zoomBtn.id='zoom'
zoomBtn.innerHTML=icon('zoom')
setHint(zoomBtn,'放大探索')
$('#tools').append(zoomBtn)
const ann=msg=>$('#announcer').textContent=msg
let w,h,baseW,baseH,cw,ch,mx=0,my=0,px=0,py=0,zoom=1,tx=0,ty=0,tz=1,drag=null,blockClick=0,mode='',focusIndex=0,seq=0,departing=false
let zLeft,zTop,sw,sh,raf=0,backFocus=null,delay=0,lastMode=null
const places=[]
const hover=id=>{
  if(state.hover===id)return
  clearTimeout(delay)
  state.hover=id
  for(const item of places)item.hot.classList.toggle('lit',item.p.id===id||(!id&&item.p.id===(room.classList.contains('hunt')?'starlit':'tower')))
  const light=$('#focusLight')
  if(!id){light.style.opacity=0;return}
  const item=places.find(o=>o.p.id===id)
  if(!item)return
  const [x,y,ww,hh]=item.rect
  light.style.background='radial-gradient(ellipse '+ww/baseW*69+'% '+hh/baseH*67+'% at '+(x+ww/2)/baseW*100+'% '+(y+hh/2)/baseH*100+'%, #ffbd5038, transparent)'
  light.style.opacity='1'
}
function blurHover(){
  clearTimeout(delay)
  delay=setTimeout(()=>hover(''),95)
}
for(const [i,p] of projects.entries()){
 const target=document.createElement('div')
 target.className='target'
 target.setAttribute('aria-hidden','true')
 const hot=document.createElement('button')
 hot.type='button'
 hot.style.setProperty('--lag',(-i*.58)+'s')
 hot.className='hot'+(i>=3?' secret':'')+(i===0?' lit':'')
 hot.innerHTML='<span class="pin"></span><span class="tag">'+p.label+icon('ne')+'</span>'
 hot.setAttribute('aria-label',p.label+'，'+p.category)
 hot.dataset.id=target.dataset.id=p.id
 area.append(target,hot)
 for(const node of [hot,target]){
   node.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){clearTimeout(delay);if(!drag)hover(p.id)}})
   node.addEventListener('pointerleave',blurHover)
   node.addEventListener('click',e=>{if(performance.now()>blockClick)inspect(i,hot)})
 }
 hot.onfocus=()=>{if(hot.matches(':focus-visible')){hover(p.id);if(!hot.onscreen){recenter();layout(true)}}}
 hot.onblur=blurHover
 places.push({p,hot,target})
}
const lamp=document.createElement('button')
lamp.className='lamp'; lamp.tabIndex=-1
area.append(lamp)
lamp.onclick=()=>{ if(performance.now()>blockClick)changeLight() }
function resize(){
 w=room.clientWidth;h=room.clientHeight
 if(!w||!h)return
 const portrait=w/h<.815, tile=!portrait&&w/h<1.53
 state.portrait=portrait
 state.tile=tile
 const prefix=portrait?'mobile':tile?'tile':'wide'
 if(lastMode!==prefix){
  lastMode=prefix
  $('#sunset').src=asset(prefix+'.webp')
  const loadNight=()=>{if(lastMode===prefix)$('#moonlight').src=asset(prefix+'-night.webp')}
  if(state.night)loadNight()
  else $('#sunset').decode().then(()=>setTimeout(loadNight,1200)).catch(()=>{})
 }
 baseW=portrait?852:1672;baseH=portrait?1846:tile?1672:941
 // Protect all three focal objects on tablets and ultrawide displays.
 const ratio=portrait?clamp(w/h,.428,.479):tile?clamp(w/h,.956,1.02):clamp(w/h,1.685,1.915)
 const scale=1.031
 cw=Math.max(w,h*ratio)*scale
 ch=Math.max(h,w/ratio)*scale
 if(portrait)ch=Math.min(ch,h*1.5)
 else if(!tile)ch=Math.min(ch,1.22*h)
 for(const o of places){
  o.rect=(portrait?o.p.mobile:o.p.wide).slice()
  o.dir=o.rect[6]
  if(tile){o.rect[1]+=316;o.rect[5]+=316;if(o.p.id==='starlit'){o.rect[0]+=32;o.rect[4]+=32}}
  if(!portrait&&!tile&&w/h>2&&o.p.id==='starlit')o.rect[5]=142
  if(portrait&&w/h>.685&&o.p.id==='starlit')o.rect[5]=467
  o.hot.classList.remove('left','up','right')
  if(!portrait&&o.p.id==='film'&&(w/h<1.74||w<1270)){o.dir='up';o.rect[4]=1406;o.rect[5]=(tile?316:0)+599}
  if(portrait&&o.p.id==='cat')o.dir='left'
  if(tile&&w/h<.96&&o.p.id==='framepack')o.rect[4]=240
  o.hot.classList.add(o.dir)
 }
 plate.style.width=cw+'px';plate.style.height=ch+'px'
 for(const o of places){ o.bw=o.hot.offsetWidth+15; o.bh=o.hot.offsetHeight }
 recenter();layout(true)
}
function recenter(){
 tx=ty=0;tz=1
 zoomBtn.innerHTML=icon('zoom');setHint(zoomBtn,'放大探索')
 room.classList.remove('magnified')
 invalidate()
}
function bound(){
 const rx=(cw*tz-w)/2,ry=(ch*tz-h)/2
 tx=clamp(tx,-rx,rx);ty=clamp(ty,-ry,ry)
}
function layout(immediate){
 if(!w)return
 bound()
 const k=immediate||state.reduce?1:drag?.4:.136
 const sx=state.reduce||tz>1?0:-mx*Math.min(10,(cw-w)*.4),sy=state.reduce||tz>1?0:-my*Math.min(7,(ch-h)*.4)
 const goX=tx+sx,goY=ty+sy
 px+=(goX-px)*k;py+=(goY-py)*k;zoom+=(tz-zoom)*k
 sw=cw*zoom; sh=ch*zoom
 zLeft=(w-sw)*.5+px; zTop=(h-sh)*.5+py
 plate.style.transform='translate3d('+(zLeft+(sw-cw)/2)+'px,'+(zTop+(sh-ch)/2)+'px,0) scale('+zoom+')'
 function position(el,rect){
  const [x,y,b,d]=rect
  el.style.cssText='width:'+b/baseW*sw+'px;height:'+d/baseH*sh+'px;transform:translate3d('+(zLeft+x/baseW*sw)+'px,'+(zTop+y/baseH*sh)+'px,0)'
 }
 for(const o of places){
  const {rect:r,hot,dir}=o
  position(o.target,r)
  let x=zLeft+r[4]/baseW*sw,y=zTop+r[5]/baseH*sh
  const show=zoom<1.02||(x>=-4&&x<=w+4&&y>=0&&y<=h)
  hot.onscreen=show
  hot.style.visibility=show?'':'hidden'
  const wide=dir==='right',top=dir==='up'
  if(top)x=clamp(x,o.bw*.5+1,w-o.bw*.5-1)
  else if(wide)x=clamp(x,18,w-o.bw+3)
  else x=clamp(x,o.bw-2,w-19)
  y=clamp(y,top?o.bh+5:30,h-27)
  hot.style.left=x+'px';hot.style.top=y+'px'
 }
 position(lamp,state.portrait?[703,496,149,154]:[1498,state.tile?425:109,157,143])
 if(Math.abs(goX-px)+Math.abs(goY-py)+Math.abs(tz-zoom)*100>.034)invalidate()
}
function invalidate(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;layout(false)})}
function magnify(z,x=w/2,y=h/2){
 z=clamp(z,1,2.15)
 if(z<1.018)return recenter()
 tx+=(x-w/2-tx)*(1-z/tz);ty+=(y-h/2-ty)*(1-z/tz);tz=z;bound()
 zoomBtn.innerHTML=icon('reset');setHint(zoomBtn,'恢复全景')
 room.classList.add('magnified')
 invalidate()
}
zoomBtn.onclick=()=>{track('zoom_toggle');tz>1?recenter():magnify(1.55,w*.54,h*.55)}
room.addEventListener('pointermove',e=>{
 if(!drag&&e.pointerType==='mouse'&&!panel.open){
  mx=e.clientX/w*2-1;my=e.clientY/h*2-1
  state.pointer=[mx,my];invalidate()
 }
 if(drag&&drag.id===e.pointerId){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)>7){
   drag.moved=true;room.setPointerCapture(e.pointerId);hover('');room.classList.add('grabbing')
  }
  if(drag.moved){tx=drag.tx+dx;ty=drag.ty+dy;bound();invalidate()}
 }
})
room.addEventListener('wheel',e=>{
 if(e.ctrlKey||panel.open||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
 e.preventDefault()
 magnify(tz*Math.exp(clamp(-e.deltaY*(e.deltaMode===1?.04:.0025),-.25,.25)),e.clientX,e.clientY)
},{passive:false})
room.onpointerdown=e=>{
 if(e.button!==0||e.target.closest('header,footer')||departing)return
 if(tz>1||cw-w>42||ch-h>42)drag={x:e.clientX,y:e.clientY,id:e.pointerId,tx,ty,moved:false}
}
function release(e){
 if(!drag||e.pointerId!==drag.id)return
 if(drag.moved)blockClick=performance.now()+250
 drag=null;room.classList.remove('grabbing')
}
room.onpointerup=room.onpointercancel=release
room.onpointerleave=()=>{mx=my=0;state.pointer=[0,0];invalidate()}
room.ondblclick=e=>{if(!e.target.closest('button,.target'))magnify(tz>1?1:1.6,e.clientX,e.clientY)}
function changeLight(){
 if(!state.night)$('#moonlight').src=asset(lastMode+'-night.webp')
 state.night=!state.night
 track(state.night?'switch_night':'switch_day')
 room.classList.toggle('night',state.night)
 const msg=state.night?'切换到夕阳':'切换到夜晚'
 toggle.innerHTML=icon(state.night?'sun':'moon')+'<span>'+(state.night?'夕照':'入夜')+'</span>'
 setHint(toggle,msg);setHint(lamp,msg)
 ann(state.night?'夜色降临，木塔亮起了灯。':'窗外又是金色的夕阳。')
}
toggle.onclick=changeLight;setHint(lamp,'切换到夜晚')
function motionUI(){
 room.classList.toggle('off',state.reduce)
 setHint(motion,state.reduce?'开启动效':'暂停动效')
 motion.innerHTML=icon(state.reduce?'play':'pause')
 invalidate()
}
motion.onclick=()=>{track('motion_toggle');state.reduce=!state.reduce;motionUI()}
reduced.addEventListener?.('change',()=>{state.reduce=reduced.matches;motionUI()})
let hunting=false
hint.onclick=e=>{
 if(e.isTrusted)track(hunting?'show_main':'show_hidden')
 recenter()
 hunting=!hunting
 room.classList.toggle('hunt',hunting)
 hint.setAttribute('aria-pressed',String(hunting))
 hint.innerHTML=icon(hunting?'grid':'shimmer')+'<span>'+(hunting?'主作品':'找彩蛋')+'</span>'
 hover(hunting?'starlit':'tower');blurHover()
 ann(hunting?'彩蛋藏在电脑、星球仪和小猫旁。':'显示主作品')
}
function inspect(i,button){
 if(panel.open||departing)return
 track('open_'+projects[i].id)
 backFocus=button
 const o=places[i],r=o.rect
 const x=zLeft+(r[0]+r[2]*.5)/baseW*sw,y=zTop+(r[1]+r[3]*.5)/baseH*sh
 lens.style.transformOrigin=x+'px '+y+'px'
 state.effect=o.p.id;state.t0=performance.now()
 if(!state.reduce){
  room.classList.add('inspect')
  if(o.p.id==='film')flash.animate([{opacity:0},{opacity:.72,offset:.24},{opacity:0}],{duration:500})
 }
 departing=true
 const n=++seq
 setTimeout(()=>{if(n===seq){departing=false;detail(i)}},state.reduce?0: (o.p.id==='fox'||o.p.id==='cat'?705:440))
}
function show(kind,content){
 ++seq;departing=false
 if(!panel.open&&!backFocus)backFocus=document.activeElement
 mode=kind;state.paused=true
 panel.classList.remove('screen')
 panel.dataset.page=kind
 panel.dataset.view=kind==='detail'?projects[focusIndex].id:kind
 page.querySelector('video')?.pause()
 page.innerHTML=content
 page.scrollTop=0
 if(!panel.open)panel.showModal()
 else if(!state.reduce)page.animate([{opacity:.2,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240})
 window.studioStats?.page(panel.dataset.view)
 const title=$('#panelTitle')
 title.tabIndex=-1;title.focus({preventScroll:true})
}
function exit(){
 if(panel.classList.contains('screen')){
  panel.classList.remove('screen')
  $('#close').setAttribute('aria-label','回到工作室')
  return
 }
 if(panel.open)panel.close()
 resetPanel()
}
function resetPanel(){
 ++seq;departing=false;mode=''
 window.studioStats?.page('home')
 state.effect='';state.paused=false
 room.classList.remove('inspect')
 page.querySelector('video')?.pause()
 page.replaceChildren()
 hover('')
 if(backFocus?.isConnected)backFocus.focus({preventScroll:true})
 backFocus=null
}
panel.oncancel=e=>{e.preventDefault();exit()}
$('#close').onclick=exit
panel.onclick=e=>{
 if(e.target===panel){
  const r=panel.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)exit()
 }
}
const eyebrow=text=>'<div class="eyebrow"><b class="spark"></b>'+text+'</div>'
const back=(title='全部作品',action='works')=>'<button class="back" data-action="'+action+'">'+icon('left')+title+'</button>'
const aBtn=(name,act,symbol='right')=>'<button class="btn" data-action="'+act+'">'+name+icon(symbol)+'</button>'
const num=n=>String(n).padStart(2,'0')
function listing(){
 const rows=projects.map((p,i)=>'<button class="entry" data-project="'+i+'"><span class="thumb"><img alt="" src="'+asset(p.image)+'" style="object-position:'+({fox:'77% 8%',cat:'50% 48%',starlit:'50% 36%'}[p.id]||'center')+'"></span><span><strong>'+p.title+'</strong><small>'+p.line+'</small></span><small>'+p.category+'</small>'+icon('ne')+'</button>').join('')
 show('works','<section class="sheet">'+eyebrow('SHERRY')+'<h2 id="panelTitle">全部作品</h2><div class="entries">'+rows+'</div></section>')
}
function about(){
 show('about','<article class="letter">'+eyebrow('关于我')+'<h2 id="panelTitle">你好，我是 Sherry。</h2><p>我喜欢用 AI 把一些小念头做出来。</p><p>想看看木塔的第五层，就做一座可以走进去的塔。想让朋友多花一点时间拆信，就请一只睡着的猫帮忙。</p><p>这间屋子里，摆着我的游戏、短片和小工具。你可以先摸摸那只猫。</p><div class="sign">Sherry</div><div class="actions">'+aBtn('看看作品','works')+'<button class="textlink" data-action="contact">给我写信</button></div></article>')
}
function contact(){
 show('contact','<article class="letter">'+eyebrow('联系我')+'<h2 id="panelTitle">给 Sherry 写封信</h2><p>想聊聊一个点子，或是告诉我你最喜欢房间里的哪件作品？欢迎来信。</p><a class="mail" href="mailto:'+email+'">'+email+'</a><div class="actions"><a class="btn" href="mailto:'+email+'">写邮件 '+icon('mail')+'</a><button class="textlink" data-action="copy" aria-live="polite">复制邮箱 '+icon('copy')+'</button></div></article>')
}
async function copy(button){
 let ok=false
 try{await navigator.clipboard.writeText(email);ok=true}catch{
  let field=document.createElement('textarea');field.value=email;field.style.cssText='position:fixed;left:0;top:0;opacity:0'
  page.append(field);field.select()
  try{ok=document.execCommand('copy')}catch{}
  field.remove();button.focus()
 }
 button.innerHTML=ok?'已复制 '+icon('check'):'请选中上方邮箱复制'
 if(!ok){const s=getSelection(),r=document.createRange();r.selectNodeContents($('.mail'));s.removeAllRanges();s.addRange(r)}
}
function detail(i){
 i=(i+projects.length)%projects.length;focusIndex=i
 const p=projects[i],pic=asset(p.image)
 let art='<img src="'+pic+'" alt="'+p.title+'预览">'
 if(p.more)art='<div class="pair">'+art+'<img alt="塔内游戏画面" src="'+asset(p.more)+'"></div><button class="change" data-action="flip">'+icon('rotate')+'看塔内</button>'
 if(p.video)art='<video playsinline muted controls preload="metadata" aria-label="'+p.title+' · 静音预览" poster="'+pic+'" src="'+asset(p.video)+'" style="--ratio:'+p.aspect+'"></video>'
 const action=p.url?'<a class="btn" href="'+p.url+'" target="_blank" rel="noopener noreferrer">'+p.cta+' '+icon('ne')+'</a>':aBtn(p.cta,'action',p.id==='film'?'expand':p.id==='starlit'?'rotate':p.id==='cat'?'play':'right')
 const pager='<div class="pager"><span>'+num(i+1)+' / '+num(projects.length)+'</span><button class="round" aria-label="上一件作品" data-action="prev">'+icon('left')+'</button><button class="round" aria-label="下一件作品" data-action="next">'+icon('right')+'</button></div>'
 show('detail','<article class="spread"><div class="media"><img alt="" class="wash" src="'+pic+'">'+art+'</div><div class="words">'+back()+eyebrow(p.category)+'<h2 id="panelTitle">'+p.title+'</h2>'+(p.subtitle?'<h3>'+p.subtitle+'</h3>':'')+'<p>'+p.body+'</p>'+(p.note?'<small>'+p.note+'</small>':'')+'<div class="actions">'+action+'</div>'+pager+'</div></article>')
 const video=page.querySelector('video')
 if(video){
  video.muted=true
  if(!state.reduce&&p.id!=='cat')video.play().catch(()=>{})
  if(p.id==='starlit'&&(state.reduce||video.paused))$('.words .btn').innerHTML='拆开来信 '+icon('play')
  if(p.id==='starlit')video.onplaying=()=>{if(video.isConnected)$('.words .btn').innerHTML='再拆一次 '+icon('rotate')}
  if(p.id==='cat')video.onplaying=()=>{if(video.isConnected)$('.words .btn').innerHTML='再看一次 '+icon('rotate')}
 }
}
function quiz(){
 show('quiz','<article class="letter">'+back('小狐邮局','return')+eyebrow('第一站')+'<h2 id="panelTitle">小狐狸把信藏在哪儿了？</h2><p>我有扶手，却不会拥抱。<br>一家人挨着我，就挨得更近了。</p><div class="choices">'+['枕头','沙发','椅子'].map((name,i)=>'<button class="btn" data-guess="'+i+'">'+name+'</button>').join('')+'</div><p id="answer" role="status"></p></article>')
}
function apply(){
 const p=projects[focusIndex]
 if(p.id==='fox')return quiz()
 if(p.tool){
  show('tool','<section class="toolhead">'+back('图签','return')+'<h2 class="sr" id="panelTitle">图签试用</h2></section><iframe sandbox="allow-scripts allow-downloads" title="图签商品图批量出片"></iframe>')
  const iframe=$('iframe')
  if(window.files[p.tool])iframe.srcdoc=new TextDecoder().decode(Uint8Array.from(atob(window.files[p.tool].split(',')[1]),c=>c.charCodeAt(0)))
  else iframe.src=asset(p.tool)
  return
 }
 const v=page.querySelector('video')
 if(!v)return
 if(p.id==='film'){
   if(v.ended)v.currentTime=0
   v.play().catch(()=>{})
   const fallback=()=>{panel.classList.add('screen');page.scrollTop=0;$('#close').setAttribute('aria-label','退出全屏')}
   if(v.requestFullscreen)v.requestFullscreen().catch(fallback)
   else if(v.webkitEnterFullscreen)try{v.webkitEnterFullscreen()}catch{fallback()}
   else fallback()
 }else{v.currentTime=0;v.play().catch(()=>{})}
}
const actions={
 works:listing,about,contact,copy,prev:()=>detail(focusIndex-1),next:()=>detail(focusIndex+1),
 flip:button=>{button.innerHTML=icon('rotate')+($('.pair').classList.toggle('inside')?'看塔外':'看塔内')},
 action:apply,return:()=>detail(focusIndex)
}
window.addEventListener('message',e=>{
 const tool=page.querySelector('iframe')
 if(mode==='tool' && tool && e.source===tool.contentWindow && e.origin==='null' &&
    ['framepack_choose','framepack_download','framepack_reset'].includes(e.data)) track(e.data)
})
page.onclick=e=>{
 const link=e.target.closest('a')
 if(link && mode==='contact')track('email_write')
 if(link && mode==='detail' && projects[focusIndex].id==='tower')track('tower_enter')
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.project!=null){
  const i=Number(b.dataset.project)
  track('open_'+projects[i].id)
  return detail(i)
 }
 if(b.dataset.guess!=null){
  track('fox_guess')
  const win=b.dataset.guess==='1'
  $('#answer').textContent=win?'找到了！拆信前，先说一件对方做过、你还记得的小事。':'再想想，客厅里哪里坐得下一家人？'
  if(win)$('.choices').innerHTML=aBtn('回到小狐邮局','return','left')
  return
 }
 const action=b.dataset.action
 track(action==='action'?primary[projects[focusIndex].id]:
       action==='works'&&b.classList.contains('back')?'back_works':named[action])
 actions[action]?.(b)
}
$$('[data-page]').forEach(b=>b.onclick=()=>{if(!departing){track('nav_'+b.dataset.page);actions[b.dataset.page]()}})
$('#logo').onclick=()=>{if(!departing){track('nav_about');about()}}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||document.fullscreenElement)return
 if(panel.open){
  if(panel.classList.contains('screen')||e.target.tagName==='VIDEO')return
  if(mode==='detail'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();detail(focusIndex+(e.key==='ArrowLeft'?-1:1))}
 }else if(e.key==='Escape'){if(departing)resetPanel();else if(tz>1)recenter();else if(hunting)hint.click()}
 else if(e.key==='+'||e.key==='=')magnify(tz+.3)
 else if(e.key==='-')magnify(tz-.3)
 else if(tz>1&&e.key.startsWith('Arrow')){
  e.preventDefault()
  tx+=({ArrowLeft:65,ArrowRight:-65}[e.key]||0);ty+=({ArrowUp:65,ArrowDown:-65}[e.key]||0)
  invalidate()
 }
})
window.addEventListener('resize',resize)
motionUI();resize()
})()
