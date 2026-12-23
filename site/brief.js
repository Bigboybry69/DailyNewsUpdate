// Match only explicit references. A search hit alone may just be a footnote.
const topics = {
  "Immigration law": /nonimmigrant (visa|student|worker)|employment.based immigration|student visa/i,
  'F-1': /student.{0,35}F-1\b|\bf[- ]?1\b.{0,40}(?:student|visa|nonimmigrant|status)|optional practical training|stem opt|curricular practical training|cap[- ]gap|duration of status.{0,120}student/i,
  'H-1B': /\bh[- ]?1b\b|specialty occupation/i,
  'EB-3': /\beb[- ]?3\b|employment.based third preference|permanent labor certification|immigrant petition for alien workers/i,
  'DV Lottery': /diversity (?:immigrant )?visa|\bdv[- ]?20\d\d\b/i
}
const actions = [
  [/cap[- ]gap/i,'Coverage between OPT and H-1B','If your employer filed for a change of status, ask your school whether you can keep working after OPT.'],
  [/duration of status|fixed (?:time )?period of admission/i,'Length of student stays','Check your I-94 with your school before planning a program extension or travel.'],
  [/stem opt|science, technology, engineering, and mathematics/i,'STEM OPT eligibility','If you want extra work time, ask your school to check the degree code on your I-20.'],
  [/optional practical training|employment authorization document/i,'Work permit timing','If you’re planning a job start, confirm your authorized dates with your school first.'],
  [/weighted selection|wage.based selection/i,'How H-1B entries are chosen','If you need sponsorship, ask your employer how the offered wage affects selection.'],
  [/prevailing wage|wage levels/i,'Pay requirements for sponsorship','Ask your sponsor to check the wage for your role and work location before filing.'],
  [/passport/i,'Passport requirements','Before entering the lottery, check which passport details this year’s instructions require.'],
  [/labor certification/i,'Employer sponsorship paperwork','If you have an EB-3 sponsor, ask when your labor certification expires and when they plan to file.']
]
const advice = {
  "Immigration law":"Check which visa categories the agency names before changing plans.",
  'F-1':'Ask your school if this affects your I-20, travel plans or permission to work.',
  'H-1B':'If you need sponsorship after graduation, ask your employer which filing cycle this covers.',
  'EB-3':'If you have a sponsor, check your priority date against the monthly Visa Bulletin.',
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
  const matches = Object.keys(topics).filter(t=>topics[t].test(text))
  const topic = matches.find(t=>t!=="Immigration law" && topics[t].test(row.title)) || matches.find(t=>t!=="Immigration law") || matches[0] || row.topic.split(' · ')[0]
  const procedural = /agency information collection|paperwork reduction act|extension of a currently approved collection|emergency employment authorization for|severe economic hardship|suspension of employment authorization requirements|sanctions|meeting of|privacy act of 1974/i.test(row.title)
  const foreignRelief = /(?:citizens|nationals|residents|citizen|national) of |(?:F-1|nonimmigrant) students? from /i.test(text) && !/taiwan/i.test(text)
  const relevant = row.historical || (matches.length && !procedural && !foreignRelief)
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
  let impact = relevant ? rule?.[2] || advice[topic] : 'No clear match to your student profile.'
  if(kind(row)===2 && relevant)impact='This proposal alone does not change your options.'
  if(row.historical)impact='Check current guidance before acting.'
  return {summary,impact,relevant}
}
