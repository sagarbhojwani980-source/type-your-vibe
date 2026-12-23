import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {prepareTimedLyrics,areValidLineTimestamps} from '../src/typingTestUtils.js';

for (const [id,count,cues] of [['the-spectre-alan-walker',31,37],['bye-bye-bye-nsync',60,65]]) {
 test(id+' preserves sung lines, blank markers and strict loop timing',async()=>{
  const song=JSON.parse(await readFile(new URL('../src/'+id+'-song.json',import.meta.url)));
  assert.equal(song.lyrics.length,count);
  assert.equal(song.timedEntries.length,cues);
  assert.equal(song.timestampsRequired,true);
  assert(areValidLineTimestamps(song.timestamps,count,song.durationSeconds));
  const sung=song.timedEntries.filter(entry=>entry.text);
  for(const seconds of [15,30,60,120,300,83,450]){
   const expected=[];
   for(let offset=0;offset<seconds;offset+=song.durationSeconds){
    for(const entry of sung)if(offset+entry.time<seconds)expected.push([entry.text,offset+entry.time]);
   }
   const {lines,times}=prepareTimedLyrics(song,seconds);
   assert.deepEqual(lines,expected.map(pair=>pair[0]));
   assert.deepEqual(times,expected.map(pair=>pair[1]));
  }
  assert.deepEqual(prepareTimedLyrics(song,60,song.lyrics,[]),{lines:[],times:[]});
 });
}
