import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {describeTool} from '../adapter.mjs';
import {filesBelow,providerSessions} from '../providers.mjs';

test('direct, workflow and nested subagents are all discovered with their recorded parents',t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'office-subagents-')),saved={claude:process.env.AGENT_OFFICE_CLAUDE_HOME,copilot:process.env.AGENT_OFFICE_COPILOT_HOME};
 t.after(()=>{fs.rmSync(root,{recursive:true,force:true});for(const [key,value]of [['AGENT_OFFICE_CLAUDE_HOME',saved.claude],['AGENT_OFFICE_COPILOT_HOME',saved.copilot]])if(value===undefined)delete process.env[key];else process.env[key]=value;});
 process.env.AGENT_OFFICE_CLAUDE_HOME=root;process.env.AGENT_OFFICE_COPILOT_HOME=path.join(root,'missing');
 const line=JSON.stringify({type:'user',timestamp:new Date().toISOString(),cwd:root,message:{content:'PRIVATE'}})+'\n';
 const session=path.join(root,'project','lead'),subagents=path.join(session,'subagents'),run=path.join(subagents,'workflows','wf_1');fs.mkdirSync(run,{recursive:true});
 fs.writeFileSync(session+'.jsonl',line);
 for(let i=0;i<90;i++)fs.writeFileSync(path.join(subagents,'agent-direct'+i+'.jsonl'),line);
 fs.writeFileSync(path.join(run,'agent-flow.jsonl'),line);fs.writeFileSync(path.join(run,'journal.jsonl'),line);
 fs.writeFileSync(path.join(subagents,'agent-nested.jsonl'),line);fs.writeFileSync(path.join(subagents,'agent-nested.meta.json'),JSON.stringify({description:'PRIVATE',parentAgentId:'direct0'}));
 const {sessions}=providerSessions(describeTool),byId=new Map(sessions.map(record=>[record.id,record]));
 assert.equal(sessions.length,93,'recent subagents are not cut off at 80 and journals are not workers');
 assert.equal(byId.get('claude:agent-flow').parentId,'claude:lead','workflow agents belong to the session that ran them');
 assert.equal(byId.get('claude:agent-direct5').parentId,'claude:lead');
 assert.equal(byId.get('claude:agent-nested').parentId,'claude:agent-direct0');
 assert.equal(JSON.stringify(sessions).includes('PRIVATE'),false);
 assert.equal(filesBelow(root,3,Date.now()+7*60*60*1000).length,80,'older history remains bounded');
});
