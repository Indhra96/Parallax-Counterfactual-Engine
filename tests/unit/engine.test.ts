import { describe, expect, it } from 'vitest';
import { demos, downstream, runMonteCarlo, simulate, validateScenario } from '../../src/features/simulation/engine';

describe('deterministic world engine',()=>{
 const scenario=demos[0];
 it('traverses direct and indirect causal consequences',()=>{
  expect(downstream(scenario,'supplier')).toEqual(['quality','launch']);
 });
 it('repeats the same intervention with the same seed',()=>{
  const first=simulate(scenario,scenario.branches[0],'Supplier outage',{},41);
  const second=simulate(scenario,scenario.branches[0],'Supplier outage',{},41);
  expect(first.metrics).toEqual(second.metrics);
  expect(first.changes).toEqual(second.changes);
 });
 it('keeps branch changes isolated from the source scenario',()=>{
  const original=scenario.branches[0].metrics[0].value;
  const result=simulate(scenario,scenario.branches[0],'Team reduction',{team:5});
  result.metrics[0].value=0;
  expect(scenario.branches[0].metrics[0].value).toBe(original);
 });
 it('produces reproducible Monte Carlo bands for the same seed',()=>{
  const a=runMonteCarlo(scenario,scenario.branches[0],'supplier failure',{supplier:70},250,1234);
  const b=runMonteCarlo(scenario,scenario.branches[0],'supplier failure',{supplier:70},250,1234);
  expect(a.rows).toEqual(b.rows);
  expect(a.rows.every(r=>r.p05<=r.p50&&r.p50<=r.p95)).toBe(true);
 });
 it('validates edge endpoints and normalized relationship strengths',()=>{
  expect(validateScenario(scenario)).toBe(true);
  expect(validateScenario({...scenario,edges:[{...scenario.edges[0],to:'missing'}]})).toBe(false);
 });
});
