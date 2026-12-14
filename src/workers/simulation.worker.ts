import { runMonteCarlo, type Branch, type Scenario } from '../features/simulation/engine';
type Request={scenario:Scenario;baseline:Branch;knobs:Record<string,number>;runs:number;seed:number};
self.onmessage=(event:MessageEvent<Request>)=>{try{const result=runMonteCarlo(event.data.scenario,event.data.baseline,'Monte Carlo ensemble',event.data.knobs,event.data.runs,event.data.seed);self.postMessage({ok:true,result})}catch(error){self.postMessage({ok:false,error:error instanceof Error?error.message:'Simulation failed'})}};
