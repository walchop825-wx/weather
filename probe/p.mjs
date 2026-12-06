const A=async(ep,p)=>(await fetch('https://data.rcc-acis.org/'+ep,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})).json();
const m=await A('StnData',{sid:'MUI',sdate:'2025-12-01',edate:'2025-12-31',elems:['snow','pcpn']});console.log('MUI',m.meta&&m.meta.name,JSON.stringify((m.data||[]).slice(0,10)));
const s=await A('StnMeta',{bbox:'-76.75,40.2,-76.2,40.55',elems:'snow',meta:'name,sids,ll,valid_daterange'});
(s.meta||[]).forEach(x=>console.log(x.name,x.sids.join('|'),x.ll,JSON.stringify(x.valid_daterange)));
