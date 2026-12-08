import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validDemoAuth} from '../src/server/demo/auth';
test('demo credentials reject missing, wrong and malformed input',()=>{
 const header=(v:string)=>`Basic ${Buffer.from(v).toString('base64')}`;
 assert.equal(validDemoAuth(header('delta:sample-password'),'sample-password'),true);
 for(const value of [null,'','Basic !!!',header('delta:wrong'),header('someone:sample-password')])assert.equal(validDemoAuth(value,'sample-password'),false);
 assert.equal(validDemoAuth(header('delta:'),''),false);
});

import {reservationMicrousd} from '../src/server/demo/limits';
test('budget reservation includes full output cap and framing allowance',()=>{assert.equal(reservationMicrousd(10000,4000),27024);assert.ok(reservationMicrousd(50000,4000)>50000*.4+4000*1.6);});

import {settledMicrousd} from '../src/server/demo/limits';
test('budget settlement accepts bounded provider usage and retains reservations for malformed receipts',()=>{
 assert.equal(settledMicrousd({prompt_tokens:1000,completion_tokens:100},10000,4000),1400);
 for(const usage of [null,{}, {prompt_tokens:-1,completion_tokens:2},{prompt_tokens:2,completion_tokens:4001},{prompt_tokens:999999,completion_tokens:1}])assert.equal(settledMicrousd(usage,10000,4000),null);
});
