import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {z} from 'zod'
import {createPool,transaction} from './db.ts'
import {seed} from './seed.ts'
import {seedDocument} from './model.ts'
import {scoreCourseDocument} from './atlasCourseModel.ts'

const original=z.object({
  id:z.number().int().positive(),
  riskLevel:z.enum(['高','中','低']),
  sourceType:z.string(),
  sourceUrl:z.url({protocol:/^https$/}),
  publishDate:z.iso.date().nullish(),
  region:z.string(),
  country:z.string(),
  category:z.string(),
  keywords:z.array(z.string()),
  businessStage:z.string(),
  summary:z.string(),
  analysis:z.string(),
  analysisResult:z.object({riskReason:z.string().trim().min(1).max(4000)}),
})
const snapshotSchema=z.object({
  total:z.number().int().positive(),
  items:z.array(seedDocument.extend({id:z.string(),status:z.literal('published'),topicConfirmed:z.boolean().optional()})),
})
const sourceRevision='06e241c051702d3d02b219ed16a640fe23a7c443'
const canonicalHainan={
  old:'https://www.gov.cn/zhengce/202203/content_3635449.htm',
  current:'https://app.www.gov.cn/govdata/gov/202006/01/459230/article.html',
  date:'2020-06-01',
}

async function main(){
  const [snapshotPath,legacyPath]=process.argv.slice(2)
  if(!snapshotPath||!legacyPath)throw new Error('Expected a public document snapshot and the fixed legacy JSON')
  const database=new URL(process.env.DATABASE_URL??'')
  if(database.hostname!=='127.0.0.1'||database.pathname!=='/atlas_shared')throw new Error('Restore expects the isolated atlas_shared database')
  const snapshotBytes=await readFile(snapshotPath)
  const snapshot=snapshotSchema.parse(JSON.parse(snapshotBytes.toString('utf8').replace(/^\uFEFF/,'')))
  if(snapshot.total!==snapshot.items.length)throw new Error('Public snapshot is incomplete')
  const legacy=z.array(original).parse(JSON.parse(await readFile(legacyPath,'utf8')))
  const originals=new Map(legacy.map(item=>[item.id,item]))
  if(originals.size!==legacy.length)throw new Error('Duplicate legacy IDs')

  const pool=createPool()
  try{
    await seed(pool,snapshot.items.map(item=>Object.fromEntries(Object.entries(item).filter(([key])=>key!=='topicConfirmed'))))
    const rows=await pool.query<{id:string; legacy_id:number|null; source_url:string; publish_date:string|null; region:string}>(
      "SELECT id, legacy_id, source_url, to_char(publish_date,'YYYY-MM-DD') AS publish_date, region FROM documents WHERE status='published'")
    const rowById=new Map(rows.rows.map(row=>[row.id,row]))
    if(rows.rows.length!==snapshot.total||snapshot.items.some(item=>{
      const row=rowById.get(item.id)
      return !row||row.source_url!==item.sourceUrl||row.region!==item.region||row.publish_date!==(item.publishDate??null)
    }))throw new Error('Existing published records differ from the explicit snapshot')

    const matches:{documentId:string; legacyId:number; method:string; catalogueRegion:string; originalRegion:string}[]=[]
    const unmatched:string[]=[]
    await transaction(pool,async client=>{
      for(const row of rows.rows){
        const old=row.legacy_id===null?undefined:originals.get(row.legacy_id)
        const exact=old&&new URL(old.sourceUrl).href===row.source_url
        const canonical=old?.id===1&&old.sourceUrl===canonicalHainan.old&&row.source_url===canonicalHainan.current&&
          old.publishDate===canonicalHainan.date&&row.publish_date===canonicalHainan.date
        if(!old||(!exact&&!canonical)){unmatched.push(row.id);continue}
        const score=scoreCourseDocument(old)
        await client.query(`INSERT INTO atlas_course_risk (
          document_id,legacy_id,source_revision,matched_source_url,matched_publish_date,original_region,original_country,
          original_source_url,original_publish_date,level,rationale,legal,financial,operational,reputation,score
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        ON CONFLICT (document_id) DO UPDATE SET matched_source_url=EXCLUDED.matched_source_url,
          matched_publish_date=EXCLUDED.matched_publish_date,source_revision=EXCLUDED.source_revision,
          original_region=EXCLUDED.original_region,original_country=EXCLUDED.original_country,
          original_source_url=EXCLUDED.original_source_url,original_publish_date=EXCLUDED.original_publish_date,
          level=EXCLUDED.level,rationale=EXCLUDED.rationale,legal=EXCLUDED.legal,financial=EXCLUDED.financial,
          operational=EXCLUDED.operational,reputation=EXCLUDED.reputation,score=EXCLUDED.score`,[
          row.id,old.id,sourceRevision,row.source_url,row.publish_date,old.region,old.country,
          old.sourceUrl,old.publishDate??null,old.riskLevel,old.analysisResult.riskReason,
          score.legal,score.financial,score.operational,score.reputation,score.score,
        ])
        matches.push({documentId:row.id,legacyId:old.id,method:exact?'legacyId+source':'legacyId+verified-canonical-source',
          catalogueRegion:row.region,originalRegion:old.region})
      }
    })
    console.log(JSON.stringify({snapshotSha256:createHash('sha256').update(snapshotBytes).digest('hex'),
      published:snapshot.total,matches,unmatched,legacyOutsideSnapshot:legacy.map(row=>row.id).filter(id=>!matches.some(m=>m.legacyId===id))},null,2))
  }finally{await pool.end()}
}

await main().catch(error=>{console.error(error instanceof z.ZodError?error.issues.map(issue=>issue.path):error.message);process.exitCode=1})
