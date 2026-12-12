// One-time helper: gathers candidate sky photos (public domain or CC0 only) from Wikimedia Commons categories,
// saves 1280 px versions plus a manifest with author and license, for picking the studio's default sky photos.
import fs from 'node:fs';
const UA='WeatherGraphicsStudio/1.0 (https://github.com/walchop825-wx/weather)';
const API='https://commons.wikimedia.org/w/api.php';
const CATS={
  cirrus:['Cirrus fibratus clouds','Cirrus uncinus clouds','Cirrus clouds'],
  cumulus:['Cumulus humilis clouds','Cumulus mediocris clouds','Cumulus clouds'],
  congestus:['Cumulus congestus clouds','Stratocumulus clouds'],
  overcast:['Altostratus clouds','Stratus clouds','Overcast skies'],
  rain:['Nimbostratus clouds','Precipitation shafts','Rain clouds'],
  storm:['Cumulonimbus clouds','Shelf clouds','Arcus clouds'],
  fog:['Fog','Mist'],
  night:['Night sky','Starry skies','Clouds at night']};
const j=async u=>{for(let t=0;t<3;t++){try{const r=await fetch(u,{headers:{'User-Agent':UA}});if(r.ok)return r.json()}catch(e){}await new Promise(r=>setTimeout(r,1500))}return null};
const strip=s=>String(s||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
const out={};fs.mkdirSync('skycand',{recursive:true});
for(const [k,cats] of Object.entries(CATS)){out[k]=[];fs.mkdirSync('skycand/'+k,{recursive:true});
  for(const cat of cats){if(out[k].length>=16)break;
    const L=await j(`${API}?action=query&list=categorymembers&cmtitle=${encodeURIComponent('Category:'+cat)}&cmtype=file&cmlimit=200&format=json`);
    const titles=(L&&L.query&&L.query.categorymembers||[]).map(m=>m.title).filter(t=>/\.jpe?g$/i.test(t));
    for(let i=0;i<titles.length&&out[k].length<16;i+=40){
      const I=await j(`${API}?action=query&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280&titles=${encodeURIComponent(titles.slice(i,i+40).join('|'))}&format=json`);
      for(const p of Object.values(I&&I.query&&I.query.pages||{})){if(out[k].length>=16)break;const ii=p.imageinfo&&p.imageinfo[0];if(!ii)continue;const m=ii.extmetadata||{},lic=strip(m.LicenseShortName&&m.LicenseShortName.value);
        if(!/public domain|cc0|^pd/i.test(lic))continue;if(ii.width<1400||ii.width<ii.height*1.15)continue;
        try{const r=await fetch(ii.thumburl,{headers:{'User-Agent':UA}});if(!r.ok)continue;const b=Buffer.from(await r.arrayBuffer());const n=String(out[k].length).padStart(2,'0');fs.writeFileSync(`skycand/${k}/${n}.jpg`,b);
          out[k].push({n,title:p.title,author:strip(m.Artist&&m.Artist.value).slice(0,120),license:lic,url:ii.descriptionurl,w:ii.width,h:ii.height})}catch(e){}}}}
  console.log(k,out[k].length)}
fs.writeFileSync('skycand/manifest.json',JSON.stringify(out,null,1));
