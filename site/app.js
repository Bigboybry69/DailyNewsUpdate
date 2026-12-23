const $ = selector => document.querySelector(selector)
const uscis = 'https://www.uscis.gov/'
const state = 'https://travel.state.gov/content/travel/en/us-visas/'
const guides = {
  'All': ['Taiwan student checklist', 'Start with F-1 for study and work authorization. Track H-1B for employer sponsorship, EB-3 for permanent residence and DV for the separate diversity lottery. For a visa appointment in Taiwan, check AIT.',
    {'AIT Taiwan':'https://www.ait.org.tw/visas/', 'USCIS alerts':uscis+'newsroom/alerts','Visa Bulletin':state+'visa-information-resources/visa-bulletin.html'}],
  'F-1':['Before working or traveling','Ask your designated school official about your I-20, travel signature and CPT or OPT authorization. A visa stamp and your permitted stay have different timelines. Check your I-94 after entry.',
    {'USCIS student guide':uscis+'working-in-the-united-states/students-and-exchange-visitors/students-and-employment','I-94':'https://i94.cbp.dhs.gov/','Study in the States':'https://studyinthestates.dhs.gov/'}],
  'H-1B':['From OPT to sponsored work','Check the cap registration window with your employer. Selection alone does not authorize work. Ask your school whether a timely change-of-status petition covers a gap after OPT.',
    {'Cap season':uscis+'working-in-the-united-states/temporary-workers/h-1b-specialty-occupations/h-1b-cap-season','Registration':uscis+'working-in-the-united-states/temporary-workers/h-1b-specialty-occupations/h-1b-electronic-registration-process'}],
  'EB-3':['Read the monthly Visa Bulletin','If born in Taiwan, generally use “All Chargeability Areas Except Those Listed” unless Taiwan appears separately or an exception applies. Compare your priority date with the 3rd or Other Workers row. For adjustment of status, check which chart USCIS accepts this month.',
    {'Visa Bulletin':state+'visa-information-resources/visa-bulletin.html','USCIS filing charts':uscis+'visabulletininfo','EB-3 overview':uscis+'working-in-the-united-states/permanent-workers/employment-based-immigration-third-preference-eb-3'}],
  'DV Lottery':['Diversity Visa entry & results','Check the specific program year for Taiwan eligibility and entry dates. Eligibility generally depends on birthplace. Keep your confirmation number private and check selection through the official portal. Selection does not guarantee a visa.',
    {'Yearly instructions':state+'immigrate/diversity-visa-program-entry/diversity-visa-instructions.html','Entry & status':'https://dvprogram.state.gov/'}]
}
guides['Immigration law']=['Immigration policy','Check agency alerts for changes that affect multiple visa categories.',{'USCIS alerts':uscis+'newsroom/alerts','Federal Register':'https://www.federalregister.gov/'}]
let missingTopics=[]
let everything=false, limit=3
let category='All', saved=false, records=[], info='', busy=false
const bookmarks=JSON.parse(localStorage.getItem('visa-saved')||'[]')
function add(parent,tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
function link(parent,title,url){
  const a=add(parent,'a',title+' ↗')
  a.href=url
  a.target='_blank'
  a.rel='noopener'
}
function kind(row){
  return ({PRORULE:2,'Proposed Rule':2,RULE:1,Rule:1,'Final Rule':1})[row.type]||3
}
function date(str){
  return new Date(str+'T12:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'})
}
function policy(row,today){
  if(row.historical)return [4,'Archive','']
  if(kind(row)===2)return [2,'Proposed','proposal']
  if(/^(?:temporary )?suspension of|^stay of (?:the )?effective date/i.test(row.title))return [3,'Suspension notice','block']
  if(kind(row)===1){
    if(row.effective_on>today)return [1,'Final · scheduled','final']
    if(row.effective_on && row.effective_on<=today)return [1,'Final · date reached','past']
    return [1,'Final published','final']
  }
  return [4,'Unconfirmed','']
}
function render(){
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'America/New_York'})
  const compact=!saved&&!everything
  $('#saved').ariaPressed=String(saved)
  $('nav').replaceChildren()
  for(const name in guides){
    const button=add($('nav'),'button',name)
    button.ariaPressed=String(category===name)
    button.onclick=()=>{category=name;limit=3;render()}
  }
  const [title,body,links]=guides[category]
  const guide=$('#guide')
  guide.replaceChildren()
  add(guide,'summary',title+' & links')
  if(category!=='All')add(guide,'p',body)
  for(const [label,url] of Object.entries(links))link(guide,label,url)
  $('#heading').textContent=saved?'Saved':everything?'All records':'Latest'
  $('#status').textContent=saved?'Saved copies may be outdated.':info
  $('#scope').hidden=saved
  $('#scope').textContent=everything?'Latest':'All records'
  const list=$('#list')
  list.replaceChildren()
  const filter=$('select').selectedIndex
  const shown=new Set()
  const candidates=[]
  for(const row of saved?bookmarks:records){
    const paths=row.topic.split(' · ')
    if(category!=='All'&&!paths.includes(category))continue
    const status=policy(row,today)
    if(filter && filter!==status[0])continue
    const item=brief(row)
    if(compact && (!item.relevant || row.historical))continue
    if(compact && category==='All'){
      if(!paths.some(t=>t!=='Immigration law' && topics[t]?.test(row.title+' '+(row.abstract||''))))continue
      if(/collection|information request|comment request|routine review|OMB approval|petition for exemption|privacy act/i.test(row.title))continue
      if(!paths.some(t=>t!=='Immigration law' && topics[t]?.test(row.title)) &&
         !/cap.gap|wage|work authorization|duration of status|labor certification|training|lottery/i.test(row.title))continue
    }
    candidates.push({row,status,item,paths})
  }
  let visible=candidates.slice(0,limit)
  if(compact){
    // Reserve space for the nearest dates before selecting the latest publications.
    const upcoming=[]
    for(const entry of candidates){
      const {row}=entry
      const events=[]
      if(kind(row)===1 && row.effective_on>today)
        events.push({day:row.effective_on,label:'Scheduled start'})
      if(row.comments_close_on>=today)
        events.push({day:row.comments_close_on,label:'Comments due'})
      if(events.length){
        entry.next=events.sort((a,b)=>a.day.localeCompare(b.day))[0]
        upcoming.push(entry)
      }
    }
    upcoming.sort((a,b)=>a.next.day.localeCompare(b.next.day))
    const latest=[]
    for(const entry of candidates){
      if(entry.next)continue
      if(category==='All' && entry.paths.every(t=>shown.has(t)))continue
      entry.paths.forEach(t=>shown.add(t))
      latest.push(entry)
    }
    const soon=upcoming.slice(0,latest.length?2:3)
    visible=[...latest.slice(0,3-soon.length),...soon]
    if(!latest.length && soon.length)$('#heading').textContent='Coming up'
  }
  let started=false
  for(const {row,status,item,next} of visible){
    if(next&&!started){
      if(list.children.length)add(list,'h2','Coming up')
      started=true
    }
    const article=add(list,'article','')
    const top=add(article,'div','')
    top.className='row'
    add(top,'b',row.topic)
    const badge=add(top,'span',status[1])
    badge.className='tag '+status[2]
    if(next)add(article,'div',next.label+' · '+date(next.day)).className='event'
    add(article,'h3',item.summary)
    const lines=['Published '+date(row.publication_date)]
    if(kind(row)===1 && next?.label!=='Scheduled start')lines.push(row.effective_on?'Listed start '+date(row.effective_on):'Start date unverified')
    if(row.comments_close_on && next?.label!=='Comments due')lines.push((row.comments_close_on<today?'Comment deadline ':'Comments due ')+date(row.comments_close_on))
    add(article,'small',lines.join(' · '))
    if(status[0]===1 && !(row.effective_on>today))add(article,'small','Enforcement unverified')
    const impact=add(article,'p','')
    impact.className='impact'
    add(impact,'b','For you · ')
    impact.append(item.impact)
    const bottom=add(article,'div','')
    bottom.className='row'
    link(bottom,'Federal Register',row.html_url)
    const index=bookmarks.findIndex(b=>b.html_url===row.html_url)
    add(bottom,'button',index<0?'Save':'Unsave').onclick=()=>{
      if(index<0)bookmarks.unshift(row)
      else bookmarks.splice(index,1)
      localStorage.setItem('visa-saved',JSON.stringify(bookmarks))
      render()
    }
  }
  $('#more').hidden=compact||candidates.length<=limit
  if(compact && visible.length && !started){
    add(list,'h2','Coming up')
    add(list,'p','No upcoming start dates or comment deadlines in these results.')
  }
  if(!list.children.length)add(list,'p',saved?'No saved updates here.':!records.length?'Check the official links below.':'No matches for this filter.')
}
const queries={'F-1':'"F-1" "student"','H-1B':'"H-1B"','EB-3':'"EB-3"','DV Lottery':'"diversity visa"','Immigration law':'"immigration" "nonimmigrant"'}
async function get(url){
  const res=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!res.ok)throw Error(res.status)
  return res.json()
}
async function direct(){
  const results={}
  await Promise.all(Object.entries(queries).map(async ([name,term])=>{
    const p=new URLSearchParams({'conditions[term]':term,order:'newest',per_page:30})
    for(const field of 'title abstract html_url type publication_date effective_on comments_close_on dates'.split(' '))p.append('fields[]',field)
    try{results[name]=(await get('https://www.federalregister.gov/api/v1/documents.json?'+p)).results}catch{results[name]=null}
  }))
  return {results,checked:new Date().toISOString()}
}
function show(data){
  const rows=new Map(), missing=[]
  for(const topic in queries){
    const items=data.results?.[topic]
    if(!Array.isArray(items)){missing.push(topic);continue}
    for(const item of items){
      if(!/^https:\/\/(www\.)?federalregister\.gov\//.test(item.html_url)||!item.publication_date)continue
      const existing=rows.get(item.html_url)
      if(existing)existing.topic+=' · '+topic
      else rows.set(item.html_url,{...item,topic})
    }
  }
  if(missing.length===Object.keys(queries).length)return false
  missingTopics=missing
  for(const row of rows.values()){
    const matches=Object.keys(topics).filter(t=>topics[t].test(row.title+' '+(row.abstract||'')))
    if(matches.length)row.topic=matches.length>1?matches.filter(t=>t!=='Immigration law').join(' · '):matches[0]
  }
  records=[...rows.values()].sort((a,b)=>b.publication_date.localeCompare(a.publication_date))
  const checked=new Date(data.checked)
  info=(Date.now()-checked>86400000?'Older snapshot · ':'')+'Federal Register checked '+checked.toLocaleDateString()+(missing.length?' · Unavailable: '+missing.join(', '):'')
  render()
  return true
}
async function refresh(manual=false){
  if(busy)return
  busy=true
  $('#refresh').disabled=true
  $('#date').textContent=new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})
  records=[];missingTopics=Object.keys(queries)
  info='Checking for updates…'
  render()
  let snapshot={}
  try{snapshot=await get('news.json')}catch{}
  const loaded=show(snapshot)
  if(manual||!loaded||Date.now()-Date.parse(snapshot.checked)>3600000||Object.keys(queries).some(t=>!snapshot.results?.[t])){
    if(!show(await direct())){
      info=loaded?'Refresh failed · '+info:'Live feed unavailable. Current changes unknown.'
    }
  }
  busy=false
  $('#refresh').disabled=false
  render()
}
$('#install').onclick=()=>$('#help').showModal()
$('#saved').onclick=()=>{saved=!saved;render()}
$('#scope').onclick=()=>{everything=!everything;limit=3;render()}
$('#more').onclick=()=>{limit+=3;render()}
$('select').onchange=()=>{limit=3;render()}
$('#refresh').onclick=()=>refresh(true)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
refresh()
