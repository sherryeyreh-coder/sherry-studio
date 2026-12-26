// Only canonical views and named controls are allowed to leave the page.
;(() => {
  'use strict'
  const config = {
    productId: 'f3187174-1377-4627-8344-103cb89b5f0b',
    siteId: 'production',
    supabaseUrl: 'https://dynycvoiaoswedxbqpnr.supabase.co',
    publishableKey: 'sb_publishable_ZKPEkEPLl-4BuVtEt9_IZA_nXNku-8h'
  }
  const pending=window.studioStats?.queue
  if (window.studioStats && !pending) return
  window.studioStats={page(){},click(){}}
  if (!['https:', 'http:'].includes(location.protocol) ||
      navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' ||
      !window.crypto?.randomUUID || !window.fetch) return

  const root = '/sherry-studio/'
  const details = ['tower','fox','film','cat','starlit','framepack']
  const views = new Map([
    ['home', root], ['works', root+'works'], ['about', root+'about'],
    ['contact', root+'contact'], ['quiz', root+'works/fox/quiz'],
    ['tool', root+'assets/framepack.html'],
    ...details.map(id => [id, root+'works/'+id])
  ])
  const buttons = new Set([
    'nav_works','nav_about','nav_contact','email_write','email_copy',
    'show_hidden','show_main','switch_day','switch_night','motion_toggle','zoom_toggle',
    'previous_work','next_work','back_works','back_detail','tower_flip','tower_enter',
    'fox_quiz','fox_guess','film_fullscreen','cat_play','starlit_replay','framepack_try',
    'framepack_choose','framepack_download','framepack_reset',
    ...details.map(id => 'open_'+id)
  ])
  const storage = 'mp_visitor_v1:'+config.productId+':'+config.siteId
  const ttl = 180 * 86400000
  const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
  let visitor, current
  const recent = []
  function anonymousId(now) {
    const valid = v => typeof v?.id === 'string' && uuid.test(v.id) &&
      Number.isSafeInteger(v.created) && now >= v.created && now-v.created < ttl
    if (valid(visitor)) return visitor.id
    try {
      const saved = JSON.parse(localStorage.getItem(storage))
      if (valid(saved)) visitor = saved
    } catch {}
    if (!valid(visitor)) {
      visitor = {id:crypto.randomUUID(), created:now}
      try { localStorage.setItem(storage, JSON.stringify(visitor)) } catch {}
    }
    return visitor.id
  }
  function send(type,key) {
    try {
      const now = Date.now()
      while (recent.length && recent[0] <= now-60000) recent.shift()
      if (recent.length >= 110) return
      recent.push(now)
      const body = JSON.stringify({
        p_event_id:crypto.randomUUID(), p_product_id:config.productId,
        p_visitor_id:anonymousId(now), p_event_type:type, p_event_key:key,
        p_site_id:config.siteId, p_occurred_at:new Date(now).toISOString()
      })
      if (body.length > 1024) return
      fetch(config.supabaseUrl+'/rest/v1/rpc/record_product_analytics_event', {
        method:'POST', headers:{'Content-Type':'application/json',apikey:config.publishableKey},
        body, keepalive:true, mode:'cors', credentials:'omit', referrerPolicy:'no-referrer',
        redirect:'error'
      }).catch(()=>{})
    } catch {} // No retries or persistent queue. Analytics cannot block the UI.
  }
  function page(id, restored=false) {
    if (!views.has(id) || (!restored && current===id)) return
    current=id
    send('page_view',views.get(id))
  }
  function click(id) {
    if (buttons.has(id)) send('button_click',id)
  }
  window.studioStats = {page,click}
  addEventListener('pageshow',e=>{ if(e.persisted && current) page(current,true) })
  if (document.getElementById('room')) {
    page('home')
    for(const [kind,id] of pending || []) {
      if (kind==='page') page(id)
      if (kind==='click') click(id)
    }
  } else if (window.parent===window && document.getElementById('download')) {
    page('tool')
    for (const id of ['choose','download','reset']) {
      document.getElementById(id)?.addEventListener('click',()=>click('framepack_'+id))
    }
  }
})()
