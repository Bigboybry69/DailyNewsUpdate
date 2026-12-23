// Match only explicit references. A search hit alone may just be a footnote.
const topics = {
  'F-1': /\bf[- ]?1\b(?!.{0,3}(?:aircraft|racing))|curricular practical training|optional practical training|stem opt|cap[- ]gap|duration of status.{0,120}student/i,
  'H-1B': /\bh[- ]?1b\b|specialty occupation/i,
  'EB-3': /\beb[- ]?3\b|employment.based third preference|permanent labor certification|immigrant petition for alien workers|\bPERM\b.{0,50}(?:labor|certification)|\bI-140\b/i,
  'DV Lottery': /diversity (?:immigrant )?visa|\bdv[- ]?20\d\d\b/i
}
// Match the subject of the document, not the search that returned it.
const firstPublication='2025-01-01'
function matchingPaths(row){
  if(!row.publication_date || row.publication_date<firstPublication)return []
  const title=row.title||''
  const text=title+' '+(row.abstract||'')
  if(!title.trim() || row.relevant===false || /no (?:clear )?match|does not match your profile/i.test(row.impact||''))return []
  if(/(?:H-4|H-2[AB]|F-2|J-1|EB-[1245])\b/i.test(title) && !Object.values(topics).some(pattern=>pattern.test(title)))return []
  if(row.historical || /collection|information request|comment request|routine review|OMB approval|petition for exemption|privacy act|paperwork reduction|meeting of|sanctions|severe economic hardship|special student relief|suspension of employment authorization requirements|emergency employment authorization|temporary protected status|kindergarten|elementary school|secondary school/i.test(title))return []
  if(/(?:citizens?|nationals?|residents?) of |students? from /i.test(text) && !/taiwan/i.test(text))return []
  const matches=Object.keys(topics).filter(t=>topics[t].test(text))
  return matches.filter(t=>{
    const direct=topics[t].test(title)
    if(t==='F-1')return (direct || /student|training|duration of status|cap.gap/i.test(title)) &&
      /curricular practical training|optional practical training|stem opt|cap.gap|student status|student visa|employment|I-20|SEVIS|duration of status|period of admission|work authorization|travel|reentry|program extension|change of status|student.{0,30}(?:CPT|OPT)\b/i.test(text)
    if(t==='H-1B')return (direct || /prevailing wage|specialty occupation|cap.gap|petition fees/i.test(title)) &&
      /selection|registr|petition|specialty occupation|wage|cap\b|lottery|fee|eligibility|change of status|moderniz|filing/i.test(text)
    if(t==='EB-3')return direct || /prevailing wage|labor certification|priority date|visa bulletin|adjustment of status/i.test(title)
    return direct || /lottery|entrant/i.test(title)
  })
}
const actions = [
  [/curricular practical training|\bCPT\b/i,'CPT authorization','Check your I-20 for the approved employer, dates and hours.'],
  [/cap[- ]gap/i,'Coverage between OPT and H-1B','Ask your school about work authorization before CPT ends.'],
  [/duration of status|fixed (?:time )?period of admission/i,'Length of student stays','Check your I-94 with your school before planning a program extension or travel.'],
  [/stem opt|science, technology, engineering, and mathematics/i,'STEM OPT eligibility','Ask your school if your graduate degree qualifies for another STEM extension.'],
  [/optional practical training|employment authorization document/i,'Work permit timing','Ask your school how full-time CPT affects OPT at this degree level.'],
  [/weighted selection|wage.based selection/i,'How H-1B entries are chosen','Ask your employer how the offered wage affects selection.'],
  [/prevailing wage|wage levels/i,'Pay requirements for sponsorship','Ask your sponsor to check the wage for your role and work location before filing.'],
  [/passport/i,'Passport requirements','Before entering the lottery, check which passport details this year’s instructions require.'],
  [/labor certification/i,'Employer sponsorship paperwork','Ask your employer which PERM step this affects.']
]
const advice = {
  "Immigration law":"Check which visa categories the agency names before changing plans.",
  'F-1':'Ask your school if this affects your I-20, travel plans or permission to work.',
  'H-1B':'Check the next registration window and advanced degree eligibility with your employer.',
  'EB-3':'Ask your sponsor whether this affects your filing timeline.',
  'DV Lottery':'If born in Taiwan, check eligibility and entry dates for this lottery year before applying.'
}
function plainSummary(row,text){
  const proposed=kind(row)===2
  if(kind(row)===3 || /withdraw|delay|correction|rescind|reopen|vacat|suspend|postpon/i.test(text))return
  const verb=proposed?'would change':'changed'
  if(/weighted selection/i.test(row.title) && /H-1B/i.test(text) && /higher (?:paid|wage|skilled)/i.test(text)){
    return proposed?'Higher-paid jobs could get better odds in the H-1B lottery.':'The rule gives higher-paid jobs better odds in the H-1B lottery.'
  }
  if(/duration of status/i.test(text) && /fixed (?:time )?period/i.test(text) && /replac|elimin/i.test(text)){
    return proposed?'F-1 students could get a fixed end date for their stay instead of staying for the duration of their studies.':'The rule changes how long students can stay by setting a fixed end date.'
  }
  if(/diversity (immigrant )?visa/i.test(text) && /passport/i.test(row.title)){
    return 'The rule '+verb+' what passport information you need to enter the DV lottery.'
  }
  if(/modernizing h-1b/i.test(row.title) && /cap.gap/i.test(text)){
    return 'The rule '+verb+' H-1B eligibility and how long some F-1 students can keep working while switching status.'
  }
}
function brief(row){
  const text = (row.title+' '+(row.abstract||'')).replace(/\s+/g,' ')
  const topic = row.topic.split(' · ')[0]
  const rule = actions.find(([pattern,label])=>pattern.test(text) &&
    (!label.startsWith('Passport') || topic==='DV Lottery') &&
    (!label.startsWith('Employer') || topic==='EB-3'))
  const title = row.title.replace(/^.*?;\s*(?=H-1B|F-1|Diversity Visa)/i,'')
  const sentences = (row.abstract||'').replace(/\s+/g,' ').split(/(?<=[.!?])\s+(?=[A-Z])/)
  const key = sentences.find(s=>s.length<=190 && topics[topic]?.test(s) &&
    /\b(?:will|would|must|may|can|allows?|increases?|reduces?|requires?|extends?|changes?|establishes?|removes?|proposes?|amends?|revises?|opens?)\b/i.test(s))
  let summary = row.historical ? row.abstract : plainSummary(row,text) || key || title
  // Keep a single sentence. Use the topic instead of cutting a condition in half.
  summary=summary.split(/(?<=[!?])\s+|(?<!U\.S\.)(?<=\.)\s+(?=[A-Z])/)[0]
  if(summary.length>125)summary=rule?.[1] || (title.length<=125&&!/[.!?] /.test(title)?title:topic+' policy update')
  let impact = rule?.[2] || advice[topic]
  if(kind(row)===2)impact='This proposal alone does not change your options.'
  if(row.historical)impact='Check current guidance before acting.'
  return {summary,impact,relevant:matchingPaths(row).length>0}
}

if(typeof module!=="undefined")module.exports={matchingPaths}
