(()=>{
const $=s=>document.querySelector(s),pages=[...document.querySelectorAll('figure')],inside=parent!==window,send=m=>{if(inside)parent.postMessage({hub:true,...m},'*')}
let zoom=1,step=0,marks=[],timer,ready=!inside
const go=n=>{step=Math.max(0,Math.min(pages.length-1,n));pages[step].scrollIntoView({block:'start'});$('#num').value=step+1}
const resize=v=>{zoom=Math.max(.7,Math.min(3,v));$('main').style.width=zoom*100+'%';$('main').style.maxWidth=zoom*1250+'px'}
function report(){
 if(!ready)return
 step=pages.reduce((n,p,i)=>p.getBoundingClientRect().top<85?i:n,0)
 $('#num').value=step+1
 const pos={top:scrollY,topic:String(step+1),zoom,percent:100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)}
 if(inside)send(pos);else try{localStorage.setItem(document.title,JSON.stringify({...pos,marks}))}catch{}
}
function paint(m){let spans=pages[m.p]?.querySelectorAll('span');if(spans)for(let i=m.a;i<=Math.min(m.b,spans.length-1);i++)if(spans[i])spans[i].style.backgroundColor=m.color+'72'}
function restore(pos={}){
 resize(pos.zoom||1);marks=pos.marks||[];marks.forEach(paint)
 if(pos.topic)go(Number(pos.topic)-1);else scrollTo(0,pos.top||0)
 ready=true
}
function act(d){
 if(d.type==='restore')restore(d.pos)
 if(d.type==='zoom'){resize(zoom+d.delta);go(step)}
 if(d.type==='search'){
 let q=d.query.trim().toLowerCase();if(!q)return
 let hits=pages.filter(p=>p.innerText.toLowerCase().includes(q)||p.textContent.toLowerCase().includes(q))
 if(!hits.length){if(inside)send({missing:true});else alert('لا توجد نتيجة في النص القابل للبحث');return}
 go(pages.indexOf(hits.find(p=>pages.indexOf(p)>step)||hits[0]))
 }
 if(d.type==='highlight'){
 let sel=getSelection(),ok=false
 if(!sel.isCollapsed)pages.forEach((p,i)=>{
 let words=[...p.querySelectorAll('span')],match=words.filter(w=>sel.containsNode(w,true))
 if(!match.length)return
 let mark={p:i,a:words.indexOf(match[0]),b:words.indexOf(match.at(-1)),text:match.map(x=>x.textContent).join(' '),color:d.color||'#ffda32'}
 marks.push(mark);paint(mark);send({mark});ok=true})
 if(!ok)send({select:true});sel.removeAllRanges()
 }
 if(d.type==='clear'){marks=[];document.querySelectorAll('span').forEach(w=>w.style.backgroundColor='')}
 report()
}
addEventListener('message',e=>{if(inside&&e.source===parent&&e.data?.hub)act(e.data)})
addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(report,120)})
$('#num').onchange=e=>go(+e.target.value-1)
$('#next').onclick=()=>go(step+1);$('#prev').onclick=()=>go(step-1)
$('#plus').onclick=()=>act({type:'zoom',delta:.15});$('#minus').onclick=()=>act({type:'zoom',delta:-.15})
$('#find').onclick=()=>act({type:'search',query:prompt('بحث في النصوص المتاحة')||''})
onkeydown=e=>{if(e.target.tagName==='INPUT')return;if(['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();go(step+(['ArrowRight','PageDown'].includes(e.key)?1:-1))}}
if(inside){send({ready:true});setTimeout(()=>ready=true,1300)}else try{restore(JSON.parse(localStorage.getItem(document.title)||'{}'))}catch{}
})()
