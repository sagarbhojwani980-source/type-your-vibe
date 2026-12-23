import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {prepareTimedLyrics,areValidLineTimestamps} from '../src/typingTestUtils.js';
const song=JSON.parse(await readFile(new URL('../src/headlights-alan-walker-song.json',import.meta.url)));
test('Headlights preserves instrumental markers and strict timing for every duration',()=>{
 assert.equal(song.timedEntries.length,59);
 assert.equal(song.lyrics.length,50);
 assert.deepEqual(song.timedEntries.filter(x=>x.text).map(x=>x.time),song.timestamps);
 assert.deepEqual(song.timedEntries.filter(x=>x.text).map(x=>x.text),song.lyrics);
 assert(areValidLineTimestamps(song.timestamps,50,162));
 for(const duration of [15,30,60,120,300,75,360]){
 const result=prepareTimedLyrics(song,duration);
 const expected=[];
 for(let offset=0;offset<duration;offset+=162) song.timestamps.forEach((time,i)=>{if(offset+time<duration)expected.push([song.lyrics[i],offset+time])});
 assert.deepEqual(result.lines,expected.map(x=>x[0]));
 assert.deepEqual(result.times,expected.map(x=>x[1]));
 }
 assert.deepEqual(prepareTimedLyrics({...song,timestamps:[]},60),{lines:[],times:[]});
});

