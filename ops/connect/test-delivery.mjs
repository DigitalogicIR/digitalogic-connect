import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { compareFile } from './web/check.mjs';

const data = Buffer.from('local test file');
const sha256 = createHash('sha256').update(data).digest('hex');
test('match the selected bytes only, with no network request', async () => {
  const blob = new Blob([data]);
  assert.equal(await compareFile(blob,data.length,sha256), true);
  assert.equal(await compareFile(blob,data.length,'0'.repeat(64)), false);
  assert.equal(await compareFile(blob,data.length+1,sha256), false);
  await assert.rejects(compareFile(blob,-1,sha256));
  await assert.rejects(compareFile(blob,Number.MAX_SAFE_INTEGER,sha256));
  await assert.rejects(compareFile(blob,data.length,'missing'));
});
import {readManifest,identify,receive} from './web/transfer.mjs';
test('do not assume an ABI when hints are missing or conflict with UA',()=>{
  assert.equal(identify('Windows NT 10.0; Win32').arch,'');
  assert.equal(identify('Windows NT 10.0; Win64',{architecture:'arm',bitness:'64'}).arch,'aarch64');
  assert.equal(identify('Windows NT 10.0; Win64',{architecture:'x86',bitness:'32'}).arch,'');
  assert.equal(identify('Windows NT 10.0; WOW64').arch,'x86_64');
  assert.equal(identify('Linux; Android 10; K').arch,'');
  assert.equal(identify('Linux; Android 10; K',{architecture:'arm',bitness:'32'}).arch,'armv7');
  assert.equal(identify('Linux aarch64').arch,'aarch64');
  assert.equal(identify('Macintosh').platform,'');
});
const row={name:'digitalogic-connect-windows-x86_64.zip',bytes:data.length,sha256};
const release=files=>readManifest({version:'1.2.3',files});
test('reject duplicate rows, invalid paths, wrong suffixes and unbounded size',()=>{
  for (const files of [[row,row],[{...row,name:'../client'}],[{...row,name:row.name.replace('zip','apk')}],
    [{...row,bytes:0}],[{...row,bytes:Infinity}],[{...row,sha256:null}]]) assert.throws(()=>release(files));
  assert.throws(()=>readManifest({version:'../../other',files:[row]}));
  assert.equal(release([row,null])[0].url,'/downloads/1.2.3/'+row.name);
});
test('measured download, digest, cancellation, corrupt and truncated responses',async t=>{
  const [file]=release([row]);
  let body=data;
  t.mock.method(globalThis,'fetch',async()=>new Response(body));
  const take=(ctrl=new AbortController(),onCheck=()=>{})=>receive(file,ctrl.signal,n=>assert.ok(n<=data.length),onCheck);
  assert.equal(await (await take()).text(),data.toString());
  const ctrl=new AbortController();
  await assert.rejects(take(ctrl,()=>ctrl.abort()));
  for (body of [Buffer.alloc(data.length),data.subarray(1),Buffer.concat([data,data])]) await assert.rejects(take());
});

import { schema, deviceNote } from './web/advisor.mjs';
test('package and FAQ metadata follow the selected release and visible answers',()=>{
  const questions=[{label:'Which file?',content:'Compare the CPU.'}];
  const choices=[{os:'Linux',arch:'ARM64',title:'Linux ARM64',size:'4 MiB',url:'https://example.test/a'}];
  const graph=schema('https://example.test/','en','1.2',choices,questions)['@graph'];
  assert.deepEqual(graph[0].downloadUrl,[choices[0].url]);
  assert.equal(graph[0].hasPart[0].processorRequirements,'ARM64');
  assert.equal(graph[1].mainEntity[0].acceptedAnswer.text,questions[0].content);
});
test('recognize touch Macs as iPad and suppress the reduced Android version',()=>{
  const en=(_,english)=>english;
  assert.match(deviceNote('Macintosh','MacIntel',5,{},null,en),/iPadOS/);
  assert.match(deviceNote('Macintosh','MacIntel',0,{},null,en),/macOS/);
  assert.equal(deviceNote('Linux; Android 10; K)','Linux',3,{platform:'android'},null,en),'');
  assert.match(deviceNote('Linux; Android 15; Pixel','Linux',3,{platform:'android'},null,en),/Android 15/);
});
