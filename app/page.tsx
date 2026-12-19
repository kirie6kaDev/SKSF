"use client"
import {useEffect,useState} from "react"
import wiki from "./context.json"
import {History,Checks} from "./History"
type Report={id:string,title:string,date:string,body:string,author:string,topic:string,media:string[]}
const entries=wiki.actions
const labels=["Журнал","Снимки","Отчёты","Для ИИ","Хроника","Проверки"]
function Link({path,label}:{path:string,label:string}){
 const [done,set]=useState(false)
 return <button className="outline" onClick={async()=>{try{await navigator.clipboard.writeText(location.origin+path);set(true);setTimeout(()=>set(false),2000)}catch{prompt("Ссылка",location.origin+path)}}}>{done?"Скопировано":label}</button>
}
export default function App(){
 const [tab,T]=useState(4),[id,I]=useState("craft"),[search,S]=useState(""),[view,V]=useState(""),[form,F]=useState(false),[busy,B]=useState(false),[msg,M]=useState(""),[reports,R]=useState<Report[]>([]),[err,E]=useState("")
 const a=entries.find(x=>x.id===id)||entries[0]
 const filtered=entries.filter(x=>Object.values(x).join(" ").toLowerCase().includes(search.trim().toLowerCase()))
 function nav(t:number,k=""){location.hash=[t,k].join("/");window.scrollTo(0,0)}
 async function sync(){
  try{
   let cursor="",all:Report[]=[]
   do{
    const page=await fetch("/api/reports?cursor="+encodeURIComponent(cursor))
    if(!page.ok)throw Error()
    const {items,cursor:next}=await page.json()
    const chunk=await Promise.all(items.map(async (i:{id:string})=>{const r=await fetch("/api/reports?id="+i.id);if(!r.ok)throw Error();return r.json()}))
    all=all.concat(chunk);cursor=next
   }while(cursor)
   R(all.sort((x,y)=>y.date.localeCompare(x.date)));E("")
  }catch{E("Не удалось прочитать отчёты. Повторите загрузку.")}
 }
 useEffect(()=>{
  function go(){const [t,k]=location.hash.slice(1).split("/");window.scrollTo(0,0);T(!t?4:[1,2,3,4,5].includes(+t)?+t:0);I(k||"craft")}
  function key(e:KeyboardEvent){if(e.key==="Escape"){V("");F(false)}}
  go();sync();window.addEventListener("hashchange",go);window.addEventListener("keydown",key)
  return ()=>{window.removeEventListener("hashchange",go);window.removeEventListener("keydown",key)}
 },[])
 async function send(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();const node=e.currentTarget,d=new FormData(node),secret=String(d.get("secret")).trim();d.delete("secret");B(true);M("")
  try{const r=await fetch("/api/reports",{method:"POST",headers:{Authorization:"Bearer "+secret},body:d});const out=await r.json();if(!r.ok)throw Error(out.error||"Ошибка сохранения");node.reset();F(false);await sync();nav(2,out.id)}
  catch(e){M(e instanceof Error?e.message:"Не удалось сохранить")}finally{B(false)}
 }
 return <><header><div className="bar"><button className="logo" onClick={()=>nav(4)}><img alt="" width="42" src="/favicon.svg"/>SKSF</button><nav>{[4,0,1,5,2,3].map(i=><button key={i} className={tab===i?"active":""} onClick={()=>nav(i)}>{labels[i]}</button>)}</nav><button className="cta" onClick={()=>{M("");F(true)}}>＋ Отчёт</button></div></header>
 <main>{tab===4?<History/>:tab===5?<Checks/>:tab<2?<div className="work"><aside>
 <small>SKSF  /  HEARTH</small><h2>Атлас проекта</h2>
 <input aria-label="Поиск" placeholder="Поиск по журналу" value={search} onChange={e=>S(e.target.value)}/>
 {Array.from(new Set(entries.map(x=>x.category))).map(c=>{const list=filtered.filter(x=>x.category===c);return list.length?<section key={c}><b>{c}</b>{list.map(x=><button key={x.id} onClick={()=>nav(0,x.id)} className={tab===0&&id===x.id?"chosen":""}>{x.title}</button>)}</section>:null})}
 {!filtered.length&&<p>Ничего не найдено</p>}
 </aside>
 {tab===0?<article>
 <div className="line"><small>{a.category}　/　{a.date.split("-").reverse().join(".")}</small><Link label="Копировать ссылку" path={"/#0/"+a.id} /></div>
 <h1>{a.title}</h1><p className="sub">{a.body}</p>
 <button className="shot" onClick={()=>V(a.image)}><img src={a.image} alt={a.title}/></button>
 <div className="line meta"><kbd>{a.control}</kbd><span>{a.branch} · {a.source}</span><a href={a.image} target="_blank" rel="noreferrer">Оригинал</a></div>
 {a.commit&&<p>Архивная версия. Кадры могут относиться к соседним сборкам.</p>}{a.guide.length>0&&<h2>Как это работает</h2>}{a.guide.map((g,i)=><p key={i}>{g.replace(/^\||\|$/g,"").replaceAll("|"," · ").replaceAll("`","")}</p>)}<div className="grid">{a.gallery.map(f=><button key={f} onClick={()=>V(f)}><img loading="lazy" src={f} alt={a.title}/></button>)}</div><div className="brief"><small>Задача для дизайнера</small><p>{a.brief}</p><button className="outline" onClick={()=>{M("");F(true)}}>Предложить решение</button></div>
 <h2>Связанные отчёты</h2>{reports.filter(r=>r.topic===a.id).map(r=><p key={r.id}><a href={"#2/"+r.id}>{r.title}</a></p>)}{!reports.some(r=>r.topic===a.id)&&<p>Пока нет отчётов по этому экрану.</p>}
 <details><summary>Что входит в SKSF Hearth</summary><p>{wiki.overview}</p></details>
 </article>:<article><small>Библиотека SKSF</small><h1>Скриншоты</h1><div className="grid">{Array.from(new Map(filtered.flatMap(x=>[x.image,...x.gallery].map(f=>[f,x] as const)))).map(([f,x])=><div key={f}><button onClick={()=>V(f)}><img loading="lazy" src={f} alt={x.title}/></button><a href={"#0/"+x.id}>{x.title}</a></div>)}</div></article>}</div>
 :tab===2?<article className="single"><small>SKSF / Команда</small><h1>Отчёты</h1><p>Предложения внешних авторов хранятся отдельно от подтверждённых изменений игры.</p>
 <button className="outline" onClick={()=>{S("");nav(2);sync()}}>Все отчёты</button> {err&&<p>{err}</p>}{!err&&!reports.length&&<p>Здесь появятся первые результаты анализа и макеты.</p>}
 {reports.filter(r=>id==="craft"||r.id===id).map(r=><section className="brief" key={r.id}><small>{r.author} · {r.date.slice(0,10)}</small><h2>{r.title}</h2><a href={r.topic==="all"?"#4/":"#0/"+r.topic}>{entries.find(x=>x.id===r.topic)?.title||"Проект"}</a><p style={{whiteSpace:"pre-wrap"}}>{r.body}</p><div className="grid">{r.media.map(f=><button key={f} onClick={()=>V(f)}><img alt={r.title} src={f}/></button>)}</div><Link path={"/#2/"+r.id} label="Ссылка на отчёт"/></section>)}</article>:
 <article className="single"><small>SKSF / Материалы</small><h1>Для нейросетей</h1><p>{wiki.overview}</p><Link path="/context.json" label="Скопировать ссылку на данные"/>　<a href="/context.json">JSON с описаниями</a>
 <p><a href="/checks.json">Результаты проверок JSON</a></p><h2>Пример задания</h2><div className="brief">Прочитай /context.json и открой все изображения на этом сайте. Сравни HUD, карточки и окна. Подготовь макеты для 1280 × 720 и 1920 × 1080. Обоснуй изменения для каждого экрана. Отправь результат отдельным отчётом, если у тебя есть доступ к записи.</div>
 <h2>Как вернуть результат</h2><p>{wiki.instructions}</p><p>Если сервис не умеет отправлять запросы, перенесите текст и файлы через кнопку «＋ Отчёт». Любой опубликованный отчёт доступен читателям сайта.</p><a href="/api/reports">Список отчётов JSON</a></article>}</main>
 {form&&<div className="overlay"><form onSubmit={send}><div className="line"><h2>Новый отчёт</h2><button type="button" onClick={()=>F(false)}>Закрыть</button></div><label>Экран<select name="topic" defaultValue={tab===0?a.id:"all"}><option value="all">Весь проект</option>{entries.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label><label>Автор или модель<input name="author" required maxLength={80}/></label><label>Заголовок<input name="title" required maxLength={160}/></label><label>Что проверено и что предлагается<textarea rows={5} name="body" required maxLength={64000}/></label><label>До 4 изображений · PNG, JPEG, WebP · 16 МБ<input type="file" name="files" multiple accept="image/png,image/webp,image/jpeg"/></label><label>Ключ записи<input type="password" autoComplete="off" name="secret" required/></label><p>Текст и изображения будут видны всем по ссылке.</p>{msg&&<p role="alert">{msg}</p>}<button disabled={busy} className="cta">{busy?"Отправка…":"Опубликовать"}</button></form></div>}
 {view&&<button className="overlay" aria-label="Закрыть просмотр" onClick={()=>V("")}><img src={view} alt="Просмотр в полном размере"/></button>}</>
}

