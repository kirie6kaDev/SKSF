const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}})
export async function reports(req:Request,env:Cloudflare.Env & {REPORT_KEY?:string}){
 const db=env.BUCKET;
 if(!db)return json({error:"Хранилище недоступно"},503)
 const u=new URL(req.url)
 if(req.method==="GET"){
  let id=u.searchParams.get("id")
  if(id){
   if(!/^[a-f0-9-]{36}$/.test(id))return json({error:"Неверный номер"},400)
   const file=u.searchParams.get("file")
   if(file!==null&&!/^[0-3]$/.test(file))return json({},404)
   const r=await db.get(file===null?"reports/"+id:"files/"+id+"/"+file)
   if(!r)return json({},404)
   return new Response(r.body,{headers:{"content-type":r.httpMetadata?.contentType||"application/json","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; sandbox","cache-control":"private,no-store"}})
  }
  const cursor=u.searchParams.get("cursor")||undefined
  const page=await db.list({prefix:"reports/",limit:50,cursor,include:["customMetadata"]} as R2ListOptions)
  return json({items:page.objects.map(o=>({id:o.key.slice(8),...o.customMetadata})),cursor:page.truncated?page.cursor:null})
 }
 if(req.method!=="POST")return json({},405)
 if(!env.REPORT_KEY||req.headers.get("Authorization")!=="Bearer "+env.REPORT_KEY)return json({error:"Нужен ключ записи"},401)
 if(Number(req.headers.get("Content-Length"))>17*1024*1024)return json({error:"Общий лимит 16 МБ"},413)
 try{
 const isJson=req.headers.get("content-type")?.includes("application/json")
 const form=isJson?null:await req.formData()
 const data=form?Object.fromEntries(form.entries()):await req.json() as Record<string,unknown>
 const id=crypto.randomUUID(),date=new Date().toISOString()
 const fields=["author","title","body","topic"].map(k=>typeof data[k]==="string"?String(data[k]).trim():"")
 const [author,title,body,topic]=fields
 if(!author||!title||!body||author.length>80||title.length>160||body.length>64000||topic.length>90)return json({error:"Проверьте автора, заголовок и текст отчёта"},400)
 const files=form?.getAll("files").filter((f):f is File=>typeof f!=="string" && f.size>0)||[]
 if(files.length>4||files.reduce((n,f)=>n+f.size,0)>16*1024*1024)return json({error:"До четырёх изображений общим размером 16 МБ"},413)
 for(const f of files){
 const bytes=new Uint8Array(await f.slice(0,12).arrayBuffer())
 const head=String.fromCharCode(...bytes)
 if(!(f.type==="image/png"&&head.startsWith("\x89PNG\r\n\x1a\n")||f.type==="image/jpeg"&&head.startsWith("\xff\xd8\xff")||f.type==="image/webp"&&head.startsWith("RIFF")&&head.slice(8)==="WEBP"))return json({error:"Принимаются PNG, JPEG и WebP"},400)
 }
 const media=await Promise.all(files.map(async(f,i)=>{await db.put("files/"+id+"/"+i,await f.arrayBuffer(),{httpMetadata:{contentType:f.type}});return "/api/reports?id="+id+"&file="+i}))
 const record={id,author,title,body,topic,date,media}
 await db.put("reports/"+id,JSON.stringify(record),{customMetadata:{date,author:encodeURIComponent(author).slice(0,720)},httpMetadata:{contentType:"application/json; charset=utf-8"}})
 return json(record,201)
 }catch{return json({error:"Не удалось сохранить отчёт. Проверьте формат и повторите попытку."},400)}
}
