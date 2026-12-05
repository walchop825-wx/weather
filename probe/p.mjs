const O={Origin:'https://walchop825-wx.github.io','User-Agent':'Mozilla/5.0'};
const T=[
['amtraker','https://api-v3.amtraker.com/v3/trains'],
['amtraker-stations','https://api-v3.amtraker.com/v3/stations/HAR'],
['septa','https://www3.septa.org/api/TrainView/index.php'],
['septa-alerts','https://www3.septa.org/api/Alerts/index.php'],
['ll2','https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=5&mode=list'],
['celestrak','https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE'],
['marine','https://api.weather.gov/zones/forecast/ANZ335/forecast'],
['ctplow-arcgis','https://www.arcgis.com/sharing/rest/search?q=CTDOT%20plow&f=json&num=10'],
['pa-plow','https://www.arcgis.com/sharing/rest/search?q=PennDOT%20plow%20truck&f=json&num=10'],
['ctroads-plow','https://ctroads.org/map/mapIcons/SnowPlows'],
['om-uv','https://api.open-meteo.com/v1/forecast?latitude=40.27&longitude=-76.88&daily=uv_index_max&forecast_days=2&timezone=America%2FNew_York'],
];
for(const [n,u] of T){try{const r=await fetch(u,{headers:O,signal:AbortSignal.timeout(20000)});const t=await r.text();console.log('==',n,r.status,'ACAO:',r.headers.get('access-control-allow-origin'),'type:',r.headers.get('content-type'),'len',t.length);console.log(t.slice(0,n.includes('plow')||n==='amtraker'?2500:900).replace(/\s+/g,' '))}catch(e){console.log('==',n,'ERR',e.message)}}
