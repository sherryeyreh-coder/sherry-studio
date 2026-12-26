const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright-core')
const origin='https://sherryeyreh-coder.github.io'
const home=origin+'/sherry-studio/'
const rpc='https://dynycvoiaoswedxbqpnr.supabase.co/rest/v1/rpc/record_product_analytics_event'
const productId='f3187174-1377-4627-8344-103cb89b5f0b'
const storage='mp_visitor_v1:'+productId+':production'
const root=path.resolve(__dirname,'../dist')
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try {
 const p=await browser.newPage({reducedMotion:'reduce'})
 p.setDefaultTimeout(5500)
 const errors=[],events=[],other=[]
 let fail=false,hold=false,resume
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/*',async route=>{
  const req=route.request(),url=req.url()
  if (url===rpc) {
   events.push({data:req.postDataJSON(),headers:req.headers(),method:req.method()})
   if(fail)return route.abort()
   return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'true'})
  }
  if(!url.startsWith(home)){other.push(url);return route.abort()}
  const f=path.resolve(root,new URL(url).pathname.slice('/sherry-studio/'.length)||'index.html')
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return route.abort()
  if(hold&&f.endsWith('/analytics.js'))await new Promise(r=>resume=r)
  return route.fulfill({path:f})
 })
 const open=()=>p.goto(home+'?private=SECRET#secret-hash')
 const click=s=>p.locator(s).first().click()
 const action=id=>click('[data-action="'+id+'"]')
 const view=s=>'/sherry-studio/'+s
 const expectEvents=async(...keys)=>{
  for(let i=0;i<50&&events.length<keys.length;i++)await p.waitForTimeout(40)
  await p.waitForTimeout(120)
  assert.deepEqual(events.map(e=>e.data.p_event_key),keys)
  for(const {data:d,headers:h,method:m} of events){
   assert.equal(m,'POST');assert(!h.referer&&!h.cookie&&!h.authorization)
   assert(h.apikey.startsWith('sb_publishable_'))
   assert.deepEqual(Object.keys(d).sort(),['p_event_id','p_event_key','p_event_type','p_occurred_at','p_product_id','p_site_id','p_visitor_id'])
   assert.equal(d.p_product_id,productId);assert.equal(d.p_site_id,'production')
   assert.equal(d.p_event_type,d.p_event_key.startsWith('/')?'page_view':'button_click')
   assert.match(d.p_visitor_id,/^[a-f0-9-]{36}$/)
   assert(!/SECRET|secret-hash|@|[?#]/.test(JSON.stringify(d)))
  }
  assert.equal(new Set(events.map(e=>e.data.p_event_id)).size,keys.length)
  if(keys.length)assert.equal(new Set(events.map(e=>e.data.p_visitor_id)).size,1)
  events.length=0
 }
 await open()
 async function firstEvent(){for(let n=0;n<100&&!events.length;n++)await p.waitForTimeout(25);assert(events.length)}
 await firstEvent()
 const visitor=events[0].data.p_visitor_id
 await expectEvents(view(''))
 await p.reload()
 await firstEvent()
 assert.equal(events[0].data.p_visitor_id,visitor)
 await p.evaluate(()=>{history.replaceState({},'', '?SECRET#secret-hash');window.studioStats.page('home');window.studioStats.click('SECRET');window.studioStats.page('/SECRET')})
 await click('nav [data-page=works]');await click('[data-project="0"]')
 await action('flip');await action('next');await action('action')
 await click('[data-guess="1"]');await action('return');await click('#close')
 await expectEvents(view(''),'nav_works',view('works'),'open_tower',view('works/tower'),'tower_flip','next_work',view('works/fox'),'fox_quiz',view('works/fox/quiz'),'fox_guess','back_detail',view('works/fox'),view(''))
 await click('#discover');await click('.hot[data-id=framepack]');await action('action')
 const f=p.frameLocator('iframe')
 await f.locator("#strip .thumb").first().waitFor()
 await f.locator('#reset').click()
 await f.locator('input[type=text],input:not([type])').first().fill('SECRET')
 await Promise.all([p.waitForEvent("download"),f.locator("#download").click()]);await p.waitForTimeout(180)
 await action('return');await click('#close')
 await expectEvents('show_hidden','open_framepack',view('works/framepack'),'framepack_try',view('assets/framepack.html'),'framepack_reset','framepack_download','back_detail',view('works/framepack'),view(''))
 await p.goto(home+'assets/framepack.html?private=SECRET')
 await fStandalone()
 async function fStandalone(){await p.locator('#reset').click();await expectEvents(view('assets/framepack.html'),'framepack_reset')}
 await p.evaluate(k=>{const v=JSON.parse(localStorage.getItem(k));v.created=1;localStorage.setItem(k,JSON.stringify(v))},storage)
 fail=true
 await open();await firstEvent();assert.notEqual(events[0].data.p_visitor_id,visitor)
 await click('#time');await click('nav [data-page=about]');await action('contact');await action('copy')
 assert.equal(await p.textContent('.mail'),'sherryeyrew@163.com')
 await p.keyboard.press('Escape')
 await expectEvents(view(''),'switch_night','nav_about',view('about'),'nav_contact',view('contact'),'email_copy',view(''))
 fail=false;hold=true
 await p.goto(home,{waitUntil:'domcontentloaded'})
 await click('nav [data-page=works]')
 await p.waitForTimeout(100);resume()
 await expectEvents(view(''),'nav_works',view('works'))
 hold=false
 await p.addInitScript(()=>Object.defineProperty(navigator,'globalPrivacyControl',{value:true}))
 await open();await click('nav [data-page=works]');assert.equal(await p.locator('.entry').count(),6)
 await expectEvents()
 assert.deepEqual(errors,[]);assert.deepEqual(other,[])
 console.log('PASS mocked RPC: initial/SPA/early navigation, unique clicks, privacy, UV persistence/expiry, iframe, GPC, failure isolation')
 } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
