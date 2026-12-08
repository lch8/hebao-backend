import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {test,after} from 'node:test';
import handler from '../api/delft.js';
import aiHandler from '../api/delft-ai.js';
import sendAuthHandler from '../api/send-auth-email.js';
import verifyAuthHandler from '../api/verify-auth-code.js';
import {mockTurso} from './helpers/mock-turso.mjs';

process.env.TURSO_DATABASE_URL='libsql://mock';
process.env.TURSO_AUTH_TOKEN='test-token';
process.env.JWT_SECRET='test-only-secret';
const mock=mockTurso();
after(()=>mock.restore());
const jwt=(user,exp=Math.floor(Date.now()/1000)+3600)=>{
  const header=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
  const payload=Buffer.from(JSON.stringify({userId:user,exp})).toString('base64url');
  const input=`${header}.${payload}`;
  return `${input}.${createHmac('sha256',process.env.JWT_SECRET).update(input).digest('base64url')}`;
};
async function ask(action,method='GET',body,user,params={}){
  const request=new Request(`https://example.test/api/delft?${new URLSearchParams({action,...params})}`,{
    method,headers:{'Content-Type':'application/json',...(user?{Authorization:`Bearer ${jwt(user)}`}:{})},
    ...(body!==undefined?{body:JSON.stringify(body)}:{})
  });
  const response=await handler(request);
  return {status:response.status,data:await response.json()};
}
const draft=(overrides={})=>({seller:'小李',title:'毕业清仓',pickup:'TU Delft',note:'自取',items:[{id:'desk-12345',name:'书桌',price:20,category:'家具',status:'available',photo:'https://evil.example/image.jpg'}],...overrides});
let listingId,eventId;

test('guests can browse; writing and private reads require valid JWT',async()=>{
  assert.deepEqual((await ask('listings')).data.listings,[]);
  assert.deepEqual((await ask('events')).data.events,[]);
  for(const action of ['createListing','updateListing','refreshListing','sendMessage','rsvp'])assert.equal((await ask(action,'POST',{},undefined)).status,401);
  for(const action of ['mine','messages','attendees','exportMyData'])assert.equal((await ask(action)).status,401);
  for(const token of ['invalid',jwt('alice',1),jwt({id:'alice'})]){
    const response=await handler(new Request('https://example.test/api/delft?action=mine',{headers:{Authorization:`Bearer ${token}`}}));
    assert.equal(response.status,401);
  }
});

test('invalid JSON and malformed listing inputs return 400',async()=>{
  const response=await handler(new Request('https://example.test/api/delft?action=createListing',{method:'POST',headers:{Authorization:`Bearer ${jwt('alice')}`},body:'{broken'}));
  assert.equal(response.status,400);
  for(const body of [null,[],draft({items:[]}),draft({items:[null]}),draft({items:[{name:'桌子',price:-1}]}),draft({items:[{name:'桌子',price:true}]}),draft({items:[{name:'桌子',category:'未知'}]}),draft({city:'mars'}),draft({items:[{id:'same-id',name:'a'},{id:'same-id',name:'b'}]})])assert.equal((await ask('createListing','POST',body,'alice')).status,400);
});

test('create returns a stable share ID, stores city, and removes unsafe photo URLs',async()=>{
  const created=await ask('createListing','POST',draft({city:'rotterdam'}),'alice');
  assert.equal(created.status,200);listingId=created.data.id;assert.ok(listingId);assert.ok(created.data.updatedAt);
  const listing=(await ask('listing','GET',undefined,undefined,{id:listingId})).data.listing;
  assert.equal(listing.items[0].photo,'');assert.equal(listing.items[0].category,'家具');
  assert.equal(listing.city,'rotterdam');
  assert.equal((await ask('listings','GET',undefined,undefined,{city:'zuid-holland'})).data.listings.length,1);
  assert.equal((await ask('listings','GET',undefined,undefined,{city:'amsterdam'})).data.listings.length,0);
  assert.equal('owner_id' in listing,false);assert.equal('email' in listing,false);
});

test('edits preserve the share ID and require the owner plus the latest version',async()=>{
  const previous=(await ask('listing','GET',undefined,'alice',{id:listingId})).data.listing;
  const body={...draft({title:'书桌降价',items:[{id:'desk-12345',name:'书桌',price:15,category:'家具',status:'reserved'}]}),listingId,expectedUpdatedAt:previous.updatedAt};
  assert.equal((await ask('updateListing','POST',body,'bob')).status,403);
  const result=await ask('updateListing','POST',body,'alice');assert.equal(result.status,200);assert.equal(result.data.id,listingId);
  assert.notEqual(result.data.updatedAt,previous.updatedAt);
  assert.equal((await ask('updateListing','POST',body,'alice')).status,409);
  assert.equal((await ask('updateListing','POST',{...body,expectedUpdatedAt:undefined},'alice')).status,409);
  const listing=(await ask('listing','GET',undefined,undefined,{id:listingId})).data.listing;
  assert.equal(listing.title,'书桌降价');assert.equal(listing.items[0].status,'reserved');assert.equal(listing.items[0].price,15);
});

test('all sold/reserved listings leave discovery but remain visible at share links',async()=>{
  assert.equal((await ask('listings')).data.listings.length,0);
  assert.equal((await ask('updateStatus','POST',{listingId,itemId:'desk-12345',status:'sold'},'bob')).status,403);
  assert.equal((await ask('updateStatus','POST',{listingId,itemId:'desk-12345',status:'unknown'},'alice')).status,400);
  assert.equal((await ask('updateStatus','POST',{listingId,itemId:'desk-12345',status:'sold'},'alice')).status,200);
  assert.equal((await ask('listing','GET',undefined,undefined,{id:listingId})).data.listing.items[0].status,'sold');
  assert.equal((await ask('listings')).data.listings.length,0);
});

test('category and search match the same available item, including legacy items',async()=>{
  await ask('createListing','POST',draft({title:'搬家杂物',items:[{id:'chair-123',name:'椅子',category:'家具',price:0,status:'available'},{id:'bike-1234',name:'自行车',category:'自行车',status:'sold'},{id:'book-1234',name:'算法书',price:'',status:'available'}]}),'bob');
  assert.equal((await ask('listings','GET',undefined,undefined,{q:'自行车'})).data.listings.length,0);
  assert.equal((await ask('listings','GET',undefined,undefined,{q:'椅子',category:'家具'})).data.listings.length,1);
  assert.equal((await ask('listings','GET',undefined,undefined,{q:'算法书',category:'家具'})).data.listings.length,0);
  assert.equal((await ask('listings','GET',undefined,undefined,{q:'算法书',category:'其他'})).data.listings.length,1);
  assert.equal((await ask('listings','GET',undefined,undefined,{category:'invalid'})).status,400);
  assert.equal((await ask('listings','GET',undefined,undefined,{q:"' OR 1=1 --"})).data.listings.length,0);
  mock.db.prepare('UPDATE delft_listings SET items_json=? WHERE owner_id=?').run(JSON.stringify([{id:'old-12345',name:'旧台灯',status:'available',price:null}]),'bob');
  const legacy=(await ask('listings','GET',undefined,undefined,{category:'其他'})).data.listings;
  assert.equal(legacy.length,1);assert.equal(legacy[0].items[0].category,'其他');
});

test('14-day expiry applies on the server and owner can reconfirm inventory',async()=>{
  const oldDate=new Date(Date.now()-15*86400000).toISOString();
  mock.db.prepare('UPDATE delft_listings SET updated_at=? WHERE owner_id=?').run(oldDate,'bob');
  assert.equal((await ask('listings')).data.listings.length,0);
  const mine=(await ask('mine','GET',undefined,'bob')).data.listings[0];assert.equal(mine.stale,true);
  assert.equal((await ask('refreshListing','POST',{listingId:mine.id},'alice')).status,403);
  assert.equal((await ask('refreshListing','POST',{listingId:mine.id},'bob')).status,200);
  assert.equal((await ask('listings')).data.listings.length,1);
});

test('concurrent status changes cannot silently overwrite another item update',async()=>{
  let injected=false;
  mock.intercept((sql)=>{
    if(!injected&&sql.startsWith('UPDATE delft_listings SET items_json=')){
      injected=true;mock.db.prepare('UPDATE delft_listings SET items_json=? WHERE id=?').run(JSON.stringify([{id:'desk-12345',name:'别人更新的书桌',status:'sold'}]),listingId);
    }
  });
  const result=await ask('updateStatus','POST',{listingId,itemId:'desk-12345',status:'available'},'alice');mock.intercept(null);
  assert.equal(result.status,409);
  assert.equal((await ask('listing','GET',undefined,undefined,{id:listingId})).data.listing.items[0].name,'别人更新的书桌');
});

test('private messages isolate buyers, track unread counts, and send throttled Resend email alerts',async()=>{
  mock.db.prepare('INSERT OR REPLACE INTO users(id,verified_email,email_verified) VALUES(?,?,1)').run('alice','alice@tudelft.nl');
  mock.db.prepare('INSERT OR REPLACE INTO users(id,verified_email,email_verified) VALUES(?,?,1)').run('bob','bob@gmail.com');
  const sentEmails=[];
  process.env.RESEND_API_KEY='re_test_key';
  mock.mockExternal(async(url,init)=>{
    if(url==='https://api.resend.com/emails'){
      sentEmails.push(JSON.parse(init.body));
      return Response.json({id:'email-1'});
    }
    throw new Error('Unexpected URL '+url);
  });

  assert.equal((await ask('sendMessage','POST',{listingId,content:'hello'},'alice')).status,403);
  assert.equal((await ask('sendMessage','POST',{listingId,receiverId:'mallory',content:'hello'},'bob')).status,403);
  assert.equal((await ask('sendMessage','POST',{listingId,content:'还在吗？'},'bob')).status,200);
  assert.equal(sentEmails.length,1);
  assert.equal(sentEmails[0].to,'alice@tudelft.nl');
  assert.ok(sentEmails[0].text.includes('还在吗？') && sentEmails[0].html.includes('hebaogj.xyz'));

  // Rapid second message in same thread within 5 min cooldown does not spam another email
  assert.equal((await ask('sendMessage','POST',{listingId,content:'今晚能自取'},'bob')).status,200);
  assert.equal(sentEmails.length,1);

  assert.equal((await ask('unread','GET',undefined,'alice')).data.unreadCount,2);
  assert.equal((await ask('messages','GET',undefined,'mallory')).data.messages.length,0);
  const aliceInbox=(await ask('messages','GET',undefined,'alice')).data.messages;
  assert.equal(aliceInbox.length,2);
  assert.equal(aliceInbox[0].otherLabel,'买家 bo***@gmail.com');
  assert.equal((await ask('markRead','POST',{listingId,otherId:'bob'},'alice')).data.unreadCount,0);

  assert.equal((await ask('sendMessage','POST',{listingId,receiverId:'mallory',content:'伪造回复'},'alice')).status,403);
  assert.equal((await ask('sendMessage','POST',{listingId,receiverId:'bob',content:'好的，今晚七点见'},'alice')).status,200);
  const bobInbox=(await ask('messages','GET',undefined,'bob')).data.messages;
  assert.equal(bobInbox[0].otherLabel,'卖家 小李');
  assert.equal(sentEmails.length,2);
  assert.equal(sentEmails[1].to,'bob@gmail.com');

  delete process.env.RESEND_API_KEY;
  mock.mockExternal(null);
});

test('event RSVP, private contactHint unlock, coordination messages, schedule updates, and cancellation notifications work end-to-end',async()=>{
  const sentEmails=[];
  process.env.RESEND_API_KEY='re_test_key';
  mock.mockExternal(async(url,init)=>{
    if(url==='https://api.resend.com/emails'){sentEmails.push(JSON.parse(init.body));return Response.json({id:'ev-mail'});}
    throw new Error('Unexpected URL '+url);
  });

  const event=await ask('createEvent','POST',{
    title:'周末桌游',host:'小李',startsAt:new Date(Date.now()+86400000).toISOString(),
    category:'桌游',place:'Delft station',capacity:2,description:'',contactHint:'微信号 xiaoli_nl'
  },'alice');
  assert.equal(event.status,200);eventId=event.data.id;

  // Non-participants cannot see contactHint or eventMessages
  const publicView=(await ask('events','GET',undefined,'charlie')).data.events[0];
  assert.equal('contactHint' in publicView,false);
  assert.equal(publicView.hasContactHint,true);
  assert.equal((await ask('eventMessages','GET',undefined,'charlie',{eventId})).status,403);

  // RSVP unlocks contactHint and notifies host
  const rsvpRes=await ask('rsvp','POST',{eventId,nickname:'小张'},'bob');
  assert.equal(rsvpRes.status,200);
  assert.equal(rsvpRes.data.contactHint,'微信号 xiaoli_nl');
  assert.equal(sentEmails.at(-1).to,'alice@tudelft.nl');

  // Capacity enforced atomically
  assert.equal((await ask('rsvp','POST',{eventId,nickname:'小王'},'charlie')).status,409);
  assert.equal((await ask('rsvp','POST',{eventId,nickname:'小李'},'alice')).status,409);

  // Participant & host can exchange coordination messages; host gets inline attendees
  assert.equal((await ask('sendEventMessage','POST',{eventId,content:'我会带阿瓦隆桌游'},'bob')).status,200);
  const coord=(await ask('eventMessages','GET',undefined,'alice',{eventId})).data;
  assert.equal(coord.messages.length,1);
  assert.equal(coord.messages[0].content,'我会带阿瓦隆桌游');
  assert.deepEqual(coord.attendees.map(a=>a.nickname),['小张']);
  const guestCoord=(await ask('eventMessages','GET',undefined,'bob',{eventId})).data;
  assert.equal('attendees' in guestCoord,false);

  // Cancelling RSVP notifies host and reopens capacity, then re-RSVP succeeds
  const beforeCancelRsvp=sentEmails.length;
  assert.equal((await ask('cancelRsvp','POST',{eventId},'bob')).status,200);
  assert.equal(sentEmails.length,beforeCancelRsvp+1);
  assert.equal(sentEmails.at(-1).to,'alice@tudelft.nl');
  assert.ok(sentEmails.at(-1).subject.includes('取消了'));
  assert.equal((await ask('rsvp','POST',{eventId,nickname:'小张'},'bob')).status,200);

  // Host updates venue -> notifies RSVPed attendee bob@gmail.com
  const countBeforeUpdate=sentEmails.length;
  assert.equal((await ask('updateEvent','POST',{eventId,place:'Delft 图书馆咖啡厅室内桌'},'alice')).status,200);
  assert.equal(sentEmails.length,countBeforeUpdate+1);
  assert.equal(sentEmails.at(-1).to,'bob@gmail.com');
  assert.ok(sentEmails.at(-1).subject.includes('活动变更'));

  // Host cancels event with reason -> notifies attendee & keeps cancelled record in mine.myEvents
  const countBeforeCancel=sentEmails.length;
  assert.equal((await ask('cancelEvent','POST',{eventId,reason:'暴雨改下周'},'alice')).status,200);
  assert.equal(sentEmails.length,countBeforeCancel+1);
  assert.equal(sentEmails.at(-1).to,'bob@gmail.com');
  assert.ok(sentEmails.at(-1).text.includes('暴雨改下周'));
  assert.equal((await ask('events')).data.events.length,0);
  const bobMine=(await ask('mine','GET',undefined,'bob')).data;
  assert.equal(bobMine.myEvents[0].cancelled,true);
  assert.equal(bobMine.myEvents[0].cancelReason,'暴雨改下周');

  // Online + flexible buddy with tags: creates without city/startsAt, sanitizes tags, supports update & RSVP
  const onlineEv = await ask('createEvent', 'POST', {
    mode: 'online',
    scheduleType: 'flexible',
    scheduleNote: '每周二/四晚 20:00 练口语',
    validDays: 30,
    title: '荷语 A2 口语互练搭子',
    host: '小李',
    category: '荷语学习',
    place: '微信语音 / Zoom',
    capacity: 4,
    tags: ['荷语A2', '长期搭子', '新手友好', '非法标签', 'AA制'],
    contactHint: '微信号 dutch_a2_buddy',
  }, 'alice');
  assert.equal(onlineEv.status, 200);
  const onlineList = (await ask('events')).data.events;
  const createdOnline = onlineList.find(x => x.id === onlineEv.data.id);
  assert.ok(createdOnline);
  assert.equal(createdOnline.mode, 'online');
  assert.equal(createdOnline.city, 'online');
  assert.equal(createdOnline.scheduleType, 'flexible');
  assert.equal(createdOnline.scheduleNote, '每周二/四晚 20:00 练口语');
  assert.deepEqual(createdOnline.tags, ['荷语A2', '长期搭子', '新手友好']);
  assert.equal((await ask('rsvp', 'POST', { eventId: onlineEv.data.id, nickname: '小张' }, 'bob')).status, 200);
  assert.equal((await ask('updateEvent', 'POST', {
    eventId: onlineEv.data.id,
    scheduleNote: '每周三晚 20:30',
    tags: ['荷语A2', '女生友好'],
  }, 'alice')).status, 200);
  const updatedOnline = (await ask('event', 'GET', undefined, 'bob', { id: onlineEv.data.id })).data.event;
  assert.equal(updatedOnline.scheduleNote, '每周三晚 20:30');
  assert.deepEqual(updatedOnline.tags, ['荷语A2', '女生友好']);
  assert.equal((await ask('cancelEvent', 'POST', { eventId: onlineEv.data.id, reason: '测试结束' }, 'alice')).status, 200);

  // Local Mutual Aid (kind=help, direction=ask/offer, reward, tailored emails & close-as-done)
  const helpEv = await ask('createEvent', 'POST', {
    kind: 'help',
    direction: 'ask',
    reward: '请喝咖啡奶茶',
    mode: 'offline',
    city: 'delft',
    scheduleType: 'flexible',
    scheduleNote: '本周借用 1–2 天',
    title: '求借电钻装宜家书架',
    host: '小陈',
    category: '借物工具',
    place: 'TU Delft 东区自取',
    capacity: 2,
    tags: ['押金可商量', '急需'],
    contactHint: '微信号 drill_delft',
  }, 'alice');
  assert.equal(helpEv.status, 200);
  const helpList = (await ask('events')).data.events;
  const createdHelp = helpList.find(x => x.id === helpEv.data.id);
  assert.ok(createdHelp);
  assert.equal(createdHelp.kind, 'help');
  assert.equal(createdHelp.direction, 'ask');
  assert.equal(createdHelp.reward, '请喝咖啡奶茶');
  assert.deepEqual(createdHelp.tags, ['押金可商量', '急需']);

  const rsvpHelp = await ask('rsvp', 'POST', { eventId: helpEv.data.id, nickname: '热心邻友小张' }, 'bob');
  assert.equal(rsvpHelp.status, 200);
  assert.equal(rsvpHelp.data.contactHint, '微信号 drill_delft');
  assert.ok(sentEmails.at(-1).subject.includes('新互助响应'));

  assert.equal((await ask('updateEvent', 'POST', {
    eventId: helpEv.data.id,
    reward: '免费互助',
    scheduleNote: '周六上午借用一天',
  }, 'alice')).status, 200);
  const updatedHelp = (await ask('event', 'GET', undefined, 'bob', { id: helpEv.data.id })).data.event;
  assert.equal(updatedHelp.reward, '免费互助');
  assert.ok(sentEmails.at(-1).subject.includes('互助变更'));

  assert.equal((await ask('cancelEvent', 'POST', { eventId: helpEv.data.id, reason: '已搞定，感谢热心荷友！' }, 'alice')).status, 200);
  assert.ok(sentEmails.at(-1).subject.includes('互助结束'));

  delete process.env.RESEND_API_KEY;
  mock.mockExternal(null);
});

test('AI endpoint requires JWT auth and enforces daily budget circuit breaker',async()=>{
  process.env.GEMINI_API_KEY='test-gemini-key';
  process.env.GEMINI_DAILY_LIMIT='10';
  const unauth=await aiHandler(new Request('https://example.test/api/delft-ai',{method:'POST',body:JSON.stringify({photos:['/9j/4AAQSkZJRg==']})}));
  assert.equal(unauth.status,401);

  mock.mockExternal(async(url)=>{
    if(url.startsWith('https://generativelanguage.googleapis.com/')){
      return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({items:[{index:0,name:'台灯',condition:'白色'}]})}]}}]});
    }
    throw new Error('Unexpected URL '+url);
  });

  const okRes=await aiHandler(new Request('https://example.test/api/delft-ai',{
    method:'POST',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${jwt('alice')}`},
    body:JSON.stringify({photos:['/9j/4AAQSkZJRg==']})
  }));
  assert.equal(okRes.status,200);
  assert.equal((await okRes.json()).items[0].name,'台灯');

  // Trip the global daily budget cap
  const today=new Date().toISOString().slice(0,10);
  mock.db.prepare('UPDATE delft_ai_quota SET hits=10 WHERE id=?').run(`${today}:global`);
  const capped=await aiHandler(new Request('https://example.test/api/delft-ai',{
    method:'POST',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${jwt('bob')}`},
    body:JSON.stringify({photos:['/9j/4AAQSkZJRg==']})
  }));
  assert.equal(capped.status,429);

  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_DAILY_LIMIT;
  mock.mockExternal(null);
});

test('OTP email normalizes case, enforces 55s cooldown, locks out 5 wrong attempts, and issues 30-day server-UUID JWT',async()=>{
  process.env.RESEND_API_KEY='re_test_key';
  let lastMail=null;
  mock.mockExternal(async(url,init)=>{
    if(url==='https://api.resend.com/emails'){lastMail=JSON.parse(init.body);return Response.json({id:'otp-1'});}
    throw new Error('Unexpected URL '+url);
  });

  const first=await sendAuthHandler(new Request('https://example.test/api/send-auth-email',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'  Student@TUDelft.NL '})
  }));
  assert.equal(first.status,200);
  assert.equal(lastMail.to,'student@tudelft.nl');
  assert.ok(lastMail.text && lastMail.html);

  // Immediate duplicate send hits 55s cooldown
  const cooldown=await sendAuthHandler(new Request('https://example.test/api/send-auth-email',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'student@tudelft.nl'})
  }));
  assert.equal(cooldown.status,429);

  // 5 wrong guesses destroy the OTP
  for(let i=0;i<4;i++){
    const bad=await verifyAuthHandler(new Request('https://example.test/api/verify-auth-code',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'student@tudelft.nl',code:'000000',userId:'admin'})
    }));
    assert.equal(bad.status,400);
  }
  const locked=await verifyAuthHandler(new Request('https://example.test/api/verify-auth-code',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'student@tudelft.nl',code:'000000',userId:'admin'})
  }));
  assert.equal(locked.status,429);

  // Fresh OTP succeeds, ignores spoofed client userId, and sets 30-day exp
  await sendAuthHandler(new Request('https://example.test/api/send-auth-email',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'newcomer@tudelft.nl'})
  }));
  const realCode=lastMail.subject.match(/(\d{6})/)[1];
  const verified=await verifyAuthHandler(new Request('https://example.test/api/verify-auth-code',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'newcomer@tudelft.nl',code:realCode,userId:'admin'})
  }));
  assert.equal(verified.status,200);
  const vData=await verified.json();
  assert.notEqual(vData.userId,'admin');
  assert.match(vData.userId,/^[0-9a-f-]{36}$/);
  const jwtPayload=JSON.parse(Buffer.from(vData.token.split('.')[1],'base64url').toString());
  assert.ok(jwtPayload.exp - jwtPayload.iat >= 29 * 86400);

  delete process.env.RESEND_API_KEY;
  mock.mockExternal(null);
});

test('reporting, feedback, funnel tracking, A2 cloud sync, and GDPR export/account deletion work cleanly',async()=>{
  assert.equal((await ask('track','POST',{event:'page_view'},undefined)).status,200);
  assert.equal((await ask('track','POST',{event:'invalid_event'},undefined)).status,400);
  assert.equal((await ask('submitFeedback','POST',{category:'功能建议',content:'希望能搜鹿特丹闲置',contact:'test@qq.com',page:'/market'},undefined)).status,200);
  assert.equal((await ask('reportContent','POST',{targetType:'listing',targetId:listingId,reason:'疑似诈骗或定金诱导',detail:'要求先转定金'},undefined)).status,200);

  assert.equal((await ask('saveStudyProgress','POST',{study:{completed:['coffee']},prep:{version:1}},'bob')).status,200);
  const progress=(await ask('studyProgress','GET',undefined,'bob')).data.progress;
  assert.deepEqual(progress.study,{completed:['coffee']});

  const exported=(await ask('exportMyData','GET',undefined,'bob')).data;
  assert.equal(exported.account.verified_email,'bob@gmail.com');
  assert.equal(exported.listings.length,1);

  assert.equal((await ask('deleteAccount','POST',{confirm:'wrong'},'bob')).status,400);
  assert.equal((await ask('deleteAccount','POST',{confirm:'DELETE'},'bob')).status,200);
  assert.equal((await ask('mine','GET',undefined,'bob')).data.listings.length,0);
  assert.equal(mock.db.prepare('SELECT COUNT(*) AS n FROM users WHERE id=?').get('bob').n,0);
});

test('only the seller can delete a listing and its associated messages',async()=>{
  assert.equal((await ask('deleteListing','POST',{listingId},'charlie')).status,403);
  assert.equal((await ask('deleteListing','POST',{listingId},'alice')).status,200);
  assert.equal((await ask('listing','GET',undefined,undefined,{id:listingId})).status,404);
});

test('multi-photo listings normalize up to 4 safe URLs and updateItem supports inline price editing',async()=>{
  const cos1='https://hebao-1250000000.cos.eu-frankfurt.myqcloud.com/delft/p1.jpg';
  const cos2='https://hebao-1250000000.cos.eu-frankfurt.myqcloud.com/delft/p2.jpg';
  const db1='/api/delft-image?id=11111111-1111-4111-8111-111111111111';
  const db2='/api/delft-image?id=22222222-2222-4222-8222-222222222222';
  const db3='/api/delft-image?id=33333333-3333-4333-8333-333333333333';
  const created=await ask('createListing','POST',draft({
    title:'多图搬家清仓',
    items:[{
      id:'multi-1',name:'自行车',price:80,category:'自行车',status:'available',
      photo:cos1,
      photos:[cos1,'https://evil.example/x.jpg',cos2,db1,db2,db3]
    }]
  }),'alice');
  assert.equal(created.status,200);
  const mlId=created.data.id;
  const loaded=(await ask('listing','GET',undefined,undefined,{id:mlId})).data.listing;
  assert.equal(loaded.items[0].photo,cos1);
  assert.deepEqual(loaded.items[0].photos,[cos1,cos2,db1,db2]);

  // Inline price editing: rejects non-owner, negative, >10000, empty payload; accepts numeric, 0, and null (待议)
  assert.equal((await ask('updateItem','POST',{listingId:mlId,itemId:'multi-1',price:65},'bob')).status,403);
  assert.equal((await ask('updateItem','POST',{listingId:mlId,itemId:'multi-1',price:-5},'alice')).status,400);
  assert.equal((await ask('updateItem','POST',{listingId:mlId,itemId:'multi-1',price:10001},'alice')).status,400);
  assert.equal((await ask('updateItem','POST',{listingId:mlId,itemId:'multi-1'},'alice')).status,400);

  const p1=await ask('updateItem','POST',{listingId:mlId,itemId:'multi-1',price:55},'alice');
  assert.equal(p1.status,200);
  assert.equal(p1.data.item.price,55);
  assert.equal((await ask('listing','GET',undefined,undefined,{id:mlId})).data.listing.items[0].price,55);

  const pFree=await ask('updateItem','POST',{listingId:mlId,itemId:'multi-1',price:0},'alice');
  assert.equal(pFree.status,200);
  assert.equal(pFree.data.item.price,0);

  const pNeg=await ask('updateItem','POST',{listingId:mlId,itemId:'multi-1',price:null},'alice');
  assert.equal(pNeg.status,200);
  assert.equal(pNeg.data.item.price,null);
  assert.equal((await ask('listing','GET',undefined,undefined,{id:mlId})).data.listing.items[0].price,null);

  assert.equal((await ask('deleteListing','POST',{listingId:mlId},'alice')).status,200);
});

test('AI A2 writing grading validates inputs, sanitizes Gemini JSON, and honors daily budget cap',async()=>{
  process.env.GEMINI_API_KEY='test-gemini-key';
  process.env.GEMINI_DAILY_LIMIT='20';
  const today=new Date().toISOString().slice(0,10);
  mock.db.prepare('DELETE FROM delft_ai_quota').run();

  const bad=await aiHandler(new Request('https://example.test/api/delft-ai',{
    method:'POST',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${jwt('alice')}`},
    body:JSON.stringify({mode:'a2_write',prompt:'Schrijf een mail',checks:[],answer:'hoi'})
  }));
  assert.equal(bad.status,400);

  mock.mockExternal(async(url)=>{
    if(url.startsWith('https://generativelanguage.googleapis.com/')){
      return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({
        verdict:'almost',
        summary:'要点都写到了，注意动词位置。',
        checks:[{met:true,note:'写明了理由'},{met:true,note:'提出了新时间'}],
        corrections:[{original:'Morgen ik kan niet komen',better:'Morgen kan ik niet komen',reason:'时间状语放句首时动词需在第二位'}],
        rewrite:'Beste docent, morgen kan ik helaas niet komen.'
      })}]}}]});
    }
    throw new Error('Unexpected URL '+url);
  });

  const ok=await aiHandler(new Request('https://example.test/api/delft-ai',{
    method:'POST',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${jwt('alice')}`},
    body:JSON.stringify({
      mode:'a2_write',
      context:'Je hebt morgen Nederlandse les.',
      prompt:'Schrijf een e-mail aan je docent.',
      checks:['说明不能去的原因','提出新的时间','加上礼貌结尾'],
      answer:'Hallo docent, morgen ik kan niet komen want ik ben ziek. Kan ik vrijdag komen? Groetjes'
    })
  }));
  assert.equal(ok.status,200);
  const res=await ok.json();
  assert.equal(res.grade.verdict,'almost');
  assert.equal(res.grade.checks.length,3);
  assert.equal(res.grade.checks[0].check,'说明不能去的原因');
  assert.equal(res.grade.checks[0].met,true);
  assert.equal(res.grade.checks[2].met,false);
  assert.equal(res.grade.corrections.length,1);
  assert.match(res.grade.rewrite,/morgen kan ik/);

  assert.equal((await ask('track','POST',{event:'a2_ai_grade'},undefined)).status,200);

  mock.db.prepare('UPDATE delft_ai_quota SET hits=20 WHERE id=?').run(`${today}:global`);
  const capped=await aiHandler(new Request('https://example.test/api/delft-ai',{
    method:'POST',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${jwt('charlie')}`},
    body:JSON.stringify({
      mode:'a2_write',
      prompt:'Schrijf een e-mail aan je docent.',
      checks:['说明原因'],
      answer:'Ik ben ziek.'
    })
  }));
  assert.equal(capped.status,429);

  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_DAILY_LIMIT;
  mock.mockExternal(null);
});

test('admin console tracks channel attribution, enforces admin-only moderation, and bans abusive users across login and writes',async()=>{
  process.env.ADMIN_NOTIFY_EMAIL='alice@tudelft.nl';
  mock.db.prepare('INSERT OR REPLACE INTO users(id,verified_email,email_verified) VALUES(?,?,1)').run('alice','alice@tudelft.nl');
  mock.db.prepare('INSERT OR REPLACE INTO users(id,verified_email,email_verified) VALUES(?,?,1)').run('spammer','spam@bad.test');

  // Non-admin cannot view adminOverview or moderate
  assert.equal((await ask('mine','GET',undefined,'spammer')).data.isAdmin,false);
  assert.equal((await ask('adminOverview','GET',undefined,'spammer')).status,403);
  assert.equal((await ask('adminModerate','POST',{op:'resolveReport',reportId:'x'},'spammer')).status,403);

  // Admin gets isAdmin=true and sees channel attribution + reports
  assert.equal((await ask('mine','GET',undefined,'alice')).data.isAdmin,true);
  assert.equal((await ask('track','POST',{event:'page_view',source:'xhs_a2'},undefined)).status,200);
  assert.equal((await ask('track','POST',{event:'news_read',source:'xhs_a2'},undefined)).status,200);

  const spamListing=await ask('createListing','POST',draft({title:'低价代购广告',seller:'广告号'}),'spammer');
  assert.equal(spamListing.status,200);
  const spamId=spamListing.data.id;
  assert.equal((await ask('reportContent','POST',{targetType:'listing',targetId:spamId,reason:'虚假或违禁商品',detail:'明显引流广告'},'alice')).status,200);

  const overview=(await ask('adminOverview','GET',undefined,'alice')).data;
  assert.ok(overview.sources.some(s=>s.source==='xhs_a2' && s.event==='news_read' && s.hits>=1));
  const rep=overview.reports.find(r=>r.targetId===spamId);
  assert.ok(rep && rep.status==='open' && rep.targetOwnerId==='spammer');

  // Admin bans spammer -> removes spam listing and blocks future writes & OTP verification
  assert.equal((await ask('adminModerate','POST',{op:'banUser',userId:'spammer',reason:'广告刷屏'},'alice')).status,200);
  assert.equal((await ask('listing','GET',undefined,undefined,{id:spamId})).status,404);
  assert.equal((await ask('createListing','POST',draft({title:'再发一条'}),'spammer')).status,403);

  // Banned email also blocked at OTP verification
  const futureIso=new Date(Date.now()+600000).toISOString();
  mock.db.prepare('INSERT OR REPLACE INTO verification_codes(email,code,expires_at,created_at,attempts) VALUES(?,?,?,?,0)').run('spam@bad.test','123456',futureIso,new Date().toISOString());
  const blockedLogin=await verifyAuthHandler(new Request('https://example.test/api/verify-auth-code',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'spam@bad.test',code:'123456'})
  }));
  assert.equal(blockedLogin.status,403);

  // Admin can unban cleanly
  assert.equal((await ask('adminModerate','POST',{op:'unbanUser',userId:'spammer'},'alice')).status,200);
  assert.equal((await ask('createListing','POST',draft({title:'解封后正常发布'}),'spammer')).status,200);

  delete process.env.ADMIN_NOTIFY_EMAIL;
});

test('daily Dutch news serves starter fallback initially and cron securely ingests RSS + Gemini graded summaries',async()=>{
  const {default: cronHandler} = await import('../api/daily-news-cron.js');
  mock.db.prepare('DELETE FROM delft_daily_news').run();

  // Public dailyNews returns starter edition (6 briefs) before first cron run
  const starter=(await ask('dailyNews')).data;
  assert.equal(starter.editions.length,1);
  assert.equal(starter.editions[0].isStarter,true);
  assert.equal(starter.editions[0].items.length,6);
  for (const item of starter.editions[0].items) {
    for (const v of item.vocab) {
      assert.ok(item.bodyNl.toLowerCase().includes((v.match || v.nl).toLowerCase()), `vocab match missing in ${item.id}: ${v.match}`);
    }
  }

  // Cron requires CRON_SECRET Bearer token
  process.env.CRON_SECRET='super-cron-secret';
  process.env.GEMINI_API_KEY='test-gemini-key';
  const unauthCron=await cronHandler(new Request('https://example.test/api/daily-news-cron'));
  assert.equal(unauthCron.status,401);

  const freshDate = new Date(Date.now() - 2 * 3600 * 1000).toUTCString();
  const staleDate = new Date(Date.now() - 96 * 3600 * 1000).toUTCString();
  const sampleRss=`<?xml version="1.0" encoding="UTF-8"?><rss><channel>
    <item><title>Oud nieuws van vier dagen geleden</title><link>https://nos.nl/artikel/0000-old</link><pubDate>${staleDate}</pubDate><description>Oud bericht.</description></item>
    <item><title><![CDATA[NS past dienstregeling in december aan]]></title><link>https://nos.nl/artikel/1001-ns-dienstregeling</link><pubDate>${freshDate}</pubDate><description>Vanaf december rijden er extra treinen tussen Delft en Rotterdam.</description></item>
    <item><title>Nieuwe regels voor huurtoeslag vanaf volgend jaar</title><link>https://www.rijksoverheid.nl/actueel/nieuws/huurtoeslag</link><pubDate>${freshDate}</pubDate><description>Meer huurders kunnen volgend jaar huurtoeslag aanvragen.</description></item>
    <item><title>Gemeente plaatst extra fietsenrekken bij station</title><link>https://nos.nl/artikel/1003-fietsenrekken</link><pubDate>${freshDate}</pubDate><description>Meer plek voor fietsen bij het centrum.</description></item>
    <item><title>Supermarkten verkopen meer plantaardige producten</title><link>https://www.nu.nl/economie/1004-supermarkten</link><pubDate>${freshDate}</pubDate><description>Klanten kiezen vaker voor groente en bonen.</description></item>
    <item><title>Universiteiten starten nieuw programma voor taalonderwijs</title><link>https://nos.nl/artikel/1005-taalonderwijs</link><pubDate>${freshDate}</pubDate><description>Studenten krijgen extra les in de avond.</description></item>
    <item><title>KNMI verwacht zachte temperaturen dit weekend</title><link>https://www.nu.nl/algemeen/1006-weer-weekend</link><pubDate>${freshDate}</pubDate><description>Het blijft droog met af en toe zon.</description></item>
  </channel></rss>`;

  const makeGeminiItem = (idx, titleNl, titleZh) => ({
    candidateIndex: idx,
    category: idx % 2 === 0 ? '交通出行' : '政策与生活',
    level: idx % 2 === 0 ? 'A2+' : 'B1',
    titleNl,
    titleZh,
    bodyNl: 'Vanaf december laat de NS extra treinen rijden tussen Delft en Rotterdam. Voor studenten en forenzen wordt reizen in de spits daardoor makkelijker. Kijk voor vertrek in de reisplanner voor de nieuwe vertrektijden.',
    bodyZh: '从 12 月起，荷兰铁路 NS 将在 Delft 和鹿特丹之间加开列车。学生和通勤族在高峰期出行会更加轻松。出发前请查看行程规划确认最新发车时间。',
    summaryZh: 'NS 将从 12 月起在 Delft 与鹿特丹之间增加列车班次，缓解高峰期通勤压力。',
    vocab: [
      { nl: 'de spits', match: 'spits', zh: '高峰时段', note: '早晚通勤高峰' },
      { nl: 'de forens', match: 'forenzen', zh: '通勤族', note: '复数 forenzen' }
    ],
    question: {
      promptNl: 'Waar rijden vanaf december extra treinen?',
      options: ['Tussen Delft en Rotterdam', 'Alleen in Groningen', 'Alleen op zondag'],
      answer: 0,
      whyZh: '首句说明增开区间为 Delft 到 Rotterdam。'
    }
  });

  let geminiCalls = 0;
  mock.mockExternal(async(url)=>{
    if(url.startsWith('https://feeds.') || url.startsWith('https://www.nu.nl/')){
      return new Response(sampleRss,{status:200,headers:{'Content-Type':'application/xml'}});
    }
    if(url.startsWith('https://generativelanguage.googleapis.com/')){
      geminiCalls++;
      return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({
        items:[
          makeGeminiItem(0, 'Extra treinen tussen Delft en Rotterdam', 'Delft 至鹿特丹 12 月起增开班次'),
          makeGeminiItem(1, 'Nieuwe regels voor huurtoeslag', '租房补贴明年起放宽门槛'),
          makeGeminiItem(2, 'Extra fietsenrekken bij station', '火车站旁新增自行车停放位'),
          makeGeminiItem(3, 'Meer plantaardige producten in winkels', '荷兰超市植物基食品销量增长'),
          makeGeminiItem(4, 'Nieuw programma voor taalonderwijs', '高校推出晚间荷语支持课程'),
          makeGeminiItem(5, 'Zacht en droog weer dit weekend', '本周末荷兰迎温和干爽天气'),
        ]
      })}]}}]});
    }
    throw new Error('Unexpected URL '+url);
  });

  const okCron=await cronHandler(new Request('https://example.test/api/daily-news-cron',{
    headers:{Authorization:'Bearer super-cron-secret'}
  }));
  assert.equal(okCron.status,200);
  const cronData=await okCron.json();
  assert.equal(cronData.ok,true);
  assert.equal(cronData.count,6);

  const live=(await ask('dailyNews')).data;
  assert.equal(live.editions[0].isStarter,false);
  assert.equal(live.editions[0].items.length,6);
  assert.equal(live.editions[0].items[0].sourceUrl,'https://www.rijksoverheid.nl/actueel/nieuws/huurtoeslag');
  assert.ok(live.editions[0].items.some(it=>it.sourceUrl==='https://nos.nl/artikel/1001-ns-dienstregeling'));
  assert.equal(live.editions[0].items[0].level,'A2+');
  assert.match(live.editions[0].items[0].bodyZh,/12 月起/);
  assert.equal(live.editions[0].items[0].vocab[1].match,'forenzen');
  assert.ok(live.editions[0].items[0].publishedAt);
  assert.equal(geminiCalls,1);

  // Verify on-demand auto-refresh when today's row is missing and GEMINI_API_KEY is set
  mock.db.prepare('DELETE FROM delft_daily_news').run();
  mock.db.prepare('DELETE FROM delft_notify_log').run();
  const autoRefreshed=(await ask('dailyNews')).data;
  assert.equal(autoRefreshed.editions[0].isStarter,false);
  assert.equal(autoRefreshed.editions[0].items.length,6);
  assert.equal(autoRefreshed.editions[0].items[0].sourceUrl,'https://www.rijksoverheid.nl/actueel/nieuws/huurtoeslag');
  assert.equal(geminiCalls,2);

  delete process.env.CRON_SECRET;
  delete process.env.GEMINI_API_KEY;
  mock.mockExternal(null);
});

test('universal engagement supports guest likes, profile-tagged comments/replies, A2 notes ranking, and quiz stats',async()=>{
  // Ensure test users exist in users table
  mock.db.prepare("INSERT OR IGNORE INTO users(id,verified_email,email_verified) VALUES('eng_u1','u1@tudelft.nl',1)").run();
  mock.db.prepare("INSERT OR IGNORE INTO users(id,verified_email,email_verified) VALUES('eng_u2','u2@uva.nl',1)").run();

  // Guest can toggle news like and city_event want without login
  const gLike=await ask('toggleReaction','POST',{targetType:'news',targetId:'starter-ns-spits',kind:'like',clientId:'guest_client_001'});
  assert.equal(gLike.status,200);
  assert.equal(gLike.data.active,true);
  assert.equal(gLike.data.count,1);

  const gWant=await ask('toggleReaction','POST',{targetType:'city_event',targetId:'delft-market-1',kind:'want',clientId:'guest_client_001'});
  assert.equal(gWant.status,200);
  assert.equal(gWant.data.count,1);

  // Batch engagement lookup reflects guest's own active reaction
  const batch=await ask('engagement','GET',undefined,undefined,{type:'news',ids:'starter-ns-spits,starter-huurtoeslag',clientId:'guest_client_001'});
  assert.equal(batch.status,200);
  assert.equal(batch.data.counts['starter-ns-spits'].reactions.like,1);
  assert.deepEqual(batch.data.counts['starter-ns-spits'].mine,['like']);

  // Profile nickname & city update applies to posted comments
  const prof=await ask('updateProfile','POST',{nickname:'代村小荷',homeCity:'delft'},'eng_u1');
  assert.equal(prof.status,200);
  assert.equal(prof.data.profile.nickname,'代村小荷');
  assert.equal(prof.data.profile.homeCityLabel,'Delft');

  // Guests cannot post comments; logged-in users can comment and reply
  const guestComment=await ask('postComment','POST',{targetType:'news',targetId:'starter-ns-spits',content:'测试匿名评论'});
  assert.equal(guestComment.status,401);

  const c1=await ask('postComment','POST',{targetType:'news',targetId:'starter-ns-spits',content:'Dal Voordeel 周末超划算！'},'eng_u1');
  assert.equal(c1.status,201);
  assert.equal(c1.data.comment.authorName,'代村小荷');
  assert.equal(c1.data.comment.authorCity,'Delft');

  const c2=await ask('postComment','POST',{targetType:'news',targetId:'starter-ns-spits',content:'同感，坐一次阿姆斯特丹就回本了',replyToId:c1.data.comment.id},'eng_u2');
  assert.equal(c2.status,201);
  assert.equal(c2.data.comment.replyToName,'代村小荷');

  // Mine interactions surfaces reply for eng_u1
  const mine1=await ask('mine','GET',undefined,'eng_u1');
  assert.equal(mine1.status,200);
  assert.equal(mine1.data.profile.nickname,'代村小荷');
  assert.ok(mine1.data.interactions.some(x=>x.id===c2.data.comment.id&&x.isReply===true));

  // A2 notes sort by likes DESC
  const n1=await ask('postComment','POST',{targetType:'a2_note',targetId:'knm-p-1',content:'笔记一：记住关键词'},'eng_u1');
  const n2=await ask('postComment','POST',{targetType:'a2_note',targetId:'knm-p-1',content:'笔记二：更好记的口诀'},'eng_u2');
  await ask('toggleReaction','POST',{targetType:'comment',targetId:n2.data.comment.id,kind:'like',clientId:'guest_client_001'});
  const notes=(await ask('comments','GET',undefined,undefined,{type:'a2_note',targetId:'knm-p-1',clientId:'guest_client_001'})).data.comments;
  assert.equal(notes[0].id,n2.data.comment.id);
  assert.equal(notes[0].likes,1);
  assert.equal(notes[0].liked,true);

  // Quiz stats aggregate anonymously
  await ask('recordQuizStat','POST',{quizType:'a2_q',itemId:'read-p-1',isCorrect:true,choice:0,clientId:'guest_stat_001'});
  await ask('recordQuizStat','POST',{quizType:'a2_q',itemId:'read-p-1',isCorrect:true,choice:0,clientId:'guest_stat_002'});
  const s3=await ask('recordQuizStat','POST',{quizType:'a2_q',itemId:'read-p-1',isCorrect:false,choice:2,clientId:'guest_stat_003'});
  assert.equal(s3.status,200);
  assert.equal(s3.data.stat.total,3);
  assert.equal(s3.data.stat.correctPct,67);
  assert.equal(s3.data.stat.topWrongChoice,2);

  // Author can delete own comment; others cannot
  assert.equal((await ask('deleteComment','POST',{commentId:c1.data.comment.id},'eng_u2')).status,403);
  assert.equal((await ask('deleteComment','POST',{commentId:c1.data.comment.id},'eng_u1')).status,200);
});

test('public Q&A, buyer deal confirmation trust count, and comment moderation work end-to-end',async()=>{
  mock.db.prepare("INSERT OR IGNORE INTO users(id,verified_email,email_verified) VALUES('seller_eng','seller_eng@tudelft.nl',1)").run();
  mock.db.prepare("INSERT OR IGNORE INTO users(id,verified_email,email_verified) VALUES('buyer_eng','buyer_eng@tudelft.nl',1)").run();
  mock.db.prepare("INSERT OR IGNORE INTO users(id,verified_email,email_verified) VALUES('other_eng','other_eng@tudelft.nl',1)").run();

  const created=await ask('createListing','POST',draft({seller:'靠谱卖家',city:'delft'}),'seller_eng');
  const lid=created.data.id;

  // Public Q&A on listing marks seller replies with isHost: true
  const q1=await ask('postComment','POST',{targetType:'listing_q',targetId:lid,content:'周末火车站可以面交吗？'},'buyer_eng');
  assert.equal(q1.status,201);
  assert.equal(q1.data.comment.isHost,false);
  const a1=await ask('postComment','POST',{targetType:'listing_q',targetId:lid,content:'可以的，周六下午有空',replyToId:q1.data.comment.id},'seller_eng');
  assert.equal(a1.status,201);
  assert.equal(a1.data.comment.isHost,true);

  // Buyer who has not messaged yet cannot confirm deal; after DM can confirm once
  assert.equal((await ask('confirmDeal','POST',{listingId:lid},'other_eng')).status,403);
  assert.equal((await ask('sendMessage','POST',{listingId:lid,content:'我想买这张书桌'},'buyer_eng')).status,200);
  const conf=await ask('confirmDeal','POST',{listingId:lid},'buyer_eng');
  assert.equal(conf.status,200);
  assert.equal(conf.data.dealCount,1);
  // Second confirmation is idempotent (no double counting)
  const conf2=await ask('confirmDeal','POST',{listingId:lid},'buyer_eng');
  assert.equal(conf2.data.dealCount,1);

  const detail=(await ask('listing','GET',undefined,undefined,{id:lid})).data.listing;
  assert.equal(detail.sellerDealCount,1);

  // Report comment + GDPR export includes comments
  const rep=await ask('reportContent','POST',{targetType:'comment',targetId:q1.data.comment.id,reason:'骚扰或不当言论',detail:'测试举报'},'other_eng');
  assert.equal(rep.status,200);

  const exp=(await ask('exportMyData','GET',undefined,'buyer_eng')).data;
  assert.ok(Array.isArray(exp.comments) && exp.comments.some(c=>c.id===q1.data.comment.id));
});

test('daily news rejects fragmentary literal-translation headlines and falls back from flash to flash-lite',async()=>{
  const { sanitizeNewsItems, generateDailyNews } = await import('../api/_daily-news.js');
  const baseBody = 'Steeds meer gemeenten in Nederland openen een lokaal informatiepunt waar bewoners gratis hulp krijgen bij digitale overheidszaken en DigiD.';
  const makeEntry = (idx, titleZh) => ({
    candidateIndex: idx,
    category: '政策与生活',
    level: 'A2+',
    titleNl: 'Gemeenten openen meer hulpbalies voor digitale zaken',
    titleZh,
    bodyNl: baseBody,
    bodyZh: '越来越多荷兰市政厅开设本地服务点，免费协助居民办理线上政务和 DigiD。',
    summaryZh: '荷兰多地增设免费线下数字帮扶点，帮助居民解决 DigiD 与线上政务难题。',
    vocab: [
      { nl: 'de gemeente', match: 'gemeenten', zh: '市政厅', note: '办理落户等事务' },
      { nl: 'gratis', match: 'gratis', zh: '免费的', note: '高频生活词' },
    ],
    question: {
      promptNl: 'Waarbij krijgen bewoners hulp?',
      options: ['Bij digitale overheidszaken', 'Bij het kopen van een fiets', 'Bij het koken'],
      answer: 0,
      whyZh: '原文写明协助办理 digitale overheidszaken。',
    },
  });
  const cands = [
    { sourceName: 'Rijksoverheid', link: 'https://www.rijksoverheid.nl/a' },
    { sourceName: 'NOS Nieuws', link: 'https://nos.nl/b' },
    { sourceName: 'NU.nl', link: 'https://www.nu.nl/c' },
  ];
  const filtered = sanitizeNewsItems([
    makeEntry(0, '数字帮助，支持点'),
    makeEntry(1, '新规定'),
    makeEntry(2, '荷兰多地增设线下数字帮扶点，免费助居民办线上政务'),
  ], cands, '2026-11-29');
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].titleZh, '荷兰多地增设线下数字帮扶点，免费助居民办线上政务');

  // Verify flash -> flash-lite fallback and low-signal RSS stub filtering
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  mock.db.prepare('DELETE FROM delft_daily_news').run();
  const freshDate = new Date(Date.now() - 3600 * 1000).toUTCString();
  const rss = `<?xml version="1.0" encoding="UTF-8"?><rss><channel>
    <item><title>Digitale hulp</title><link>https://www.rijksoverheid.nl/stub</link><pubDate>${freshDate}</pubDate><description>Kort.</description></item>
    <item><title>NOS Journaal van 20.00 uur</title><link>https://nos.nl/video-stub</link><pubDate>${freshDate}</pubDate><description>Kijk terug naar het laatste journaal van vandaag op tv.</description></item>
    <item><title>NS zet komend weekend extra bussen in rond Delft</title><link>https://nos.nl/real-1</link><pubDate>${freshDate}</pubDate><description>Door werkzaamheden aan het spoor rijden er bussen tussen Delft en Schiedam.</description></item>
    <item><title>Gemeenten openen extra hulpbalies voor digitale overheidszaken</title><link>https://www.rijksoverheid.nl/real-2</link><pubDate>${freshDate}</pubDate><description>Bewoners kunnen zonder afspraak langs bij de bibliotheek voor hulp met DigiD en toeslagen.</description></item>
  </channel></rss>`;
  const modelsCalled = [];
  const res = await generateDailyNews({
    force: true,
    fetchFn: async (u, init) => {
      const s = String(u);
      if (s.includes('generativelanguage.googleapis.com')) {
        const reqBody = JSON.parse(String(init?.body || '{}'));
        if (s.includes('gemini-3.5-flash-lite:')) {
          modelsCalled.push('3.5-flash-lite');
          assert.equal('temperature' in (reqBody.generationConfig || {}), false);
          assert.equal('thinkingConfig' in (reqBody.generationConfig || {}), false);
          return new Response('overloaded', { status: 503 });
        }
        modelsCalled.push('2.5-flash-lite');
        return Response.json({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  items: [
                    makeEntry(0, '本周末 Delft 铁路施工，NS 将安排接驳巴士替代'),
                    makeEntry(1, '荷兰多地增设线下数字帮扶点，免费助居民办线上政务'),
                  ],
                }),
              }],
            },
          }],
        });
      }
      return new Response(rss, { status: 200, headers: { 'Content-Type': 'application/xml' } });
    },
  });
  assert.deepEqual(modelsCalled, ['3.5-flash-lite', '2.5-flash-lite']);
  assert.equal(res.count, 2);
  assert.equal(res.items[0].sourceUrl, 'https://nos.nl/real-1');
  assert.equal(res.items[1].sourceUrl, 'https://www.rijksoverheid.nl/real-2');
  delete process.env.GEMINI_API_KEY;
});

test('daily survival pulse bank has 30 editions x 3 tiers (270 questions), 120 native MP3 clips, and tier-scoped pulseStats',async()=>{
  const { existsSync, statSync } = await import('node:fs');
  const path = await import('node:path');
  const { DAILY_PULSE_BANK, PULSE_TIERS, pulseEditionForDay, recentPulseDays, pulseClipIdFor } = await import('../delft/daily-pulse-bank.js');

  assert.equal(DAILY_PULSE_BANK.length, 30);
  const audioDir = path.resolve(process.cwd(), 'delft/pulse-audio');
  const seenIds = new Set();
  const seenPrompts = new Set();
  const ansDist = [0, 0, 0];
  let totalQuestions = 0;

  for (let i = 0; i < 30; i++) {
    const dayStr = new Date(Date.UTC(2026, 10, 29 + i, 12)).toISOString().slice(0, 10);
    const ed = pulseEditionForDay(dayStr);
    assert.ok(!seenIds.has(ed.id), `duplicate pulse id ${ed.id}`);
    seenIds.add(ed.id);
    assert.ok(ed.phrase.nl && ed.phrase.zh && ed.phrase.replyNl && ed.phrase.tipZh);
    const phraseFile = path.join(audioDir, `${ed.id}-phrase.mp3`);
    assert.ok(existsSync(phraseFile) && statSync(phraseFile).size > 2000, `missing/empty phrase MP3: ${phraseFile}`);

    for (const tier of PULSE_TIERS) {
      const qs = ed.tiers[tier];
      assert.equal(qs.length, 3, `${ed.id}:${tier} should have 3 questions`);
      assert.equal(qs[0].kind, 'listen');
      assert.equal(qs[1].kind, 'sign');
      assert.equal(qs[2].kind, 'culture');
      const expectedClip = pulseClipIdFor(ed.id, tier);
      assert.equal(qs[0].clip, expectedClip);
      const q1File = path.join(audioDir, `${expectedClip}.mp3`);
      assert.ok(existsSync(q1File) && statSync(q1File).size > 2000, `missing/empty Q1 MP3: ${q1File}`);

      for (const q of qs) {
        assert.equal(q.options.length, 3);
        assert.ok(q.answer >= 0 && q.answer <= 2);
        assert.ok(q.whyZh && q.promptZh);
        assert.ok(!seenPrompts.has(q.promptZh), `duplicate prompt: ${q.promptZh}`);
        seenPrompts.add(q.promptZh);
        ansDist[q.answer]++;
        totalQuestions++;
      }
    }
  }
  assert.equal(totalQuestions, 270);
  assert.deepEqual(ansDist, [90, 90, 90]);
  const dayEd = pulseEditionForDay('2026-11-29');
  assert.equal(dayEd.issueLabel, '#001');
  assert.equal(recentPulseDays(7, new Date('2026-11-29T12:00:00Z')).length, 7);

  // Test tier-scoped pulseStats, learned reaction, and daily comment endpoint
  mock.db.prepare("INSERT OR IGNORE INTO users(id,verified_email,email_verified,nickname,home_city) VALUES('pulse_u1','p1@tudelft.nl',1,'小荷','delft')").run();
  const day = '2026-11-29';
  const tierKey = `${day}:medium`;
  for (let i = 0; i < 4; i++) {
    const cid = `pulse_guest_${i}_12345`;
    await ask('recordQuizStat', 'POST', { quizType: 'pulse_q', itemId: `${day}-medium-q3`, isCorrect: i === 0, choice: i === 0 ? 1 : 0, clientId: cid });
    await ask('recordQuizStat', 'POST', { quizType: 'pulse_score', itemId: tierKey, isCorrect: i === 0, choice: i === 0 ? 3 : 1, clientId: cid });
  }
  const st = (await ask('pulseStats', 'GET', undefined, undefined, { day: tierKey, qIds: `${day}-medium-q1,${day}-medium-q2,${day}-medium-q3` })).data;
  assert.equal(st.totalPlayers, 4);
  assert.deepEqual(st.scoreDist, [0, 3, 0, 1]);
  assert.equal(st.questionStats[`${day}-medium-q3`].correctPct, 25);

  const learned = await ask('toggleReaction', 'POST', { targetType: 'pulse', targetId: day, kind: 'learned', clientId: 'pulse_guest_9_12345' });
  assert.equal(learned.status, 200);
  assert.equal(learned.data.count, 1);

  const cm = await ask('postComment', 'POST', { targetType: 'pulse', targetId: day, content: '困难档的 BKR 手机分期冷知识救大命！' }, 'pulse_u1');
  assert.equal(cm.status, 201);
});

test('nlStatus returns daily ECB EUR/CNY rate, delta, city weather sky mood, and falls back to ECB XML', async () => {
  const { resetNlStatusCacheForTests, wmoWeatherInfo } = await import('../api/_nl-status.js');
  resetNlStatusCacheForTests();

  assert.equal(wmoWeatherInfo(0, true).sky, 'sunny');
  assert.equal(wmoWeatherInfo(61, true).sky, 'rain');
  assert.equal(wmoWeatherInfo(71, true).sky, 'snow');
  assert.equal(wmoWeatherInfo(0, false).sky, 'night');

  let failFrankfurter = false;
  mock.mockExternal(async url => {
    const s = String(url);
    if (s.startsWith('https://api.frankfurter.dev/')) {
      if (failFrankfurter) return new Response('down', { status: 503 });
      return Response.json({
        base: 'EUR',
        rates: { '2026-11-26': { CNY: 7.3100 }, '2026-11-27': { CNY: 7.2912 } },
      });
    }
    if (s.startsWith('https://www.ecb.europa.eu/')) {
      return new Response(`<gesmes:Envelope><Cube><Cube time='2026-11-28'><Cube currency='CNY' rate='7.2850'/></Cube></Cube></gesmes:Envelope>`, { status: 200 });
    }
    if (s.startsWith('https://api.open-meteo.com/')) {
      return Response.json({
        current: { time: '2026-11-29T15:00', temperature_2m: 9.2, apparent_temperature: 7.1, weather_code: 61, is_day: 1, wind_speed_10m: 22.4 },
        hourly: { time: ['2026-11-29T15:00'], precipitation_probability: [80] },
      });
    }
    throw new Error('Unexpected URL ' + s);
  });

  const res = await ask('nlStatus', 'GET', undefined, undefined, { city: 'delft' });
  assert.equal(res.status, 200);
  assert.equal(res.data.city.id, 'delft');
  assert.equal(res.data.fx.rate, 7.2912);
  assert.equal(res.data.fx.delta, -0.0188);
  assert.equal(res.data.weather.sky, 'rain');
  assert.equal(res.data.weather.rainProb, 80);

  // Verify ECB XML fallback when Frankfurter is unavailable + invalid city defaults to delft
  resetNlStatusCacheForTests();
  failFrankfurter = true;
  const fb = await ask('nlStatus', 'GET', undefined, undefined, { city: 'invalid-city' });
  assert.equal(fb.status, 200);
  assert.equal(fb.data.city.id, 'delft');
  assert.equal(fb.data.fx.rate, 7.285);
  assert.equal(fb.data.fx.date, '2026-11-28');
});

test('Daily Pulse cloud sync merges multi-device tier progress losslessly and computes unified 9-question rank', async () => {
  const { mergePulseStore, pulseTotalRankInfo } = await import('../delft/daily-pulse.js');

  assert.equal(pulseTotalRankInfo(9).title, '今日 9/9 大满贯');
  assert.equal(pulseTotalRankInfo(8).title, '在荷老司机');
  assert.equal(pulseTotalRankInfo(6).title, '在荷稳健派');
  assert.equal(pulseTotalRankInfo(3).title, '荷兰探索者');

  const phone = {
    preferredTier: 'medium',
    days: {
      '2026-11-28': {
        tiers: {
          easy: { answers: [0, 1, 2], results: [true, true, true], score: 3, completed: true },
          medium: { answers: [-1, -1, -1], results: [null, null, null], score: 0, completed: false },
          hard: { answers: [-1, -1, -1], results: [null, null, null], score: 0, completed: false },
        },
        updatedAt: '2026-11-28T10:00:00Z',
      },
      '2026-11-29': {
        tiers: {
          easy: { answers: [1, 0, 2], results: [false, true, true], score: 2, completed: true },
          medium: { answers: [0, -1, -1], results: [true, null, null], score: 1, completed: false },
          hard: { answers: [-1, -1, -1], results: [null, null, null], score: 0, completed: false },
        },
        updatedAt: '2026-11-29T08:00:00Z',
      },
    },
  };
  const laptop = {
    preferredTier: 'hard',
    days: {
      '2026-11-29': {
        tiers: {
          easy: { answers: [-1, -1, -1], results: [null, null, null], score: 0, completed: false },
          medium: { answers: [0, 2, 1], results: [true, true, true], score: 3, completed: true },
          hard: { answers: [2, 1, 0], results: [true, true, true], score: 3, completed: true },
        },
        updatedAt: '2026-11-29T12:00:00Z',
      },
    },
  };

  const merged = mergePulseStore(phone, laptop);
  assert.equal(merged.preferredTier, 'medium');
  assert.equal(merged.days['2026-11-28'].tiers.easy.score, 3);
  assert.equal(merged.days['2026-11-29'].tiers.easy.score, 2);
  assert.equal(merged.days['2026-11-29'].tiers.medium.score, 3);
  assert.equal(merged.days['2026-11-29'].tiers.hard.score, 3);
  assert.equal(merged.days['2026-11-29'].tiers.medium.completed, true);
  assert.equal(merged.days['2026-11-29'].updatedAt, '2026-11-29T12:00:00Z');

  // Verify prep.pulse round-trips cleanly through saveStudyProgress -> studyProgress
  mock.db.prepare("INSERT OR IGNORE INTO users(id,verified_email,email_verified) VALUES('pulse_sync_u','sync@tudelft.nl',1)").run();
  const saved = await ask('saveStudyProgress', 'POST', { study: { completed: [] }, prep: { version: 1, pulse: merged } }, 'pulse_sync_u');
  assert.equal(saved.status, 200);
  const loaded = (await ask('studyProgress', 'GET', undefined, 'pulse_sync_u')).data.progress;
  assert.equal(loaded.prep.pulse.days['2026-11-29'].tiers.hard.score, 3);
  assert.equal(loaded.prep.pulse.days['2026-11-28'].tiers.easy.completed, true);
});

test('daily news RSS extracts official cover thumbnails, filters local accident/crime noise, and ranks nationwide stories first', async () => {
  const { parseRssXml, isLowSignalCandidate, candidateRelevanceScore, sanitizeNewsItems } = await import('../api/_daily-news.js');

  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss><channel>
    <item>
      <title>NS past dienstregeling aan met extra intercity tussen Delft en Schiphol</title>
      <link>https://nos.nl/artikel/9001-ns</link>
      <description>Reizigers krijgen snellere verbindingen in de spits.</description>
      <enclosure url="https://cdn.nos.nl/image/2026/11/29/ns-train.jpg" type="image/jpeg" />
    </item>
    <item>
      <title>Fietser zwaargewond in Tilburg na aanrijding met doorrijder</title>
      <link>https://nos.nl/artikel/9002-accident</link>
      <description>De politie zoekt getuigen na de aanrijding.</description>
      <enclosure url="http://insecure.example/bad.jpg" type="image/jpeg" />
    </item>
    <item>
      <title>Nieuwe aanpak gemeenten voor huurtoeslag en eigen risico</title>
      <link>https://www.nu.nl/economie/9003-huur</link>
      <description>Meer huishoudens krijgen automatisch bericht van de Belastingdienst.</description>
      <media:content url="https://media.nu.nl/m/abc123_wd640.jpg" medium="image" />
    </item>
  </channel></rss>`;

  const parsed = parseRssXml(xml, 'NOS Nieuws');
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].imageUrl, 'https://cdn.nos.nl/image/2026/11/29/ns-train.jpg');
  assert.equal(parsed[1].imageUrl, undefined); // rejects non-HTTPS
  assert.equal(parsed[2].imageUrl, 'https://media.nu.nl/m/abc123_wd640.jpg');

  assert.equal(isLowSignalCandidate(parsed[0]), false);
  assert.equal(isLowSignalCandidate(parsed[1]), true);
  assert.equal(isLowSignalCandidate({ title: 'Steekpartij in winkelstraat, een verdachte aangehouden', description: 'Politie doet onderzoek.' }), true);

  const localScore = candidateRelevanceScore({ title: 'Lokale sporthal in klein dorp krijgt nieuw dak', description: 'Opening volgende maand.' });
  assert.ok(candidateRelevanceScore(parsed[0]) > localScore);
  assert.ok(candidateRelevanceScore(parsed[2]) > localScore);

  const sanitized = sanitizeNewsItems([{
    candidateIndex: 0,
    category: '交通出行',
    level: 'A2+',
    titleNl: 'Extra intercity tussen Delft en Schiphol',
    titleZh: 'NS 加开代尔夫特直达史基浦城际列车',
    bodyNl: 'De NS laat vanaf december extra treinen rijden tussen Delft en Schiphol tijdens de drukke spits.',
    bodyZh: '荷兰铁路 NS 将从 12 月起在高峰期加开代尔夫特直达史基浦机场的列车。',
    summaryZh: '新班次从 12 月起早晚高峰每小时增开两班，直达机场无需换乘。',
    vocab: [
      { nl: 'de spits', match: 'spits', zh: '高峰时段', note: '通勤高峰' },
      { nl: 'de trein', match: 'treinen', zh: '火车', note: '复数 treinen' },
    ],
    question: {
      promptNl: 'Tussen welke plaatsen rijden extra treinen?',
      options: ['Delft en Schiphol', 'Groningen en Maastricht', 'Breda en Tilburg'],
      answer: 0,
      whyZh: '原文写明区间为 Delft en Schiphol。',
    },
  }], parsed, '2026-11-29');
  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].imageUrl, 'https://cdn.nos.nl/image/2026/11/29/ns-train.jpg');
});

test('Amsterdam Canal Tavern real-time PvP enforces hidden hands, bluff resolution, 6-cup licorice roulette and instant rematch', async () => {
  const p1 = 'tv_host_alice';
  const p2 = 'tv_guest_bob';

  // 1. Create room + Join + Add/Remove Bot + Start
  const created = await ask('tavernCreate', 'POST', { pid: p1, name: '小明' });
  assert.equal(created.status, 200);
  const code = created.data.room.code;
  assert.match(code, /^[A-Z0-9]{4}$/);
  assert.equal(created.data.room.phase, 'lobby');
  assert.equal(created.data.room.isHost, true);

  const joined = await ask('tavernJoin', 'POST', { code, pid: p2, name: '小红' });
  assert.equal(joined.status, 200);
  assert.equal(joined.data.room.players.length, 2);

  const withBot = await ask('tavernAddBot', 'POST', { code, pid: p1 });
  assert.equal(withBot.data.room.players.length, 3);
  const botId = withBot.data.room.players.find(p => p.isBot).id;
  const noBot = await ask('tavernRemoveBot', 'POST', { code, pid: p1, botId });
  assert.equal(noBot.data.room.players.length, 2);

  const started = await ask('tavernStart', 'POST', { code, pid: p1 });
  assert.equal(started.status, 200);
  let room = started.data.room;
  assert.equal(room.phase, 'playing');
  assert.equal(room.myHand.length, 5);

  // 2. Anti-cheat check: neither player ever receives opponent's hand or hidden roulette bullet
  for (const pl of room.players) {
    assert.equal(pl.hand, undefined);
    assert.equal(pl.bullet, undefined);
  }

  // 3. Emote taunt works in real time
  const emoted = await ask('tavernEmote', 'POST', { code, pid: p1, emoteId: 'lekker' });
  assert.equal(emoted.status, 200);
  assert.equal(emoted.data.room.players.find(p => p.id === p1).emote.text, '这波很 Lekker');

  // 4. Play rounds until one player hits Black Licorice and game finishes
  let safety = 0;
  while (room.phase !== 'finished' && safety++ < 25) {
    if (room.phase === 'playing') {
      const actor = room.activePlayerId;
      const played = await ask('tavernPlay', 'POST', { code, pid: actor, indices: [0] });
      assert.equal(played.status, 200);
      room = played.data.room;
      // Face-down played cards MUST remain hidden while phase === 'playing'
      assert.equal(room.lastPlay.cards, undefined);

      // Next player immediately challenges LIAR!
      const challenger = room.activePlayerId;
      const called = await ask('tavernCallLiar', 'POST', { code, pid: challenger });
      assert.equal(called.status, 200);
      room = called.data.room;
      assert.equal(room.phase, 'reveal');
      assert.equal(room.reveal.cards.length, 1);
      const expectedLiar = room.reveal.cards.some(c => c !== room.targetCard && c !== 'crown');
      assert.equal(room.reveal.wasLiar, expectedLiar);
    }
    if (room.phase === 'reveal') {
      const step = await ask('tavernNext', 'POST', { code, pid: p1 });
      assert.equal(step.status, 200);
      room = step.data.room;
      assert.equal(room.phase, 'penalty');
    }
    if (room.phase === 'penalty') {
      const loserId = room.penalty.playerId;
      const drank = await ask('tavernDrink', 'POST', { code, pid: loserId });
      assert.equal(drank.status, 200);
      room = drank.data.room;
    }
    if (room.phase === 'round_end') {
      const nextR = await ask('tavernNext', 'POST', { code, pid: p1 });
      assert.equal(nextR.status, 200);
      room = nextR.data.room;
    }
  }

  assert.equal(room.phase, 'finished');
  assert.ok(room.winnerId === p1 || room.winnerId === p2);
  const winner = room.players.find(p => p.id === room.winnerId);
  assert.equal(winner.alive, true);
  assert.equal(winner.wins, 1);

  // 5. Polling with matching version returns compact unchanged response
  const pollSame = await ask('tavernRoom', 'GET', undefined, undefined, { code, pid: p1, v: String(room.version) });
  assert.equal(pollSame.data.unchanged, true);

  // 6. Instant rematch in same room resets alive & cups while preserving cumulative wins
  const rematch = await ask('tavernRematch', 'POST', { code, pid: p2 });
  assert.equal(rematch.status, 200);
  assert.equal(rematch.data.room.phase, 'playing');
  assert.equal(rematch.data.room.round, 1);
  assert.ok(rematch.data.room.players.every(p => p.alive && p.pulled === 0));
  assert.equal(rematch.data.room.players.find(p => p.id === winner.id).wins, 1);
});

test('AI Dutch roleplay validates scenario, supports mixed Chinese-Dutch rescue, restrained coaching, and enforces quotas', async () => {
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  process.env.GEMINI_DAILY_LIMIT = '30';
  const today = new Date().toISOString().slice(0, 10);
  mock.db.prepare('DELETE FROM delft_ai_quota').run();

  const unauth = await aiHandler(new Request('https://example.test/api/delft-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'dutch_roleplay', scenarioId: 'huisarts_appt', userMessage: 'Hoi' }),
  }));
  assert.equal(unauth.status, 401);

  const badScenario = await aiHandler(new Request('https://example.test/api/delft-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt('alice')}` },
    body: JSON.stringify({ mode: 'dutch_roleplay', scenarioId: 'unknown_scene', userMessage: 'Hoi' }),
  }));
  assert.equal(badScenario.status, 400);

  const emptyMsg = await aiHandler(new Request('https://example.test/api/delft-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt('alice')}` },
    body: JSON.stringify({ mode: 'dutch_roleplay', scenarioId: 'huisarts_appt', userMessage: '   ' }),
  }));
  assert.equal(emptyMsg.status, 400);

  mock.mockExternal(async url => {
    if (url.startsWith('https://generativelanguage.googleapis.com/')) {
      return Response.json({
        candidates: [{
          content: {
            parts: [{
              text: JSON.stringify({
                understoodUserNl: 'Goedemorgen, ik wil graag een afspraak maken. Ik hoest al drie dagen.',
                wasMixedChinese: true,
                npcReply: {
                  nl: 'Goedemorgen! Vervelend dat u al drie dagen hoest. Wat is uw geboortedatum?',
                  spokenNl: 'Goeiemorgen! Vervelend zeg, al drie dagen. Mag \'k uw geboortedatum?',
                  zh: '早上好！咳嗽三天真难受。请问您的出生日期是？',
                },
                newlyCompletedGoalIds: ['symptom', 'fake_goal'],
                allGoalsDone: false,
                coaching: {
                  needed: true,
                  severity: 'fix',
                  original: 'Ik wil afspraak maak',
                  better: 'Ik wil een afspraak maken',
                  reasonZh: 'wil 后面接动词原形 maken，且加 een',
                  weakSpotTag: '动词变位',
                },
                nativeUpgrade: {
                  nl: 'Goeiemorgen, ik hoest al drie dagen. Zou ik misschien morgen even kunnen langskomen?',
                  noteZh: '加上 misschien 和 even 听起来更礼貌柔和。',
                },
                nextHints: [
                  {
                    intent: '报出生日期并问明天有没有号',
                    starter: 'Mijn geboortedatum is 12 mei 1998. Kan ik morgen komen?',
                    keywords: [{ nl: 'geboortedatum', zh: '出生日期', phon: '赫博尔特达图姆' }],
                  },
                ],
                closingSummary: null,
              }),
            }],
          },
        }],
      });
    }
    throw new Error('Unexpected URL ' + url);
  });

  const ok = await aiHandler(new Request('https://example.test/api/delft-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt('alice')}` },
    body: JSON.stringify({
      mode: 'dutch_roleplay',
      scenarioId: 'huisarts_appt',
      persona: 'tough',
      level: 'a1',
      history: [{ role: 'npc', text: 'Huisartsenpraktijk, zegt u het maar.' }],
      userMessage: 'Ik wil afspraak maak, 我咳嗽三天了',
      completedGoals: [],
      weakSpots: ['V2 语序'],
    }),
  }));
  assert.equal(ok.status, 200);
  const { turn } = await ok.json();
  assert.equal(turn.wasMixedChinese, true);
  assert.match(turn.understoodUserNl, /drie dagen/);
  assert.deepEqual(turn.completedGoalIds, ['symptom']);
  assert.equal(turn.coaching.needed, true);
  assert.equal(turn.coaching.weakSpotTag, '动词变位');
  assert.equal(turn.nextHints.length, 1);

  assert.equal((await ask('track', 'POST', { event: 'dutch_roleplay' }, undefined)).status, 200);

  mock.db.prepare('UPDATE delft_ai_quota SET hits=30 WHERE id=?').run(`${today}:global`);
  const capped = await aiHandler(new Request('https://example.test/api/delft-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt('bob')}` },
    body: JSON.stringify({ mode: 'dutch_roleplay', scenarioId: 'ah_kassa', userMessage: 'Ja, graag!' }),
  }));
  assert.equal(capped.status, 429);

  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_DAILY_LIMIT;
  mock.mockExternal(null);
});

test('2027 Policy Pulse deduplicates guest-to-account submissions, redacts PII voices, tracks 3.17 vote reminders, and honors GDPR export/delete', async () => {
  mock.db.prepare('DELETE FROM delft_policy_pulse').run();
  mock.db.prepare('DELETE FROM delft_civic_reminders').run();
  mock.db.prepare('INSERT OR REPLACE INTO users(id,verified_email,email_verified) VALUES(?,?,1)').run('voter1', 'voter1@tudelft.nl');

  // Invalid enum is rejected
  const bad = await ask('submitPolicyPulse', 'POST', {
    clientId: 'guest_p27_alpha1',
    status: 'invalid_role',
    city: 'delft',
    ruling: 'post2024',
    stayPlan: 'watch',
    topPriority: 'policy_stability',
  });
  assert.equal(bad.status, 400);

  // Guest submits pulse with accidental email/phone/URL -> redacted cleanly
  const g1 = await ask('submitPolicyPulse', 'POST', {
    clientId: 'guest_p27_alpha1',
    status: 'km',
    city: 'eindhoven',
    ruling: 'post2024',
    incomeBand: '65_90',
    stayPlan: 'watch',
    topPriority: 'policy_stability',
    voiceNote: '希望政策稳定，联系 test@example.com 或 https://spam.test 0612345678',
  });
  assert.equal(g1.status, 200);
  assert.equal(g1.data.total, 1);
  assert.equal(g1.data.byStay.watch, 1);
  assert.equal(g1.data.byCity.eindhoven, 1);
  assert.equal(g1.data.recentVoices.length, 1);
  assert.doesNotMatch(g1.data.recentVoices[0].text, /test@example\.com|https:\/\/spam\.test|0612345678/);

  // Same guest updating answers updates in place without inflating total
  const g1Update = await ask('submitPolicyPulse', 'POST', {
    clientId: 'guest_p27_alpha1',
    status: 'km',
    city: 'eindhoven',
    ruling: 'post2024',
    incomeBand: '90_130',
    stayPlan: 'stay',
    topPriority: 'housing',
    voiceNote: '在荷兰工作四年，希望住房供给与税制更有预期。',
  });
  assert.equal(g1Update.status, 200);
  assert.equal(g1Update.data.total, 1);
  assert.equal(g1Update.data.byStay.stay, 1);
  assert.equal(g1Update.data.byStay.watch, 0);

  // Same device logs in and resubmits -> guest row replaced, total stays 1 (zero double-counting!)
  const signedSubmit = await ask('submitPolicyPulse', 'POST', {
    clientId: 'guest_p27_alpha1',
    status: 'research',
    city: 'delft',
    ruling: 'pre2024',
    incomeBand: 'under45',
    stayPlan: 'stay',
    topPriority: 'talent_edu',
    voiceNote: '理工科国际科研合作对荷兰非常重要。',
  }, 'voter1');
  assert.equal(signedSubmit.status, 200);
  assert.equal(signedSubmit.data.total, 1);
  assert.equal(signedSubmit.data.byCity.delft, 1);
  assert.equal(signedSubmit.data.byCity.eindhoven || 0, 0);

  // Second independent resident submits -> total becomes 2
  const g2 = await ask('submitPolicyPulse', 'POST', {
    clientId: 'guest_p27_beta22',
    status: 'student',
    city: 'amsterdam',
    ruling: 'none',
    stayPlan: 'reconsider',
    topPriority: 'housing',
  });
  assert.equal(g2.status, 200);
  assert.equal(g2.data.total, 2);

  // 3.17 vote reminder requires auth
  assert.equal((await ask('toggleVoteReminder', 'POST', { city: 'delft', status: 'research' })).status, 401);
  const sub = await ask('toggleVoteReminder', 'POST', { city: 'delft', status: 'research' }, 'voter1');
  assert.equal(sub.status, 200);
  assert.equal(sub.data.subscribed, true);
  assert.equal(sub.data.voteReminders, 1);

  // GET policyPulse reflects caller's submission and reminder subscription
  const fetched = await ask('policyPulse', 'GET', undefined, 'voter1', { topic: 'nl-2027' });
  assert.equal(fetched.status, 200);
  assert.equal(fetched.data.total, 2);
  assert.equal(fetched.data.voteReminders, 1);
  assert.equal(fetched.data.hasReminder, true);
  assert.equal(fetched.data.mine?.city, 'delft');

  // GDPR export includes both records; GDPR deleteAccount erases both
  const exp = await ask('exportMyData', 'GET', undefined, 'voter1');
  assert.equal(exp.status, 200);
  assert.equal(exp.data.policyPulse.length, 1);
  assert.equal(exp.data.civicReminders.length, 1);

  assert.equal((await ask('deleteAccount', 'POST', { confirm: 'DELETE' }, 'voter1')).status, 200);
  const afterDel = await ask('policyPulse', 'GET', undefined, undefined, { topic: 'nl-2027' });
  assert.equal(afterDel.data.total, 1);
  assert.equal(afterDel.data.voteReminders, 0);
});

test('Practical guides support helpful reactions, peer experience comments sorted by likes, and funnel events', async () => {
  mock.db.prepare('INSERT OR REPLACE INTO users(id,verified_email,email_verified,nickname,home_city) VALUES(?,?,1,?,?)').run('guide_u1', 'guide1@example.com', 'Delft住户', 'delft');
  mock.db.prepare('INSERT OR REPLACE INTO users(id,verified_email,email_verified,nickname,home_city) VALUES(?,?,1,?,?)').run('guide_u2', 'guide2@example.com', '鹿城房客', 'rotterdam');

  // Toggle helpful reaction on a guide (guest & signed-in)
  const r1 = await ask('toggleReaction', 'POST', { targetType: 'guide', targetId: 'deposit', kind: 'helpful', clientId: 'guest_guide_cid_1' });
  assert.equal(r1.status, 200);
  assert.equal(r1.data.active, true);
  assert.equal(r1.data.count, 1);

  // Invalid reaction kind on guide is rejected
  const badR = await ask('toggleReaction', 'POST', { targetType: 'guide', targetId: 'deposit', kind: 'want', clientId: 'guest_guide_cid_1' });
  assert.equal(badR.status, 400);

  // Post two peer experience comments; like the second one so it floats to top
  const c1 = await ask('postComment', 'POST', {
    targetType: 'guide',
    targetId: 'deposit',
    content: 'Delft 退房等了 18 天，发完荷语催款信 3 天就到账了。',
    targetLabel: '房东拖着不退押金怎么办',
  }, 'guide_u1');
  assert.equal(c1.status, 201);
  assert.ok(c1.data.comment?.id);

  const c2 = await ask('postComment', 'POST', {
    targetType: 'guide',
    targetId: 'deposit',
    content: '退房当天记得把水电表读数和墙面照片打包发给中介邮箱留底。',
    targetLabel: '房东拖着不退押金怎么办',
  }, 'guide_u2');
  assert.equal(c2.status, 201);
  assert.ok(c2.data.comment?.id);

  const likeC2 = await ask('toggleReaction', 'POST', {
    targetType: 'comment',
    targetId: c2.data.comment.id,
    kind: 'like',
  }, 'guide_u1');
  assert.equal(likeC2.status, 200);
  assert.equal(likeC2.data.count, 1);

  const list = await ask('comments', 'GET', undefined, 'guide_u1', { type: 'guide', targetId: 'deposit' });
  assert.equal(list.status, 200);
  assert.equal(list.data.comments.length, 2);
  assert.equal(list.data.comments[0].id, c2.data.comment.id);

  // Batch engagement reflects both helpful count and comment count
  const batch = await ask('engagement', 'GET', undefined, undefined, {
    type: 'guide',
    ids: 'deposit,vso_km',
    clientId: 'guest_guide_cid_1',
  });
  assert.equal(batch.status, 200);
  assert.equal(batch.data.counts.deposit.reactions.helpful, 1);
  assert.equal(batch.data.counts.deposit.comments, 2);
  assert.deepEqual(batch.data.counts.deposit.mine, ['helpful']);

  // Funnel events accept guide_open and guide_copy
  assert.equal((await ask('track', 'POST', { event: 'guide_open' })).status, 200);
  assert.equal((await ask('track', 'POST', { event: 'guide_copy' })).status, 200);
});

