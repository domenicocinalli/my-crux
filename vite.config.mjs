import {defineConfig} from 'vite'

// Only fetch the public route list for one validated crag. Never forward cookies.
function attach(server){
 const cache=new Map()
 server.middlewares.use('/api/climbook',async(req,res)=>{
  res.setHeader('Content-Type','application/json; charset=utf-8')
  const path=req.url
  if(req.method!=='GET'||!/^\/falesie\/\d{1,10}\/[a-z0-9_-]{1,180}\/vie$/i.test(path)){
   res.writeHead(400).end('{}')
   return
  }
  try{
   const hit=cache.get(path)
   if(hit&&Date.now()<hit.expires)return res.end(hit.body)
   const response=await fetch('https://climbook.com'+path,{
    redirect:'error',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'MyCrux/1.0 (single crag import)'}
   })
   if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))throw Error()
   let size=0
   const chunks=[]
   for await(const chunk of response.body){
    size+=chunk.length
    if(size>5000000)throw Error()
    chunks.push(chunk)
   }
   const body=JSON.stringify({html:Buffer.concat(chunks).toString('utf8')})
   if(cache.size>=8)cache.delete(cache.keys().next().value)
   cache.set(path,{body,expires:Date.now()+300000})
   res.end(body)
  }catch{res.writeHead(502).end('{}')}
 })
}
export default defineConfig({plugins:[{name:'climbook',configureServer:attach,configurePreviewServer:attach}]})
