import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const json=async p=>JSON.parse((await readFile(p,'utf8')).replace(/^\uFEFF/,''));
const catalog=await json(path.join(root,'catalog.json'));
assert.equal(catalog.schemaVersion,1);
assert.equal(new Set(catalog.courses.map(c=>c.courseId)).size,catalog.courses.length);
let videos=0,cues=0,articles=0;
for(const c of catalog.courses){
 assert.match(c.courseId,/^[1-9]\d*$/);
 const dir=path.join(root,'courses',c.courseId),m=await json(path.join(dir,'course.json'));
 assert.equal(m.course.courseId,c.courseId);assert.deepEqual(m.counts,c.counts);
 const entries=m.lectures.filter(e=>e.status==='complete');
 assert.deepEqual((await readdir(path.join(dir,'lectures'))).sort(),entries.map(e=>e.lectureId+'.json').sort());
 const rawFiles=new Map();
 for(let start=0;start<entries.length;start+=32){
  const batch=await Promise.all(entries.slice(start,start+32).map(async e=>{assert.match(e.lectureId,/^[1-9]\d*$/);assert.equal(e.path,'lectures/'+e.lectureId+'.json');return[e.lectureId,await readFile(path.join(dir,e.path))];}));
  for(const[id,raw]of batch)rawFiles.set(id,raw);
 }
 let n=0;
 for(const e of entries){
  assert.equal(e.path,'lectures/'+e.lectureId+'.json');
  const raw=rawFiles.get(e.lectureId);assert.equal(createHash('sha256').update(raw).digest('hex'),e.sha256);
  const d=JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,''));
  assert.equal(d.courseId,c.courseId);assert.equal(d.lectureId,e.lectureId);assert.equal(d.language,'zh-Hant');assert.equal(d.status,'complete');assert.equal(d.cues.length,e.cueCount);
  let prev=-1;
  for(const q of d.cues){assert.ok(Number.isFinite(q.start)&&Number.isFinite(q.end)&&q.start>=0&&q.end>q.start&&q.start>=prev);assert.ok(typeof q.en==='string'&&q.en.trim()&&typeof q.zh==='string'&&q.zh.trim());prev=q.start;}
  n+=d.cues.length;
 }
 assert.equal(entries.length,c.counts.videos);assert.equal(n,c.counts.cues);assert.equal(m.lectures.filter(e=>e.status==='article').length,c.counts.articles);
 videos+=entries.length;cues+=n;articles+=c.counts.articles;
}
console.log(JSON.stringify({complete:true,courses:catalog.courses.length,videos,cues,articles}));
