const fs=require('fs');
function load(file){const src=fs.readFileSync(file,'utf8');const pick=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);return src.slice(i,j)};
 const code=[pick('function hash(s)','\nfunction mulberry')+'\n'+pick('function mulberry','\n')+'\n',pick('const SETS=','\nconst SERUMS'),pick('const SERUMS=[','\n];')+'\n];',pick('const REACT={','\n};')+'\n};',pick(src.includes('function reachableReactions')?'// a day must offer':'function buildBatch','\nconst BATCH=')].join('\n');
 return new Function('KEY',code+';return buildBatch()')}
const oldB=load(process.argv[2]),newB=load(process.argv[3]);
const reach=b=>{const R={chain:['plasma','fission'],echoch:['rubber','sonar'],pinball:['rubber','ricochet'],toxink:['ink','necrotic'],storm:['static','twitch'],rot:['spore','necrotic'],bubble:['hiccups','sonar'],livewire:['tentacle','static'],inkbomb:['ink','plasma'],drill:['suction','fork'],army:['afterimage','echo'],vortex:['gravity','ink']};const f=b.floors.map(fl=>fl.map(s=>s.id));return Object.values(R).filter(([a,c])=>f.some((x,i)=>f.some((y,j)=>i!=j&&x.includes(a)&&y.includes(c)))).length};
const sig=b=>b.featured+'|'+b.floors.map(f=>f.map(s=>s.id).join(',')).join('/')+'|'+b.extra.map(s=>s.id).join(',');
let same=0,changed=0,badOld=0,badNew=0,changedGood=0,feat={},sum=0;const d0=new Date(2026,9,23);
for(let i=0;i<365;i++){const d=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+i);const K=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const a=oldB(K),b=newB(K);const ra=reach(a),rb=reach(b);if(ra==0)badOld++;if(rb==0)badNew++;sum+=rb;feat[b.featured]=(feat[b.featured]||0)+1;
 if(sig(a)==sig(b))same++;else{changed++;if(ra>0)changedGood++}}
console.log(JSON.stringify({days:365,same,changed,changedGoodDays:changedGood,dullBefore:badOld,dullAfter:badNew,avgReactionsAfter:(sum/365).toFixed(2),featured:feat}));
