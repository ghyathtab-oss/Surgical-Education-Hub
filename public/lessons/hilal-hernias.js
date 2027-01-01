
(function(){
  var sections=[
    ['cover','الغلاف'],['questions','الأسئلة'],['roadmap','المخطط'],['case1','الحالة'],
    ['anatomy','التشريح'],['classification','التصنيف'],['mesh','الشبكة'],
    ['open-tech','المفتوح'],['lap-tech','التنظير'],['special','أنواع خاصة'],
    ['complications','المضاعفات'],['case1-answer','حل الحالة'],['discussion','حالات نقاش'],
    ['rules','الخلاصة'],['refs','المراجع']
  ];
  var nav=document.getElementById('jump');
  sections.forEach(function(s){
    var a=document.createElement('a'); a.href='#'+s[0]; a.textContent=s[1]; nav.appendChild(a);
  });
  document.getElementById('themeBtn').addEventListener('click', function(){
    var r=document.documentElement;
    var dark=window.matchMedia('(prefers-color-scheme: dark)').matches;
    var cur=r.getAttribute('data-theme')||(dark?'dark':'light');
    r.setAttribute('data-theme', cur==='dark'?'light':'dark');
  });
})();

;(()=>{
if(parent===window)return
const send=d=>parent.postMessage({hub:true,...d},'*')
let zoom=1,ready=false,timer
const report=()=>{if(ready)send({top:scrollY,zoom,percent:Math.min(100,100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))})}
const resize=v=>{zoom=Math.max(.7,Math.min(v,2));document.body.style.zoom=zoom}
const paint=r=>{if(!window.Highlight)return;let h=CSS.highlights.get('seh')||new Highlight();h.add(r);CSS.highlights.set('seh',h)}
const nodes=()=>{let w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),l=[],n;while(n=w.nextNode())if(!n.parentElement.closest('script,style'))l.push(n);return l}
addEventListener('scroll',()=>{clearTimeout(timer);timer=setTimeout(report,120)})
addEventListener('message',e=>{
 if(e.source!==parent||!e.data?.hub)return
 const d=e.data
 if(d.type==='restore'){
 let p=d.pos||{};resize(p.zoom||1);let l=nodes()
 for(let m of p.marks||[])try{let r=new Range();r.setStart(l[m.a],m.b);r.setEnd(l[m.c],m.d);if(r.toString()===m.text){document.body.style.setProperty('--mark',m.color);paint(r)}}catch{}
 scrollTo(0,p.top||0);ready=true
 }
 if(d.type==='search'){
 let q=d.query.trim().toLowerCase(),n=nodes().find(x=>x.data.toLowerCase().includes(q))
 if(!n)return send({missing:true})
 for(let el=n.parentElement;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true
 let i=n.data.toLowerCase().indexOf(q),r=new Range();r.setStart(n,i);r.setEnd(n,i+q.length);getSelection().removeAllRanges();getSelection().addRange(r);n.parentElement.scrollIntoView({block:'center'})
 }
 if(d.type==='zoom')resize(zoom+d.delta)
 if(d.type==='clear')CSS.highlights?.delete('seh')
 if(d.type==='highlight'){
 let s=getSelection();if(s.isCollapsed)return send({select:true})
 let r=s.getRangeAt(0).cloneRange(),l=nodes();document.body.style.setProperty('--mark',d.color);paint(r);send({mark:{text:r.toString(),a:l.indexOf(r.startContainer),b:r.startOffset,c:l.indexOf(r.endContainer),d:r.endOffset,color:d.color}});s.removeAllRanges()
 }
 report()
})
send({ready:true})
})()
