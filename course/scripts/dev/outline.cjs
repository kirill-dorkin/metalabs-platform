const vm=require('vm'),fs=require('fs'),path=require('path');
const ROOT='/Users/morfi/metalabs-platform/course';
const strip=(s)=>String(s??'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const SKIP=new Set(['cover','end','glossary','summary','practice','quiz','guess','bugs']);
for (const id of process.argv.slice(2)) {
  const ctx={window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(ROOT,id,'lesson.js'),'utf8'),ctx);
  const L=ctx.window.LESSON;
  const count={};L.slides.forEach(s=>{if(s.tag)count[s.tag]=(count[s.tag]||0)+1});
  console.log(`\n######## ${id} — ${L.title}`);
  L.slides.forEach((s,i)=>{
    if (SKIP.has(s.type)) return;
    const uniq = s.tag && count[s.tag]===1 ? s.tag : '#'+(i+1);
    console.log(`[${uniq}] ${s.type}: ${strip(s.title)}${s.lead?' — '+strip(s.lead):''}`.slice(0,170));
    if (s.code) console.log('   '+s.code.split('\n').filter(l=>l.trim()).slice(0,6).join('\n   '));
  });
  if (L.exceptions) console.log('EXC: '+L.exceptions.map(strip).join(' ‖ ').slice(0,1100));
}
