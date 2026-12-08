import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,access,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {deflateRawSync} from 'node:zlib';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const encodeJson=value=>Buffer.from(JSON.stringify(value,null,2)+'\n');
const cell=value=>String(value).replace(/\|/g,'\\|').replace(/[\r\n]/g,' ');
const escape=value=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
function stamp(seconds) {
  const ms = Math.round(seconds * 1000), hours = Math.floor(ms / 3600000), minutes = Math.floor(ms / 60000) % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`;
}
function renderVtt(cues) {
  return 'WEBVTT\n\n' + cues.map((cue, i) => `${i + 1}\n${stamp(cue.start)} --> ${stamp(cue.end)}\n${escape(cue.zh)}\n`).join('\n');
}
function validateDataset(data, course, entry) {
  assert.equal(data.courseId, course.courseId, 'Dataset course mismatch');
  assert.equal(data.lectureId, entry.lectureId, 'Dataset lecture mismatch');
  assert.equal(data.language, 'zh-Hant', 'Dataset language mismatch');
  assert.equal(data.status, 'complete', 'Dataset not complete');
  assert.ok(Array.isArray(data.cues) && data.cues.length > 0, 'Missing subtitle cues');
  assert.equal(data.cues.length, entry.cueCount, 'Dataset cue count mismatch');
  let previous = -1;
  for (const cue of data.cues) {
    assert.ok(Number.isFinite(cue.start) && Number.isFinite(cue.end) && cue.start >= 0 && cue.end > cue.start && cue.start >= previous, 'Invalid subtitle timing');
    assert.ok(typeof cue.en === 'string' && cue.en.trim() && typeof cue.zh === 'string' && cue.zh.trim(), 'Empty subtitle text');
    previous = cue.start;
  }
}
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ crc >>> 8;
  return (crc ^ 0xffffffff) >>> 0;
}
function createCourseZip(entries) {
  assert.ok(entries.length > 0 && entries.length < 65535, 'Invalid archive entry count');
  const locals = [], central = [], names = new Set();
  let offset = 0;
  for (const [name, value] of [...entries].sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)) {
    assert.ok(typeof name === 'string' && !names.has(name) && !name.startsWith('/') && !name.includes('\\') && !name.split('/').some(part => !part || part === '.' || part === '..'), 'Invalid archive path');
    names.add(name);
    const filename = Buffer.from(name), data = Buffer.from(value), compressed = deflateRawSync(data, {level: 9});
    assert.ok(filename.length < 65536 && data.length < 0xffffffff && compressed.length < 0xffffffff && offset < 0xffffffff, 'ZIP32 limit exceeded');
    const checksum = crc32(data), local = Buffer.alloc(30), directory = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6); local.writeUInt16LE(8, 8); local.writeUInt16LE(33, 12);
    local.writeUInt32LE(checksum, 14); local.writeUInt32LE(compressed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(filename.length, 26);
    directory.writeUInt32LE(0x02014b50, 0); directory.writeUInt16LE(20, 4); directory.writeUInt16LE(20, 6); directory.writeUInt16LE(0x800, 8); directory.writeUInt16LE(8, 10); directory.writeUInt16LE(33, 14);
    directory.writeUInt32LE(checksum, 16); directory.writeUInt32LE(compressed.length, 20); directory.writeUInt32LE(data.length, 24); directory.writeUInt16LE(filename.length, 28); directory.writeUInt32LE(offset, 42);
    locals.push(local, filename, compressed); central.push(directory, filename); offset += local.length + filename.length + compressed.length;
  }
  const centralBytes = Buffer.concat(central), end = Buffer.alloc(22);
  assert.ok(offset + centralBytes.length < 0xffffffff, 'ZIP32 archive too large');
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(centralBytes.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBytes, end]);
}
function courseReadme(manifest) {
  return `# ${manifest.course.title}\n\n[Udemy 課程](https://www.udemy.com/course/${manifest.course.slug}/)\n\n${manifest.counts.videos} 支影片、${manifest.counts.cues} 句繁中字幕；${manifest.counts.articles} 篇文章無影片字幕。\n\n由 Codex 直接翻譯，保留原時間軸。\n`;
}
function categoryReadme(repository, catalog) {
  const rows = catalog.courses.map(c => `| [${cell(c.title)}](courses/${c.courseId}/) | ${c.counts.videos} | ${c.counts.cues} | [字幕包](${c.package.url}) |`);
  return `# ${catalog.title}\n\n本repo保存課程的繁中／英文固定雙語字幕資料，外掛：[udemy-translater2](https://github.com/weber87na/udemy-translater2)。\n\n在外掛「字幕管理」加入 \`${repository}\`，選課下載；或下載下列單門課字幕包ZIP後匯入。VTT另在對應Release提供，不需要下載整個repo。\n\n| 課程 | 影片 | 字幕句組 | 安裝 |\n|---|---:|---:|---|\n${rows.join('\n')}\n\n來源JSON位於courses/<courseId>/lectures，course.json記錄各檔SHA256與全課完整性。ZIP是Releases資產，不納入Git。\n\n## 驗證與更新\n\n需要Node.js 18以上，沒有額外相依套件。驗證：\`node tools/verify.mjs\`。翻譯保留原課程敘述與版本；若有校譯註記，位於該課review檔。\n\n1. 修改對應courses/<courseId>/lectures中的JSON，保留課程與講座ID、sourceHash與時間軸；目錄變動時同步調整course.json的lectures。\n2. 提升courses/<courseId>/course.json的version（例如1.0.0改為1.0.1）。已發佈版本不可替換內容。\n3. 執行 \`node tools/package-course.mjs --course <courseId> --out artifacts\`。工具會重算各檔hash與全課數量、更新course.json、catalog.json與本目錄，並產生單課runtime/VTT兩個ZIP及release JSON。\n4. 再執行 \`node tools/verify.mjs\`，提交來源JSON與更新後的目錄。將artifacts中的兩個ZIP附加到release JSON指定tag的GitHub Release；ZIP不要提交Git。\n`;
}
const crcTable=Uint32Array.from([0,1996959894,3993919788,2567524794,124634137,1886057615,3915621685,2657392035,249268274,2044508324,3772115230,2547177864,162941995,2125561021,3887607047,2428444049,498536548,1789927666,4089016648,2227061214,450548861,1843258603,4107580753,2211677639,325883990,1684777152,4251122042,2321926636,335633487,1661365465,4195302755,2366115317,997073096,1281953886,3579855332,2724688242,1006888145,1258607687,3524101629,2768942443,901097722,1119000684,3686517206,2898065728,853044451,1172266101,3705015759,2882616665,651767980,1373503546,3369554304,3218104598,565507253,1454621731,3485111705,3099436303,671266974,1594198024,3322730930,2970347812,795835527,1483230225,3244367275,3060149565,1994146192,31158534,2563907772,4023717930,1907459465,112637215,2680153253,3904427059,2013776290,251722036,2517215374,3775830040,2137656763,141376813,2439277719,3865271297,1802195444,476864866,2238001368,4066508878,1812370925,453092731,2181625025,4111451223,1706088902,314042704,2344532202,4240017532,1658658271,366619977,2362670323,4224994405,1303535960,984961486,2747007092,3569037538,1256170817,1037604311,2765210733,3554079995,1131014506,879679996,2909243462,3663771856,1141124467,855842277,2852801631,3708648649,1342533948,654459306,3188396048,3373015174,1466479909,544179635,3110523913,3462522015,1591671054,702138776,2966460450,3352799412,1504918807,783551873,3082640443,3233442989,3988292384,2596254646,62317068,1957810842,3939845945,2647816111,81470997,1943803523,3814918930,2489596804,225274430,2053790376,3826175755,2466906013,167816743,2097651377,4027552580,2265490386,503444072,1762050814,4150417245,2154129355,426522225,1852507879,4275313526,2312317920,282753626,1742555852,4189708143,2394877945,397917763,1622183637,3604390888,2714866558,953729732,1340076626,3518719985,2797360999,1068828381,1219638859,3624741850,2936675148,906185462,1090812512,3747672003,2825379669,829329135,1181335161,3412177804,3160834842,628085408,1382605366,3423369109,3138078467,570562233,1426400815,3317316542,2998733608,733239954,1555261956,3268935591,3050360625,752459403,1541320221,2607071920,3965973030,1969922972,40735498,2617837225,3943577151,1913087877,83908371,2512341634,3803740692,2075208622,213261112,2463272603,3855990285,2094854071,198958881,2262029012,4057260610,1759359992,534414190,2176718541,4139329115,1873836001,414664567,2282248934,4279200368,1711684554,285281116,2405801727,4167216745,1634467795,376229701,2685067896,3608007406,1308918612,956543938,2808555105,3495958263,1231636301,1047427035,2932959818,3654703836,1088359270,936918000,2847714899,3736837829,1202900863,817233897,3183342108,3401237130,1404277552,615818150,3134207493,3453421203,1423857449,601450431,3009837614,3294710456,1567103746,711928724,3020668471,3272380065,1510334235,755167117]);

const root=fileURLToPath(new URL('../',import.meta.url));
const json=async p=>JSON.parse((await readFile(p,'utf8')).replace(/^\uFEFF/,''));
const exists=async p=>{try{await access(p);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}};
async function main(){
 const args=process.argv.slice(2),opts={};
 for(let i=0;i<args.length;i+=2){assert.ok(['--course','--out','--repository'].includes(args[i])&&args[i+1]&&!opts[args[i].slice(2)],'Usage: --course <id> --out <asset-directory> [--repository <owner/repo>]');opts[args[i].slice(2)]=args[i+1];}
 assert.match(opts.course||'',/^[1-9]\d*$/);assert.ok(opts.out,'Missing output directory');
 const dir=path.join(root,'courses',opts.course),manifest=await json(path.join(dir,'course.json')),catalog=await json(path.join(root,'catalog.json'));
 assert.equal(manifest.schemaVersion,1);assert.equal(manifest.course.courseId,opts.course);assert.equal(manifest.packId,'udemy:'+opts.course+':zh-Hant');assert.match(manifest.version,/^\d+\.\d+\.\d+$/);
 assert.match(manifest.course.slug,/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/);assert.equal(manifest.course.language,'zh-Hant');
 assert.deepEqual((await readdir(path.join(dir,'lectures'))).sort(),manifest.lectures.filter(e=>e.status==='complete').map(e=>e.lectureId+'.json').sort(),'Unexpected lecture file');
 const sourceFiles=new Map(),complete=manifest.lectures.filter(e=>e.status==='complete');
 for(let start=0;start<complete.length;start+=32){
  const batch=await Promise.all(complete.slice(start,start+32).map(async e=>{assert.match(e.lectureId,/^[1-9]\d*$/);assert.equal(e.path,'lectures/'+e.lectureId+'.json');return[e.lectureId,await readFile(path.join(dir,e.path))];}));
  for(const[id,raw]of batch)sourceFiles.set(id,raw);
 }
 const first=catalog.courses.find(c=>c.courseId===opts.course),url=new URL((first||catalog.courses[0])?.package?.url||'https://github.com/invalid/invalid');
 assert.equal(url.origin,'https://github.com');const repository=opts.repository||url.pathname.split('/').slice(1,3).join('/');assert.match(repository,/^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9][A-Za-z0-9_.-]*$/);
 const entries=[],files=[],vtts=[],ids=new Set();let videos=0,cues=0,articles=0;
 for(const entry of manifest.lectures){
  assert.ok(/^[1-9]\d*$/.test(entry.lectureId)&&!ids.has(entry.lectureId),'Invalid or repeated lecture');ids.add(entry.lectureId);assert.ok(Number.isInteger(entry.section)&&entry.section>=1&&typeof entry.title==='string'&&entry.title.trim());
  if(entry.status==='article'){entries.push({lectureId:entry.lectureId,title:entry.title,section:entry.section,status:'article'});articles++;continue;}
  assert.equal(entry.status,'complete');assert.equal(entry.path,'lectures/'+entry.lectureId+'.json');
  const raw=sourceFiles.get(entry.lectureId),data=JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,''));validateDataset(data,manifest.course,{...entry,cueCount:data.cues?.length});
  entries.push({...entry,sha256:hash(raw),cueCount:data.cues.length});files.push([entry.path,raw]);vtts.push([entry.lectureId+'.zh-Hant.vtt',Buffer.from(renderVtt(data.cues))]);videos++;cues+=data.cues.length;
 }
 assert.ok(videos,'Cannot package an empty course');manifest.counts={videos,articles,cues};manifest.lectures=entries;
 const readme=courseReadme(manifest),runtime=createCourseZip([['pack.json',encodeJson(manifest)],['README.md',Buffer.from(readme)],...files]),vtt=createCourseZip([['README.md',Buffer.from(readme)],...vtts]);
 if(first&&first.version===manifest.version)assert.equal(hash(runtime),first.package.sha256,'Change course.json.version before changing an already published course');
 const tag='course-'+opts.course+'-v'+manifest.version,prefix='course-'+opts.course+'-zh-Hant-v'+manifest.version,runtimeName=prefix+'.zip',vttName=prefix+'-vtt.zip',out=path.resolve(opts.out);
 assert.ok(!out.startsWith(dir+path.sep)&&out!==dir,'Assets must stay outside course sources');
 assert.ok(!await exists(path.join(out,runtimeName))&&!await exists(path.join(out,vttName)),'Asset already exists; choose a new output directory');
 await mkdir(out,{recursive:true});await writeFile(path.join(out,runtimeName),runtime);await writeFile(path.join(out,vttName),vtt);
 const info={url:'https://github.com/'+repository+'/releases/download/'+tag+'/'+runtimeName,sha256:hash(runtime),bytes:runtime.length};
 const course={...(first||{courseId:manifest.course.courseId,slug:manifest.course.slug,title:manifest.course.title}),courseId:manifest.course.courseId,slug:manifest.course.slug,title:manifest.course.title,language:'zh-Hant',version:manifest.version,counts:manifest.counts,package:info};
 if(first)catalog.courses[catalog.courses.indexOf(first)]=course;else catalog.courses.push(course);
 await writeFile(path.join(dir,'course.json'),encodeJson(manifest));await writeFile(path.join(dir,'README.md'),readme);await writeFile(path.join(root,'catalog.json'),encodeJson(catalog));await writeFile(path.join(root,'README.md'),categoryReadme(repository,catalog));
 const result={courseId:opts.course,version:manifest.version,tag,counts:manifest.counts,runtime:{name:runtimeName,path:path.join(out,runtimeName),sha256:info.sha256,bytes:runtime.length},vtt:{name:vttName,path:path.join(out,vttName),sha256:hash(vtt),bytes:vtt.length}};
 await writeFile(path.join(out,tag+'-release.json'),encodeJson(result));console.log(JSON.stringify(result));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
