import {test} from 'node:test';
import assert from 'node:assert/strict';
import safeDestination from '../src/utils/destination.js';
const id='a'.repeat(24),invite='b'.repeat(32);
test('login returns only to known pages',()=>{
 for(const path of ['/practice','/leaderboard',`/problem/${id}`,`/problem/${id}?event=${id}`,`/events/${id}?invite=${invite}`,`/peer/${invite}`,`/challenge/${invite}`,'/sql/high-salary','/quiz/os','/gate','/gate/networks','/aptitude/quant',`/mock/${id}`,`/classes/${id}`])assert.equal(safeDestination(path),path);
 for(const path of [undefined,'//evil.example','https://evil.example','/login',`/events/${id}?next=//evil`,`/problem/${id}/x`,{}])assert.equal(safeDestination(path),'/home');
});
