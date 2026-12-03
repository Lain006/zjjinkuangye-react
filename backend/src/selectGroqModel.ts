import { groqModels } from './groqModels.ts'

// Listing models sends no research material and performs no generation.
try {
  const response=await fetch('https://api.groq.com/openai/v1/models',{
    headers:{Authorization:'Bearer '+process.env.GROQ_API_KEY},redirect:'error',signal:AbortSignal.timeout(12000)
  })
  if(!response.ok)throw Error()
  const body=await response.json()
  const available=new Set(body.data.filter((m:{active?:boolean})=>m.active!==false).map((m:{id:string})=>m.id))
  const model=groqModels.find(id=>(!process.env.GROQ_MODEL || process.env.GROQ_MODEL===id) && available.has(id))
  if(!model)throw Error()
  console.log(model)
}catch{process.exitCode=1}
export {}
