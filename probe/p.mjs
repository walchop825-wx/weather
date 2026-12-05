import { execSync } from 'node:child_process';import fs from 'node:fs';
execSync('node probe/faa.mjs',{stdio:'inherit'});
console.log('\nSAMPLE',fs.readFileSync('out/faa-events-sample.json','utf8').slice(0,4000));
