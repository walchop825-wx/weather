const A=async(p)=>(await fetch('https://data.rcc-acis.org/StnData',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(p)})).json();
for(const sid of ['MUI','MDT']){const j=await A({sid,sdate:'2026-11-28',edate:'2026-12-06',elems:['maxt','mint','pcpn','snow']});console.log(sid,j.meta&&j.meta.name,JSON.stringify(j.data||j))}
