import cases from "./checks.json"
import wiki from "./context.json"
import {useState} from "react"
const all=wiki.actions
const days=Array.from(new Set(all.map(x=>x.date))).sort()
export function History(){
 const [day,set]=useState(""),[query,Q]=useState("")
 return <article className="single"><small>SKSF　/　16–19 декабря 2026</small><h1>Хроника проекта</h1>
 <p className="sub">От первого топора до поселения на архипелаге. 39 ревизий, {all.length} статей и <a href="#5/">73 проверки производства</a>.</p>
 <div className="chapters">{days.map((d,i)=><button className={day===d?"pick":""} key={d} onClick={()=>set(day===d?"":d)}><img alt="" src={all.find(x=>x.date===d&&x.commit)!.image}/><small>{d.slice(-2)} декабря</small>{["Первые ремёсла","Горы и сражения","Город и бригада","Хозяйство Hearth"][i]}</button>)}</div>
 <input value={query} aria-label="Поиск по хронике" placeholder="Найти механику, клавишу или ревизию" onChange={e=>Q(e.target.value)}/>
 <details><summary>О версиях и снимках</summary><p>{wiki.overview}</p></details>
 {days.filter(d=>!day||day===d).map(d=>{const list=all.filter(x=>x.date===d&&Object.values(x).join(" ").toLowerCase().includes(query.trim().toLowerCase()))
 return !list.length?null:<section key={d}><h2>{d.slice(-2)} декабря</h2>{list.map(x=><a className="story" key={x.id} href={"#0/"+x.id}><img loading="lazy" src={x.image} alt=""/><div><small>{x.branch} · {x.category}</small><strong>{x.title}</strong><span>{x.body}</span></div></a>)}</section>})}
 {!all.some(x=>(!day||day===x.date)&&Object.values(x).join(" ").toLowerCase().includes(query.trim().toLowerCase()))&&<p>Совпадений нет.</p>}</article>
}
export function Checks(){
 const [status,S]=useState("Все"),[q,Q]=useState("")
 const list=cases.filter(x=>(status==="Все"||status===x.status)&&Object.values(x).join(" ").toLowerCase().includes(q.trim().toLowerCase()))
 return <article className="single"><small>Hearth / Производство</small><h1>Проверки хозяйства</h1><p>Архив результатов. Расчётные сценарии не подтверждают поведение в игре. Раскрой строку, чтобы сравнить ожидание и результат.</p>
 <div className="filters">{["Все",...Array.from(new Set(cases.map(x=>x.status)))].map(s=><button key={s} onClick={()=>S(s)} className={status===s?"cta":"outline"}>{s} · {cases.filter(x=>s==="Все"||s===x.status).length}</button>)}</div>
 <input aria-label="Поиск сценария" placeholder="Поиск по проверкам" value={q} onChange={e=>Q(e.target.value)}/>
 <p>Найдено {list.length} из {cases.length}</p>
 {list.map(x=><details key={x.id}><summary><small>{x.id} · {x.group} · {x.status}</small><p>{x.task}</p></summary><b>Ожидание</b><p>{x.expected}</p><b>Результат</b><p>{x.observed}</p></details>)}</article>
}
