import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {makeLab,parseCSV,species} from '../model.mjs';

const rows=parseCSV(readFileSync(new URL('../data/penguins.csv',import.meta.url),'utf8'));
const lab=makeLab(rows);
test('two incomplete rows excluded; date cohorts and IDs are disjoint',()=>{
  assert.equal(rows.length,342);
  assert.equal(lab.pool.length,223);
  assert.equal(lab.audit.length,119);
  assert.ok(lab.audit.every(p=>p.year===2009&&!lab.pool.some(q=>q.id===p.id)));
});
test('audit reports missing class and valid species sums',()=>{
  const audit=lab.evaluate(lab.seeds);
  assert.equal(audit.correct,95);
  assert.deepEqual(audit.matrix.map((r,i)=>[r[i],r.reduce((a,b)=>a+b)]),[[52,52],[0,24],[43,43]]);
});
test('first record is selected without reading hidden labels',()=>{
  const row=lab.recommend(lab.seeds);
  assert.equal(row.id,281);
  const disguised=rows.map(p=>lab.pool.includes(p)&&!lab.seeds.includes(p)?{...p,kind:'Withheld'}:p);
  const blind=makeLab(disguised);
  assert.equal(blind.recommend(blind.seeds).id,row.id);
  assert.notEqual(lab.predict(row,lab.seeds).kind,row.kind);
  const trained=lab.evaluate([...lab.seeds,row]);
  assert.equal(trained.correct,103);
  assert.equal(trained.matrix[species.indexOf(row.kind)][species.indexOf(row.kind)],16);
});
test('all records remain selectable exactly once without audit leakage',()=>{
  const labels=[...lab.seeds];
  while(labels.length<lab.pool.length){
    const next=lab.recommend(labels);
    assert.ok(next&&!labels.includes(next)&&lab.pool.includes(next));
    labels.push(next);
  }
  assert.equal(lab.recommend(labels),null);
});
