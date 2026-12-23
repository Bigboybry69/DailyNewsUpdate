const {matchingPaths}=require('./site/brief.js')
const feeds=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
for(const [key,rows] of Object.entries(feeds)){
  if(Array.isArray(rows))feeds[key]=rows.filter(row=>matchingPaths(row).length>0)
}
process.stdout.write(JSON.stringify(feeds))
