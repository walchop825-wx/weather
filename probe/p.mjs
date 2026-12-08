const sts=new Date(Date.now()-14*3600e3).toISOString().slice(0,16),ets=new Date().toISOString().slice(0,16);
const u=`https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=MDT&data=metar&sts=${sts}Z&ets=${ets}Z&tz=Etc/UTC&format=onlycomma&latlon=no&report_type=3&report_type=4`;
const r=await fetch(u);console.log(r.status,r.headers.get('access-control-allow-origin'));console.log((await r.text()).slice(0,1500));
