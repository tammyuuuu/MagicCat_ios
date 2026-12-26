const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');

test('candle room ambient sounds use the provided recordings and are precached',()=>{
  const script=fs.readFileSync('candle_room.js','utf8');
  assert.ok(script.includes("const rainTracks = ['音效/rain-white-noise.mp3','音效/rain-white-noise-2.mp3'];"));
  assert.ok(script.includes("const waveTrack = '音效/ocean-waves.mp3';"));
  assert.ok(script.includes("new Audio(next==='rain' ? pickRain() : waveTrack)"));
  assert.match(script,/media\.loop = true/);
  assert.doesNotMatch(script,/createBiquadFilter/);
  assert.ok(script.includes('data-act="quote-mode"'));
  assert.ok(script.includes("const quoteModeOrder = ['auto','manual','hidden'];"));
  const source=fs.readFileSync('sw.js','utf8');
  const hashes=JSON.parse(source.match(/const RELEASE_HASHES = (.*);/)[1]);
  for(const name of ['rain-white-noise.mp3','rain-white-noise-2.mp3','ocean-waves.mp3']){
    const bytes=fs.readFileSync('音效/'+name);
    assert.ok(bytes.length>100000);
    assert.equal(bytes[0],0xff);
    assert.equal(bytes[1]&0xe0,0xe0);
    assert.ok(source.includes("'音效/"+name+"'"));
    assert.equal(hashes['音效/'+name],crypto.createHash('sha256').update(bytes).digest('hex'));
  }
});

test('candle room auto quote interval is eight seconds',()=>{
  const script=fs.readFileSync('candle_room.js','utf8');
  assert.ok(script.includes('const interval = 8000;'));
});
