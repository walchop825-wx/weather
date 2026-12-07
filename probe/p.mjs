import { execSync } from 'node:child_process';
for (let i=0;i<3;i++){ try{ console.log(execSync('node probe/cam.mjs',{encoding:'utf8'})); }catch(e){console.log('fail',e.message)} const fs=await import('node:fs'); const d=JSON.parse(fs.readFileSync('out/cams.json','utf8')); if(d.cams.length>1000){fs.copyFileSync('out/cams.json','shots/cams.json');break} await new Promise(r=>setTimeout(r,20000)) }
