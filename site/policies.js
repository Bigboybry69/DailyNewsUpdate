// The labels are watch topics. Only a matching agency document supplies a status.
const watches = [
  ['H-1B','Weighted H-1B lottery',/weighted selection|wage.based selection/i],
  ['H-1B','$100,000 H-1B payment',/\$100,?000\b/],
  ['H-1B','$103,265 H-1B fee',/\$103,?265\b/],
  ['H-1B · EB-3','Prevailing wages',/prevailing wage|wage (?:levels|methodology)/i],
  ['F-1','F-1 duration of status',/duration of status|fixed (?:time )?period of admission/i],
  ['F-1','CPT requirements',/curricular practical training|\bCPT\b/i],
  ['F-1','OPT fees',/(?:\bOPT\b|optional practical training).{0,70}(?:fee|\$)|fees?.{0,70}(?:\bOPT\b|optional practical training)/i],
  ['DV Lottery','DV lottery reopening',/resum(?:e|ption)|reopen|entry period|suspension of diversity visa issuance/i],
  ['EB-3','EB-3 Visa Bulletin',null]
]
let bulletin=null
function renderPolicies(today){
  const panel=$('#policies')
  panel.hidden=saved
  const body=panel.querySelector('tbody')
  body.replaceChildren()
  for(const [paths,label,pattern] of watches){
    const visas=paths.split(' · ')
    if(category!=='All'&&!visas.includes(category))continue
    const row=pattern && records.find(r=>matchingPaths(r).some(t=>visas.includes(t)) &&
      pattern.test(r.title+' '+(r.abstract||'')))
    const tr=add(body,'tr','')
    const name=add(tr,'th','')
    name.scope='row'
    const cell=add(tr,'td','')
    const search='https://www.federalregister.gov/documents/search?conditions%5Bterm%5D='+encodeURIComponent(label)
    let url=search, text='Unverified', tone='', stamp=''
    if(!pattern){
      url=guides['EB-3'][2]['Visa Bulletin']
      if(bulletin && Number(bulletin.month?.slice(-4))>=2025 && /^https:\/\/travel\.state\.gov\/content\/travel\/en\/legal\/visa-law0\/visa-bulletin\//.test(bulletin.url)){
        url=bulletin.url
        text='Published'
        tone='past'
        stamp=bulletin.month
      }
    }else if(row){
      url=row.html_url
      const [code,status,color]=policy(row,today)
      tone=color
      text=code===1?'Final published':status
      stamp=code===1&&row.effective_on?'Listed start '+date(row.effective_on):date(row.publication_date)
      if(/withdrawal of|delay of effective date|correction to|rescission of/i.test(row.title)){
        text='Review change'
        tone='block'
      }
    }else if(paths==='DV Lottery')url=guides['DV Lottery'][2]['Entry & status']
    link(name,label,url)
    add(cell,'span',text).className='tag '+tone
    if(stamp)add(cell,'small',stamp)
  }
}
