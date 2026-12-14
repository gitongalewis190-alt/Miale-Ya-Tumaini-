/* Miale ya Tumaini · tools/unit.js (development only). Registry and design-state unit tests, run in the real page.  node tools/unit.js */
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const path = require('path');
(async()=>{const sv=spawn('node',[path.join(__dirname,'serve.js'),'8131'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,800));
const b=await chromium.launch();const p=await (await b.newContext()).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/config.js',r=>r.fulfill({body:'window.MT_CONFIG={devOpenAdmin:true}',contentType:'application/javascript'}));
await p.goto('http://localhost:8131/index.html');await p.waitForFunction(()=>document.getElementById('qexit'));
const r=await p.evaluate(()=>{const R=MT.resolveOrder,o=[];const eq=(a,b,n)=>o.push((JSON.stringify(a)===JSON.stringify(b)?'ok  ':'FAIL ')+n+(JSON.stringify(a)===JSON.stringify(b)?'':' got '+JSON.stringify(a)));
const ids=['hero','mission','programmes','give','faq','how','help','visit'];
eq(R(ids,[],{},()=>false),ids,'default order');
const moved=['faq','hero','mission','programmes','give','how','help','visit'];
eq(R(ids,moved,{},()=>false),moved,'a full saved order is followed exactly (the admin always saves the full order)');
eq(R(['a','b','c','new'],['c','a','b'],{},()=>false),['c','new','a','b'],'a part the owner has not placed trails its default predecessor');
eq(R(['x','y'],['y'],{},()=>false),['x','y'],'unplaced first part stays first');
eq(R(ids,[],{help:1,faq:1},id=>id==='help'),['hero','mission','programmes','give','how','help','visit'],'locked is never hidden');
eq(R(ids,['zzz'].concat(moved),{},()=>false),moved,'stale ids are dropped');
eq(R(ids,['give','give'],{},()=>false).filter(x=>x==='give').length,1,'no duplicates');
// design api
const before=JSON.stringify(MT.S().look||{});MT.setDesign('hero.style','type','Design: hero style');
eq(MT.design().hero.style,'type','setDesign writes');eq(MT.history()[0].label,'Design: hero style','history entry');
MT.restoreHist(0);eq(MT.design().hero.style,'auto','history restore');
eq(MT.design().system,'signature','Signature is the default system (P9)');
eq(document.documentElement.dataset.design,'signature','data-design written');
// live DOM: switch to Signature, reorder, hide, and try to hide a locked part
const live=()=>[...document.querySelectorAll('#main > section, #main > div')].map(s=>s.id).filter(Boolean);
const classic=live();MT.setDesign('system','signature','Design: system');
eq(document.documentElement.dataset.design,"signature","toggle writes data-design");eq(live(),classic,'Signature with no saved order = same order as Classic');
const pid=MT.parts().map(p=>p.id);const mv=['faq'].concat(pid.filter(x=>x!=='faq'));eq(pid.includes('help')&&pid.includes('hero')&&pid.includes('films'),true,'MT.parts lists the registered parts');
MT.setDesign('sections.order',mv,'Page layout: order');eq(live()[0],'faq','reordered part is first after re-render');
MT.setDesign('sections.hide',{faq:true,help:true,programmes:true},'Page layout: hide');
eq([live().includes("faq"),live().includes("programmes"),live().includes("help")],[false,false,true],'hidden parts vanish; help (locked) stays even when saved as hidden');
MT.setDesign('system','classic','Design: system');eq(live(),classic,'back to Classic restores the original order and parts');
MT.setDesign('sections',{order:[],hide:{},variant:{},tone:{}},'Page layout: reset');
// every slot has an id
const miss=[];['after:hero','after:mission','after:give','after:videos','after:how','after:share'].forEach(n=>MT.fillList(n,{C:MT.get('contact'),telOf:x=>x,stories:[],PL:MT.get('pillars'),P:[],F:[],GV:{},HW:[],T:[],FT:{},voices:[],gal:[],vids:[],B:{},H:{},M:{},wa:'',lang:'en'}).forEach((x,i)=>{if(!x.id)miss.push(n+'#'+i)}));
eq(miss,[],'every registered slot has an id');
return o;});
console.log(r.join('\n'),errs.length?'\nERRS '+errs:'');await b.close();sv.kill();process.exit(r.some(x=>x.startsWith('FAIL'))||errs.length?1:0);})();
