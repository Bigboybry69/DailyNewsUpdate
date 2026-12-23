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
const archive = [
  ['F-1','2016-03-11','2016-05-10','STEM OPT extension','DHS established a 24-month STEM OPT extension for qualifying students and introduced a formal training plan.','81-FR-13040'],
  ['H-1B','2024-12-18','2025-01-17','H-1B modernization and F-1 cap-gap changes','DHS revised specialty occupation requirements and extended cap-gap protections for certain F-1 students with qualifying petitions.','89-FR-103054'],
  ['EB-3','2007-05-17','2007-07-16','Labor certification validity','Labor Department rules introduced a 180-day filing window for newly approved permanent labor certifications used in immigrant petitions.','72-FR-27904'],
  ['DV Lottery','2019-06-05','2019-06-05','Historical DV passport requirement','The State Department introduced a passport requirement for many entrants. A court later vacated this rule. Check this year’s instructions for current requirements.','84-FR-25989']
].map(([topic,publication_date,effective_on,title,abstract,id])=>({topic,publication_date,effective_on,title,abstract,html_url:'https://www.federalregister.gov/citation/'+id,type:'Rule',historical:true}))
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
function render(){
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
  add(guide,'p',body)
  for(const [label,url] of Object.entries(links)) link(guide,label,url)
  $('#heading').textContent=saved?'Saved updates':everything?'All records':'For you'
  $('#status').textContent=saved?'Saved copies can become outdated. Check the original source.':info
  const list=$('#list')
  list.replaceChildren()
  $('#scope').hidden=saved
  $('#scope').textContent=everything?'Back to For you':'Show all records'
  const seen=new Set()
  const type=$('select').selectedIndex
  for(const row of saved?bookmarks:records){
    if(category!=='All' && !row.topic.split(' · ').includes(category))continue
    if(type && type!==kind(row) || seen.has(row.html_url))continue
    const item=brief(row)
    if(!saved && !everything && !item.relevant)continue
    seen.add(row.html_url)
    if(seen.size>limit)continue
    const article=add(list,'article','')
    const top=add(article,'div','')
    top.className='top'
    const k=kind(row)
    const badge=add(top,'span',['','Final rule','Proposed rule','Notice / other'][k])
    badge.className=['','tag','tag proposal','tag notice'][k]
    add(top,'small',row.topic+(row.historical?' · Archive':''))
    add(article,'h3',item.summary)
    const impact=add(article,'p','')
    impact.className='impact'
    add(impact,'b','For you · ')
    impact.append(item.impact)
    const lines=['Published '+date(row.publication_date)]
    if(k===1)lines.push(row.effective_on?'Stated effective date '+date(row.effective_on):'Effective date — check source')
    if(row.comments_close_on)lines.push('Comments due '+date(row.comments_close_on))
    add(article,'p',lines.join(' · ')).className='dates'
    const bottom=add(article,'div','')
    bottom.className='bottom'
    const details=add(bottom,'details','')
    add(details,'summary','Details & source')
    add(details,'h4',row.title)
    if(row.abstract)add(details,'p',row.abstract)
    if(row.dates)add(details,'p',row.dates)
    link(details,'Federal Register',row.html_url)
    const index=bookmarks.findIndex(b=>b.html_url===row.html_url)
    add(bottom,'button',index<0?'Save':'Unsave').onclick=()=>{
      if(index<0)bookmarks.unshift(row)
      else bookmarks.splice(index,1)
      localStorage.setItem('visa-saved',JSON.stringify(bookmarks))
      render()
    }
  }
  $('#more').hidden=seen.size<=limit
  if(!seen.size)add(list,'p',saved?'No saved documents match this view.':'No matches in this view. Try all records or check the agency links below.')
}
const queries={'F-1':'"F-1" "student"','H-1B':'"H-1B"','EB-3':'"EB-3"','DV Lottery':'"diversity visa"'}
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
  if(!rows.size)return false
  records=[...rows.values()].sort((a,b)=>b.publication_date.localeCompare(a.publication_date))
  const checked=new Date(data.checked)
  info=(Date.now()-checked>86400000?'Older snapshot · ':'')+'Federal Register checked '+checked.toLocaleString()+(missing.length?' · Unavailable: '+missing.join(', '):'')
  render()
  return true
}
async function refresh(manual=false){
  if(busy)return
  busy=true
  $('#refresh').disabled=true
  $('#date').textContent=new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})
  records=[...archive].sort((a,b)=>b.publication_date.localeCompare(a.publication_date))
  info='Checking for updates · Historical examples below'
  render()
  let snapshot={}
  try{snapshot=await get('news.json')}catch{}
  const loaded=show(snapshot)
  if(manual||!loaded||Date.now()-Date.parse(snapshot.checked)>3600000||Object.keys(queries).some(t=>!snapshot.results?.[t])){
    if(!show(await direct())){
      info=loaded?'Refresh failed · '+info:'Live feed unavailable. Historical examples only. Use the agency links above for current rules.'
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
