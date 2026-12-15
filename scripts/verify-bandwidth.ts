import assert from 'node:assert/strict';
import {readCrmRevision,needsWorkspaceRefresh} from '../src/lib/crm-workspace-loader';
import {machineTextureSource} from '../src/lib/image-utils';
async function main(){
 assert(needsWorkspaceRefresh('a','b',100,200));assert(!needsWorkspaceRefresh('a','a',100,200));assert(needsWorkspaceRefresh('a','a',100,300100));
 const original=global.fetch;let calls=0;
 try{global.fetch=async()=>{calls++;return Response.json({userId:'staff',revision:'a'.repeat(64)});};assert.equal(await readCrmRevision(),'staff:'+ 'a'.repeat(64));assert.equal(calls,1);global.fetch=async()=>new Response('',{status:401});await assert.rejects(readCrmRevision(),/sign in/);global.fetch=async()=>Response.json({userId:'staff',revision:'bad'});await assert.rejects(readCrmRevision(),/Invalid/);}finally{global.fetch=original;}
 assert.match(machineTextureSource('/images/hero/machine.png'),/^\/_next\/image\?url=.*&w=1080&q=75$/);assert.equal(machineTextureSource('https://external.example/photo.jpg'),'https://external.example/photo.jpg');assert.equal(machineTextureSource('/images/logo.svg'),'/images/logo.svg');
 console.log('PASS: revision-based refresh, five-minute fallback, auth failures, malformed revisions and sized machine textures. No production mutations.');
}
void main().catch(e=>{console.error(e);process.exitCode=1;});
