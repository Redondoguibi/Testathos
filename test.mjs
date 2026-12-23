import assert from 'node:assert/strict';
import {fresh,place,remove,craft,step,load} from './engine.mjs';
let a=fresh();assert(place(a,18,24,'drill',1));for(let x=19;x<24;x++)assert(place(a,x,24,'belt',1));let before=a.stock.iron;for(let i=0;i<400;i++)step(a);assert(a.stock.iron>before);assert.deepEqual(load(JSON.stringify(a)),a);assert.throws(()=>load('{"v":1}'));
let b=fresh();assert(place(b,23,24,'belt',1));assert(!place(b,23,24,'belt',1));assert(remove(b,23,24));assert(!remove(b,23,24));assert(craft(b,'steel'));assert(craft(b,'circuit'));assert(craft(b,'science'));
let c=fresh(),d=fresh();for(let i=0;i<2000;i++){step(c);step(d)}assert.deepEqual(c,d);
let e=fresh();for(let i=0;i<30000&&e.status==='play';i++)step(e);assert.equal(e.status,'lost');
let f=fresh();f.tech=3;f.stock.steel=100;f.stock.circuit=100;f.next=999999;assert(place(f,23,24,'silo'));for(let i=0;i<1100;i++)step(f);assert.equal(f.status,'win');
let s=fresh();s.stock.iron=10000;s.stock.copper=10000;s.next=999999;let seed=19;for(let i=0;i<5000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;let x=seed%48,y=(seed>>>8)%48;if(seed%3===0)remove(s,x,y);else place(s,x,y,['belt','wall','solar','drill','factory'][seed%5],seed%4);step(s);assert(Object.values(s.stock).every(n=>n>=0));assert(Object.values(s.tiles).every(b=>b.buf.length<=6))}load(JSON.stringify(s));console.log('All simulation checks passed');