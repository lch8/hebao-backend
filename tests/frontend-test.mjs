import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cityEvents, upcomingCityEvents, filterCommunityBuddies, eventPlace, eventScheduleText, amsterdamInput, amsterdamInstant, cityEventDraft, citySelection, discoveryFilters, weekendLabel} from '../delft/city-events.js';
import {activityCard, activityDetailContent} from '../delft/activity-view.js';
import {posterLayout, makeQr} from '../delft/poster.js';
import {DEFAULT_SITE_ORIGIN, PUBLIC_SITE_URL, resolveSiteOrigin, posterDestination, activityLink, pageFromQuery, pageFromLocation, legalModalFromLocation} from '../delft/site-config.js';
import {mergeStudy, freshStudy, recordTask, completeLesson} from '../delft/dutch-store.js';
import {mergePrep, openPrepLedger} from '../delft/a2-progress.js';
import {resolveShareMeta, renderShareHtml} from '../api/share-page.js';

test('the homepage and clean channel paths route accurately while preserving /delft/ compatibility', () => {
  const page = query => pageFromQuery(new URLSearchParams(query));
  assert.equal(page(''), 'dutch');
  assert.equal(page('utm_source=wechat&source=poster'), 'dutch');
  assert.equal(page('tab=unknown'), 'dutch');
  for (const tab of ['dutch','events','market','mine','sell']) assert.equal(page('tab='+tab), tab);

  assert.equal(pageFromLocation({pathname:'/', search:''}), 'dutch');
  assert.equal(pageFromLocation({pathname:'/events', search:''}), 'events');
  assert.equal(pageFromLocation({pathname:'/market', search:''}), 'market');
  assert.equal(pageFromLocation({pathname:'/dutch-a2', search:''}), 'dutch');
  assert.equal(pageFromLocation({pathname:'/mine', search:'?view=messages'}), 'mine');
  assert.equal(pageFromLocation({pathname:'/sell', search:''}), 'sell');
  assert.equal(pageFromLocation({pathname:'/delft/', search:'?tab=market'}), 'market');
  assert.equal(legalModalFromLocation({pathname:'/privacy', search:''}), 'privacy');
  assert.equal(legalModalFromLocation({pathname:'/terms', search:''}), 'terms');
});

test('the first paint and the primary navigation match the homepage route', () => {
  const html = readFileSync(new URL('../delft/index.html',import.meta.url),'utf8');
  const nav = html.match(/<nav class="tabs"[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual([...nav.matchAll(/data-tab="([^"]+)"/g)].map(match=>match[1]), ['dutch','events','market','mine']);
  const home = pageFromQuery(new URLSearchParams());
  assert.equal(home, 'dutch');
  assert.match(nav,new RegExp('class="tab active" data-tab="'+home+'"[^>]*aria-pressed="true"'));
  assert.deepEqual([...html.matchAll(/<section id="panel-([^"]+)" class="panel active"/g)].map(match=>match[1]),[home]);
});

test('market, official activities, group invitations and event filters can still deep-link past the homepage', () => {
  const page = query => pageFromQuery(new URLSearchParams(query));
  assert.equal(page('item=listing-id&product=bike'), 'market');
  assert.equal(page('tab=dutch&item=listing-id&activity=city-id'), 'market');
  assert.equal(page('activity=city-id'), 'dutch');
  assert.equal(page('event=group-id'), 'events');
  assert.equal(pageFromLocation({pathname:'/events', search:'?city=rotterdam&period=fortnight'}), 'events');
  assert.equal(page('source=community'), 'events');
  assert.equal(page('mode=online'), 'events');
  assert.equal(page('tab=dutch&city=delft'), 'dutch');
});

test('curated events have attributable sources and are chronologically current at verification', () => {
  const picks = upcomingCityEvents(cityEvents, 'all', new Date('2026-11-11T12:00:00Z'));
  assert.equal(picks.length, 5);
  assert.equal(new Set(picks.map(event => event.id)).size, picks.length);
  for (const event of picks) {
    assert.equal(new URL(event.sourceUrl).protocol, 'https:');
    assert.ok(event.checkedOn && event.sourceName && event.price && event.place);
    assert.ok(Date.parse(event.checkedOn) < Date.parse(event.startsAt));
  }
  assert.deepEqual(picks.map(event => Date.parse(event.startsAt)), picks.map(event => Date.parse(event.startsAt)).sort((a,b) => a-b));
  assert.deepEqual(upcomingCityEvents(cityEvents, 'all', new Date('2026-12-09T00:00:00Z')), []);
});

test('weekend filter respects Amsterdam midnight and keeps the current Sunday', () => {
  const saturday = {id:'sat',startsAt:'2026-11-14T21:00:00+01:00'};
  const sunday = {id:'sun',startsAt:'2026-11-15T11:30:00+01:00'};
  const nextWeek = {id:'next',startsAt:'2026-11-21T11:30:00+01:00'};
  assert.deepEqual(upcomingCityEvents([nextWeek,sunday,saturday],'weekend',new Date('2026-11-11T12:00:00Z')).map(e=>e.id), ['sat','sun']);
  assert.deepEqual(upcomingCityEvents([nextWeek,sunday,saturday],'weekend',new Date('2026-11-14T23:05:00Z')).map(e=>e.id), ['sun']);
  assert.deepEqual(upcomingCityEvents([sunday],'weekend',new Date(sunday.startsAt)), []);
});

test('two-week filter includes fourteen local dates, without leaking into day fifteen', () => {
  const events = ['2026-11-24T23:30:00+01:00','2026-11-25T00:00:00+01:00'].map(startsAt=>({startsAt}));
  assert.equal(upcomingCityEvents(events,'fortnight',new Date('2026-11-11T08:00:00Z')).length,1);
});

test('meetup times stay in Amsterdam across device zones and DST transitions', () => {
  assert.equal(amsterdamInstant('2026-11-14T21:00').toISOString(),'2026-11-14T20:00:00.000Z');
  assert.equal(amsterdamInstant('2027-07-10T21:00').toISOString(),'2027-07-10T19:00:00.000Z');
  assert.equal(amsterdamInput('2026-11-14T23:30:00Z'),'2026-11-15T00:30');
  assert.throws(()=>amsterdamInstant('2027-03-28T02:30'));
  assert.throws(()=>amsterdamInstant('2027-02-30T12:00'));
  assert.throws(()=>amsterdamInstant(''));
  assert.equal(amsterdamInstant('2027-10-31T02:30').toISOString(),'2027-10-31T00:30:00.000Z');
});

test('official activity prefill retains the source, admission information and local time', () => {
  for (const event of cityEvents) {
    const draft = cityEventDraft(event);
    assert.ok(draft.description.includes(event.sourceUrl));
    assert.ok(draft.description.includes(event.price));
    assert.equal(amsterdamInstant(draft.startsAt).getTime(),Date.parse(event.startsAt));
    assert.ok(draft.title.length<=75 && draft.description.length<=450);
    assert.equal(draft.place,event.place);
  }
});

test('all 1–12 poster items fit above the attribution, including the old 10–12 cutoff', () => {
  for(let count=1;count<=12;count++) {
    const layout=posterLayout(count);
    for(let item=0;item<count;item++) {
      const bottom=layout.top+Math.floor(item/layout.columns)*(layout.cardHeight+layout.gap)+layout.cardHeight;
      assert.ok(bottom<layout.footerTop);
    }
    assert.ok(layout.height>layout.footerTop+160);
  }
  assert.throws(()=>posterLayout(0)); assert.throws(()=>posterLayout(13));
});

test('QR promotion never prints .vercel.app, adapts to custom domains, and only promises saved published inventory', () => {
  assert.equal(resolveSiteOrigin({protocol:'https:', hostname:'hebao-backend.vercel.app', origin:'https://hebao-backend.vercel.app'}), DEFAULT_SITE_ORIGIN);
  assert.equal(resolveSiteOrigin({protocol:'http:', hostname:'localhost', origin:'http://localhost:3000'}), DEFAULT_SITE_ORIGIN);
  assert.equal(resolveSiteOrigin({protocol:'https:', hostname:'hebaogj.xyz', origin:'https://hebaogj.xyz'}), 'https://hebaogj.xyz');
  assert.equal(resolveSiteOrigin({protocol:'https:', hostname:'nl.hebaogj.xyz', origin:'https://nl.hebaogj.xyz'}), 'https://nl.hebaogj.xyz');

  const draft=posterDestination();assert.equal(draft.url,PUBLIC_SITE_URL);assert.equal(draft.published,false);
  const saved=posterDestination({publishedId:'test/listing?a=1',dirty:false});
  assert.equal(new URL(saved.url).searchParams.get('item'),'test/listing?a=1');assert.equal(saved.published,true);
  assert.equal(new URL(saved.url).pathname,'/market');
  const unsaved=posterDestination({publishedId:'test',dirty:true});
  assert.equal(unsaved.url,PUBLIC_SITE_URL);assert.equal(unsaved.published,false);
  assert.equal(new URL(saved.url).hostname,'hebaogj.xyz');
  assert.doesNotThrow(()=>makeQr(posterDestination({publishedId:'12345678-1234-1234-1234-123456789012',dirty:false}).url));
});

const {marketProducts, itemPrice} = await import('../delft/market-view.js');
test('search presents the matched item and price, excluding unrelated cheaper items in the same bundle', () => {
  const listings=[{id:'bundle',city:'delft',title:'搬家',pickup:'Delft',updatedAt:'2026-11-11',items:[{id:'bike',name:'自行车',price:80,category:'自行车',status:'available'},{id:'desk',name:'书桌',price:20,category:'家具',status:'available'},{id:'sold-bike',name:'自行车',price:5,status:'sold'}]}];
  const found=marketProducts(listings,{query:'自行车'});
  assert.deepEqual(found.map(x=>[x.item.id,x.price]),[['bike',80]]);
  assert.equal(marketProducts(listings,{query:'自行车',category:'家具'}).length,0);
  assert.equal(marketProducts(listings,{city:'zuid-holland'}).length,2);
  assert.equal(marketProducts(listings,{city:'amsterdam'}).length,0);
  assert.equal(marketProducts([{...listings[0],stale:true}]).length,0);
});

test('price sorting treats free items as zero and strictly places unpriced negotiable items at the end',()=>{
  const listings=[{id:'a',updatedAt:'2026-11-11',items:[{id:'unknown',price:'',status:'available'},{id:'paid',price:'10',status:'available'},{id:'free',price:0,status:'available'},{id:'null',price:null,status:'available'}]}];
  const before=JSON.stringify(listings);
  assert.deepEqual(marketProducts(listings,{sort:'price'}).map(x=>x.item.id),['free','paid','unknown','null']);
  assert.equal(itemPrice({price:''}),null);assert.equal(itemPrice({price:0}),0);assert.equal(itemPrice({price:'invalid'}),null);
  assert.equal(JSON.stringify(listings),before);
});

test('recent sorting uses listing confirmation times and preserves keyword matching in pickup and condition',()=>{
  const listings=[{id:'old',updatedAt:'2026-11-01',pickup:'TU 校园',items:[{id:'a',name:'椅子',condition:'九成新',status:'available'}]},{id:'new',updatedAt:'2026-11-11',pickup:'TU 校园',items:[{id:'b',name:'桌子',status:'available'}]}];
  assert.deepEqual(marketProducts(listings,{query:'tu'}).map(x=>x.item.id),['b','a']);
  assert.deepEqual(marketProducts(listings,{query:'九成新'}).map(x=>x.item.id),['a']);
});

test('city selection separates official and legacy community events and supports South Holland scope',()=>{
  const now=new Date('2026-11-12T00:00:00Z');
  const events=[{id:'a',city:'utrecht',startsAt:'2026-11-14T12:00:00+01:00'},{id:'b',startsAt:'2026-11-14T13:00:00+01:00'},{id:'c',city:'rotterdam',startsAt:'2026-11-14T14:00:00+01:00'}];
  assert.deepEqual(upcomingCityEvents(events,'all',now,'utrecht').map(e=>e.id),['a']);
  assert.deepEqual(upcomingCityEvents(events,'all',now,'delft').map(e=>e.id),['b']);
  assert.deepEqual(upcomingCityEvents(events,'all',now,'zuid-holland').map(e=>e.id),['b','c']);
});

test('discovery defaults community invitations to South Holland fortnight and curated city picks to Delft weekend', () => {
  const filters = query => discoveryFilters(new URLSearchParams(query));
  const communityDefaults = {city:'zuid-holland', period:'fortnight', source:'community'};
  const cityDefaults = {city:'delft', period:'weekend', source:'city'};
  assert.deepEqual(filters(''), communityDefaults);
  assert.deepEqual(filters('utm_source=wechat&source=poster'), communityDefaults);
  assert.deepEqual(filters('tab=events'), communityDefaults);
  assert.deepEqual(filters('tab=events&source=city'), cityDefaults);
  assert.deepEqual(filters('activity=old-official-id'), cityDefaults);
  assert.deepEqual(filters('city=constructor&period=invalid&source=unknown'), cityDefaults);
  const choice = {city:'utrecht', period:'fortnight', source:'community'};
  assert.deepEqual(filters(new URLSearchParams(choice)), choice);
  assert.deepEqual(filters('city=all&period=weekend'), {...cityDefaults, city:'all'});
  assert.deepEqual(filters('event=group&city=delft&period=weekend'), {city:'all', period:'all', source:'community'});
});

test('weekend city counts exclude nearby suggestions, past starts and weekdays', () => {
  const now=new Date('2026-11-20T11:00:00Z');
  const event=(id,city,day)=>({id,city,startsAt:'2026-11-'+day+'T12:00:00+01:00'});
  const events=[event('local-later','delft',27),event('sunday','den-haag',22),event('out-of-area','utrecht',21),event('saturday','rotterdam',21),event('past','delft',15)];
  const picks=citySelection(events,'weekend',now,'delft');
  assert.equal(picks.local.length,0);
  assert.deepEqual(picks.nearby.map(e=>e.id),['saturday','sunday']);
  assert.equal(picks.inPeriod.length,3);
  assert.equal(citySelection(events,'weekend',now,'all').local.length,3);
  assert.equal(citySelection(events,'all',now,'delft').local[0].id,'local-later');
  assert.deepEqual(citySelection(events,'all',now,'delft').nearby,[]);
  assert.deepEqual(citySelection(events,'weekend',now,'eindhoven').nearby,[]);
  assert.equal(weekendLabel(now),'11 月 21 日–22 日');
  assert.equal(weekendLabel(new Date('2026-10-31T23:10:00Z')),'10 月 31 日–11 月 1 日');
});

test('official sharing uses a clean production /events URL, independent of discovery and group links', () => {
  const id='event/123?city=all&item=x';
  const link=new URL(activityLink(id));
  assert.equal(link.origin+link.pathname,`${DEFAULT_SITE_ORIGIN}/events`);
  assert.deepEqual([...link.searchParams],[['activity',id]]);
});

test('cards use optional official images and detail pages retain the original venue, fee and check date', async () => {
  const { relativeDayBadge, isFreeActivity } = await import('../delft/activity-view.js');
  const event={...cityEvents[0],title:'Titel <test>',summary:'看表演聊创作',place:'Amare · Kunstenplein · Den Haag',city:'den-haag',tone:'clay',imageUrl:'',imageAlt:'Programma',fee:'免费 · 直接入场',price:'市集免费，演出另售票'};
  const opts={includeCity:true,href:'?activity=test',now:new Date('2026-11-11T12:00:00Z')};
  const html = activityCard(event,opts);
  assert.doesNotMatch(html,/<img/);
  assert.doesNotMatch(activityCard({...event,imageUrl:'data:text/plain,invalid'},opts),/<img/);
  assert.match(activityCard({...event,imageUrl:'https://example.org/photo.jpg'},opts),/data-activity-photo/);
  assert.match(html,/Titel &lt;test&gt;/);
  assert.match(html,/看表演聊创作/);
  assert.match(html,/pick-date tone-clay/);
  assert.match(html,/pick-fee-tag is-free/);
  assert.match(html,/data-activity-card=/);
  // Deduplicates trailing city name in venue when city is already in meta line
  assert.match(html,/Amare · Kunstenplein<\/span>/);
  assert.equal(isFreeActivity(event), true);
  assert.equal(relativeDayBadge('2026-11-12T20:15:00+01:00', new Date('2026-11-11T12:00:00Z'))?.text, '明天');
  assert.equal(relativeDayBadge('2026-11-13T20:15:00+01:00', new Date('2026-11-11T12:00:00Z'))?.text, '后天');
  assert.match(activityCard({...event,startsAt:'2026-11-21T22:00:00+01:00',endsAt:'2026-11-22T00:30:00+01:00'},opts),/22:00–次日 00:30/);
  const before=activityDetailContent(event,{ready:true,failed:false,now:new Date(Date.parse(event.startsAt)-1)});
  for(const key of ['place','price','checkedOn','sourceUrl'])assert.ok(before.includes(event[key]));
  assert.match(before,/data-city-meetup/);
  const started=activityDetailContent(event,{ready:true,failed:false,now:new Date(event.startsAt)});
  assert.ok(started.includes('已开始'));
  assert.doesNotMatch(started,/data-city-meetup/);
  assert.match(started,/data-share-activity/);
});

test('a missing link, a loading feed and a failed refresh produce distinct detail states', () => {
  const now=new Date('2026-11-20T00:00:00Z');
  const message=(ready,failed)=>activityDetailContent(undefined,{ready,failed,now});
  assert.match(message(false,false),/正在加载/);
  assert.match(message(true,false),/已移出精选或链接有误/);
  assert.doesNotMatch(message(true,true),/已移出/);
  assert.match(message(true,true),/data-retry-feed/);
  const cached=activityDetailContent(cityEvents[0],{ready:true,failed:true,now});
  assert.ok(cached.includes(cityEvents[0].checkedOn));
  assert.match(cached,/data-retry-feed/);
});

test('meetup categories follow the activity and admission comes from the original listing', () => {
  const event={...cityEvents[0],category:'户外',title:'溜冰场开季',originalTitle:'Schaatsbaan Opening',price:'免费，自由入场'};
  assert.equal(cityEventDraft(event).category,'运动');
  assert.equal(cityEventDraft({...event,title:'森林徒步',originalTitle:''}).category,'散步');
  assert.equal(cityEventDraft({...event,title:'露天放映',originalTitle:''}).category,'其他');
  assert.doesNotMatch(cityEventDraft(event).description,/预约/);
});

test('dynamic Open Graph metadata injects accurate listing, meetup, activity and route cards without XSS', async () => {
  const template = readFileSync(new URL('../delft/index.html',import.meta.url),'utf8');
  const listingMeta = await resolveShareMeta({
    pathname: '/market',
    searchParams: new URLSearchParams('item=list-1&product=p2'),
    origin: 'https://hebaogj.xyz',
    getListing: async () => ({
      id: 'list-1', city: 'rotterdam', seller: '小林', title: '毕业整屋清仓 <script>', pickup: 'Blaak',
      items: [
        { id: 'p1', name: '台灯', price: 10, status: 'sold', photo: 'https://bucket.cos.eu-frankfurt.myqcloud.com/1.jpg' },
        { id: 'p2', name: '人体工学椅', price: 65, status: 'available', photo: 'https://bucket.cos.eu-frankfurt.myqcloud.com/2.jpg' },
      ],
    }),
  });
  assert.match(listingMeta.title, /人体工学椅（€65）· Rotterdam 闲置/);
  assert.equal(listingMeta.image, 'https://bucket.cos.eu-frankfurt.myqcloud.com/2.jpg');
  const rendered = renderShareHtml(template, listingMeta);
  assert.match(rendered, /<meta property="og:image" content="https:\/\/bucket\.cos\.eu-frankfurt\.myqcloud\.com\/2\.jpg" \/>/);
  assert.doesNotMatch(rendered, /<script>.*毕业/);

  const eventMeta = await resolveShareMeta({
    pathname: '/events',
    searchParams: new URLSearchParams('event=ev-9'),
    origin: 'https://hebaogj.xyz',
    getEvent: async () => ({
      id: 'ev-9', city: 'delft', host: '阿泽', title: '周六桌游局',
      startsAt: '2026-11-28T14:00:00+01:00', place: 'TU 图书馆', capacity: 5, count: 3, cancelled: false,
    }),
  });
  assert.match(eventMeta.title, /周六桌游局 · Delft 同城约伴/);
  assert.match(eventMeta.description, /3\/5 人/);
});

test('A2 cloud sync merges local pre-login answers and mock papers without losing progress', () => {
  let local = freshStudy();
  for (const id of ['coffee-1','coffee-2']) local = recordTask(local, id, {correct:true}, new Date('2026-11-20T12:00:00Z'));
  local = recordTask(local, 'coffee-3', {correct:true, selfRated:true}, new Date('2026-11-20T12:00:00Z'));
  local = completeLesson(local, 'coffee');

  let remote = freshStudy();
  remote = recordTask(remote, 'doctor-1', {correct:false}, new Date('2026-11-19T12:00:00Z'));
  const merged = mergeStudy(local, remote);
  assert.deepEqual(merged.completed, ['coffee']);
  assert.equal(merged.answers['doctor-1'].needsReview, true);

  const s1 = new Map(), s2 = new Map();
  const l1 = openPrepLedger({getItem:k=>s1.get(k), setItem:(k,v)=>s1.set(k,v)});
  const l2 = openPrepLedger({getItem:k=>s2.get(k), setItem:(k,v)=>s2.set(k,v)});
  l1.start('read','a','tok-a'); l1.finish('read','a','tok-a',{attempted:6,correct:5});
  l1.recordDrill('read','notice',{attempted:2,correct:1});
  l2.start('listen','b','tok-b'); l2.finish('listen','b','tok-b',{attempted:6,correct:4});
  l2.recordDrill('read','notice',{attempted:2,correct:2});
  const mp = mergePrep(l1.read(), l2.read());
  assert.equal(mp.forms['read/a'].first.correct, 5);
  assert.equal(mp.forms['listen/b'].first.correct, 4);
  assert.equal(mp.drills['read/notice'].best, 2);
});

test('calendar .ics export, product share links, and SEO/PWA assets are valid and clutter-free', async () => {
  const {buildCalendarIcs} = await import('../delft/ics.js');
  const {listingShareLink} = await import('../delft/site-config.js');

  const ics = buildCalendarIcs({
    uid: 'ev-123',
    title: '周六桌游, 阿瓦隆; 狼人杀',
    startsAt: '2026-11-28T14:00:00+01:00',
    location: 'Delft, TU Library',
    description: '带伞\n迟到群里说',
    url: 'https://hebaogj.xyz/events?event=ev-123',
    now: new Date('2026-11-28T10:00:00Z'),
  });
  assert.match(ics, /BEGIN:VCALENDAR\r\n/);
  assert.match(ics, /DTSTART:20261128T130000Z\r\n/);
  assert.match(ics, /DTEND:20261128T150000Z\r\n/);
  assert.match(ics, /SUMMARY:周六桌游\\, 阿瓦隆\\; 狼人杀\r\n/);
  assert.match(ics, /DESCRIPTION:带伞\\n迟到群里说\r\n/);

  assert.equal(listingShareLink('list-9'), 'https://hebaogj.xyz/market?item=list-9');
  assert.equal(listingShareLink('list-9', undefined, 'chair-2'), 'https://hebaogj.xyz/market?item=list-9&product=chair-2');

  const html = readFileSync(new URL('../delft/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /class="poster-tool-card"/);
  assert.doesNotMatch(html, /id="refresh(Market|Events|Mine|ListingDetail)"/);
  assert.match(html, /rel="manifest" href="\/delft\/manifest\.webmanifest"/);
  assert.match(html, /id="photoLightboxModal"/);
  assert.match(html, /id="actionDialogModal"/);

  const manifest = JSON.parse(readFileSync(new URL('../delft/manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.short_name, '荷包');
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.shortcuts) && manifest.shortcuts.length >= 2);
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /pathname\.startsWith\('\/api\/'\)/);
  assert.match(sw, /req\.mode === 'navigate'/);
  assert.match(sw, /fetch\(req,\s*\{\s*cache:\s*'no-cache'\s*\}\)/);
  assert.doesNotMatch(sw, /return hit \|\|/);
  const robots = readFileSync(new URL('../robots.txt', import.meta.url), 'utf8');
  assert.match(robots, /Sitemap: https:\/\/hebaogj\.xyz\/sitemap\.xml/);
  const sitemap = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
  assert.match(sitemap, /https:\/\/hebaogj\.xyz\/dutch-a2/);
});

test('marketProducts filters free items, price ceilings, and buyer favorites without leaking unpriced items', async () => {
  const {marketProducts, favoriteKey} = await import('../delft/market-view.js');
  const listings = [{
    id: 'list-a', city: 'delft', title: '搬家清仓', pickup: 'TU Delft', updatedAt: '2026-11-28T10:00:00Z', stale: false,
    items: [
      {id: 'free-1', name: '衣架', price: 0, category: '生活用品', status: 'available'},
      {id: 'mid-1', name: '台灯', price: 15, category: '生活用品', status: 'available'},
      {id: 'high-1', name: '显示器', price: 85, category: '数码', status: 'available'},
      {id: 'neg-1', name: '沙发', price: null, category: '家具', status: 'available'},
      {id: 'sold-1', name: '已出单车', price: 10, category: '自行车', status: 'sold'},
    ],
  }];

  assert.deepEqual(marketProducts(listings, {freeOnly: true}).map(p => p.item.id), ['free-1']);
  assert.deepEqual(marketProducts(listings, {maxPrice: 20}).map(p => p.item.id), ['free-1', 'mid-1']);
  assert.deepEqual(marketProducts(listings, {maxPrice: 50}).map(p => p.item.id), ['free-1', 'mid-1']);
  const favs = new Set([favoriteKey('list-a', 'high-1'), favoriteKey('list-a', 'sold-1')]);
  assert.deepEqual(marketProducts(listings, {favoritesOnly: true, favoriteKeys: favs}).map(p => p.item.id), ['high-1']);

  const html = readFileSync(new URL('../delft/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="marketQuickFilters"/);
  assert.match(html, /id="extraPhotoInput"/);
  assert.match(html, /id="posterAvailableOnly"/);
  assert.match(html, /id="lightboxPrev"/);
  assert.match(html, /id="lightboxNext"/);
  assert.match(html, /id="mineAdminTab"/);
  assert.match(html, /id="myAdmin"/);
  assert.match(html, /id="eventsNewsShortcut"/);
  assert.match(html, /og-cover\.jpg\?v=20261128e/);
  assert.match(html, /application\/ld\+json/);

  assert.equal(pageFromLocation({ pathname: '/news', search: '' }), 'dutch');
  assert.equal(pageFromLocation({ pathname: '/dutch/', search: '' }), 'dutch');

  const newsMeta = await resolveShareMeta({
    pathname: '/dutch-a2',
    searchParams: new URLSearchParams('view=news'),
    origin: 'https://hebaogj.xyz',
  });
  assert.match(newsMeta.title, /每日荷语新闻简报/);
  assert.equal(newsMeta.url, 'https://hebaogj.xyz/dutch-a2?view=news');
  assert.match(newsMeta.image, /og-cover\.jpg\?v=20261128e/);

  const shortNewsMeta = await resolveShareMeta({
    pathname: '/news',
    searchParams: new URLSearchParams(''),
    origin: 'https://hebaogj.xyz',
  });
  assert.match(shortNewsMeta.title, /每日荷语新闻简报/);
  assert.equal(shortNewsMeta.url, 'https://hebaogj.xyz/news');

  const cityFeedMeta = await resolveShareMeta({
    pathname: '/news',
    searchParams: new URLSearchParams('view=city'),
    origin: 'https://hebaogj.xyz',
  });
  assert.match(cityFeedMeta.title, /城市活动/);
  assert.equal(cityFeedMeta.url, 'https://hebaogj.xyz/news?view=city');

  const dutchDefaultMeta = await resolveShareMeta({
    pathname: '/dutch-a2',
    searchParams: new URLSearchParams(''),
    origin: 'https://hebaogj.xyz',
  });
  assert.match(dutchDefaultMeta.title, /每日荷语简报与荷兰语 A2 备考/);

  const dutchA2Meta = await resolveShareMeta({
    pathname: '/dutch-a2',
    searchParams: new URLSearchParams('view=a2'),
    origin: 'https://hebaogj.xyz',
  });
  assert.match(dutchA2Meta.title, /荷兰语 A2 备考/);
  assert.equal(dutchA2Meta.url, 'https://hebaogj.xyz/dutch-a2?view=a2');

  const dutchSrc = readFileSync(new URL('../delft/dutch.js', import.meta.url), 'utf8');
  assert.match(dutchSrc, /view='news'/);
  assert.match(dutchSrc, /id="a2SubNav" hidden/);
  assert.match(dutchSrc, /data-dutch-pillar="news"/);
  assert.match(dutchSrc, /data-dutch-pillar="a2"/);

  // Plan C separation: #panel-events is pure community meetups; #cityInfoSection & #officialActivity live in #panel-dutch
  assert.doesNotMatch(html, /id="eventSourceSwitch"/);
  assert.match(html, /<section id="panel-dutch"[\s\S]*id="cityInfoSection"[\s\S]*id="officialActivity"/);

  // Inline Dutch word annotation + ruby glosses (XSS-safe, non-overlapping)
  const { annotateDutchBody } = await import('../delft/a2-news.js');
  const plainTokens = annotateDutchBody(
    'Bij harde windstoten en <script> gladheid let je op.',
    [
      { nl: 'de windstoot', match: 'windstoten', zh: '阵风 / 强风' },
      { nl: 'de gladheid', zh: '路面湿滑（结冰）' },
    ],
    'n1',
    false,
    -1
  );
  assert.match(plainTokens, /&lt;script&gt;/);
  assert.match(plainTokens, /data-news-inspect="n1" data-vocab-idx="0"[^>]*>windstoten<\/button>/);
  assert.doesNotMatch(plainTokens, /<rt>/);

  const glossed = annotateDutchBody(
    'Bij harde windstoten en gladheid let je op.',
    [
      { nl: 'de windstoot', match: 'windstoten', zh: '阵风 / 强风' },
      { nl: 'de gladheid', zh: '路面湿滑（结冰）' },
    ],
    'n1',
    true,
    0
  );
  assert.match(glossed, /<ruby>windstoten<rt>阵风<\/rt><\/ruby>/);
  assert.match(glossed, /<ruby>gladheid<rt>路面湿滑<\/rt><\/ruby>/);
  assert.match(glossed, /class="nl-tok has-gloss selected"/);

  const sitemap = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
  assert.match(sitemap, /https:\/\/hebaogj\.xyz\/news/);

  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.ok(vercel.crons?.some(c => c.path === '/api/daily-news-cron'));
  assert.ok(vercel.rewrites?.some(r => r.source === '/news'));
  assert.ok(vercel.headers?.some(h => h.headers?.some(x => x.key === 'Strict-Transport-Security')));
});

test('upgraded buddy plaza supports online/offline modes, flexible schedules, and all-NL online visibility', async () => {
  const html = readFileSync(new URL('../delft/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="dutchBuddyShortcut"/);
  assert.match(html, /id="buddyModeSwitch"/);
  assert.match(html, /id="eventModeSwitch"/);
  assert.match(html, /id="eventScheduleSwitch"/);
  assert.match(html, /data-buddy-template="dutch"/);

  const now = new Date('2026-11-28T10:00:00Z');
  const pool = [
    { id: 'on-flex', mode: 'online', city: 'online', scheduleType: 'flexible', scheduleNote: '每周二晚 20:00', category: '荷语学习', startsAt: '2026-12-25T10:00:00Z', place: 'Discord' },
    { id: 'on-fixed', mode: 'online', city: 'online', scheduleType: 'fixed', scheduleNote: '', category: '游戏开黑', startsAt: '2026-11-28T20:00:00Z', place: 'Steam 语音' },
    { id: 'off-delft', mode: 'offline', city: 'delft', scheduleType: 'fixed', scheduleNote: '', category: '桌游', startsAt: '2026-11-29T14:00:00Z', place: 'Delft Station' },
    { id: 'off-ams', mode: 'offline', city: 'amsterdam', scheduleType: 'fixed', scheduleNote: '', category: '咖啡', startsAt: '2026-11-29T15:00:00Z', place: 'Dam' },
  ];

  // In 'all' mode for South Holland, all online buddies appear alongside Delft offline buddies (Amsterdam stays filtered out)
  const allZH = filterCommunityBuddies(pool, { mode: 'all', period: 'fortnight', city: 'zuid-holland', now });
  assert.deepEqual(allZH.map(e => e.id), ['on-fixed', 'off-delft', 'on-flex']);

  // In 'online' mode, city filter is ignored and only online buddies appear
  const onlyOnline = filterCommunityBuddies(pool, { mode: 'online', period: 'all', city: 'eindhoven', now });
  assert.deepEqual(onlyOnline.map(e => e.id), ['on-fixed', 'on-flex']);

  // In 'offline' mode, online buddies are excluded
  const onlyOffline = filterCommunityBuddies(pool, { mode: 'offline', period: 'fortnight', city: 'zuid-holland', now });
  assert.deepEqual(onlyOffline.map(e => e.id), ['off-delft']);

  // Flexible period filter isolates flexible buddies
  const onlyFlex = filterCommunityBuddies(pool, { mode: 'all', period: 'flexible', city: 'all', now });
  assert.deepEqual(onlyFlex.map(e => e.id), ['on-flex']);

  assert.equal(eventPlace(pool[0], true), '全荷线上 · Discord');
  assert.equal(eventPlace(pool[0], false), '线上 · Discord');
  assert.equal(eventScheduleText(pool[0]), '灵活约伴 · 每周二晚 20:00');

  const onlineOg = await resolveShareMeta({
    pathname: '/events',
    searchParams: new URLSearchParams('event=on-flex'),
    origin: 'https://hebaogj.xyz',
    getEvent: async () => ({ ...pool[0], title: '荷语 A2 口语互练', host: '阿宁', count: 2, capacity: 4, cancelled: false }),
  });
  assert.match(onlineOg.title, /【线上】荷语 A2 口语互练/);
  assert.match(onlineOg.description, /灵活约伴 · 每周二晚 20:00/);
});

test('fused Buddy + Mutual Aid plaza filters buddy/help/direction accurately and generates tailored OG meta', async () => {
  const html = readFileSync(new URL('../delft/index.html', import.meta.url), 'utf8');
  assert.match(html, /id="openCreateHelp"/);
  assert.match(html, /id="eventKindSwitch"/);
  assert.match(html, /id="eventDirectionSwitch"/);
  assert.match(html, /data-buddy-mode="buddy"/);
  assert.match(html, /data-buddy-mode="help"/);
  assert.match(html, /data-buddy-template="carpool"/);
  assert.match(html, /data-buddy-template="borrow"/);
  assert.match(html, /data-buddy-template="pet"/);

  const now = new Date('2026-11-28T10:00:00Z');
  const pool = [
    { id: 'b-online', kind: 'buddy', mode: 'online', city: 'online', scheduleType: 'flexible', scheduleNote: '周二晚', category: '荷语学习', startsAt: '2026-12-20T10:00:00Z', place: 'Zoom' },
    { id: 'b-delft', kind: 'buddy', mode: 'offline', city: 'delft', scheduleType: 'fixed', scheduleNote: '', category: '桌游', startsAt: '2026-11-29T14:00:00Z', place: 'Delft Station' },
    { id: 'h-ask', kind: 'help', direction: 'ask', reward: '请喝咖啡奶茶', mode: 'offline', city: 'delft', scheduleType: 'flexible', scheduleNote: '本周借一天', category: '借物工具', startsAt: '2026-12-15T10:00:00Z', place: 'TU Delft' },
    { id: 'h-offer', kind: 'help', direction: 'offer', reward: 'AA 油费', mode: 'offline', city: 'delft', scheduleType: 'fixed', scheduleNote: '', category: '拼车顺风', startsAt: '2026-11-30T07:30:00Z', place: 'Delft → Schiphol' },
    { id: 'h-ams', kind: 'help', direction: 'offer', reward: '互换照看', mode: 'offline', city: 'amsterdam', scheduleType: 'flexible', scheduleNote: '圣诞假期', category: '宠物互助', startsAt: '2026-12-20T10:00:00Z', place: 'Amsterdam' },
  ];

  // 'all' mode in South Holland mixes buddy + help (excluding Amsterdam), sorted chronologically
  assert.deepEqual(
    filterCommunityBuddies(pool, { mode: 'all', period: 'fortnight', city: 'zuid-holland', now }).map(e => e.id),
    ['b-delft', 'h-offer', 'h-ask', 'b-online']
  );
  // 'buddy' mode excludes help
  assert.deepEqual(
    filterCommunityBuddies(pool, { mode: 'buddy', period: 'all', city: 'zuid-holland', now }).map(e => e.id),
    ['b-delft', 'b-online']
  );
  // 'help' mode isolates mutual aid and supports direction filter
  assert.deepEqual(
    filterCommunityBuddies(pool, { mode: 'help', period: 'all', city: 'zuid-holland', now }).map(e => e.id),
    ['h-offer', 'h-ask']
  );
  assert.deepEqual(
    filterCommunityBuddies(pool, { mode: 'help', direction: 'ask', period: 'all', city: 'zuid-holland', now }).map(e => e.id),
    ['h-ask']
  );
  assert.deepEqual(
    filterCommunityBuddies(pool, { mode: 'help', direction: 'offer', period: 'all', city: 'all', now }).map(e => e.id),
    ['h-offer', 'h-ams']
  );
  // Mutual-aid flexible schedule text uses '时间灵活' instead of '灵活约伴'
  assert.equal(eventScheduleText(pool[2]), '时间灵活 · 本周借一天');

  const helpOg = await resolveShareMeta({
    pathname: '/events',
    searchParams: new URLSearchParams('event=h-ask'),
    origin: 'https://hebaogj.xyz',
    getEvent: async () => ({ ...pool[2], title: '求借电钻装书架', host: '小陈', count: 1, capacity: 2, cancelled: false }),
  });
  assert.match(helpOg.title, /【求助·借物工具】求借电钻装书架/);
  assert.match(helpOg.title, /Delft 同城互助/);
  assert.match(helpOg.description, /请喝咖啡奶茶/);
});

test('city activity poster share copy highlights live want count and poster trigger labels render cleanly', async () => {
  const { activityShareCopy } = await import('../delft/poster.js');
  const now = new Date('2026-11-30T11:00:00Z');
  const event = {
    id: 'forro-amare-2026-12-02',
    city: 'den-haag',
    category: '社交',
    tone: 'clay',
    title: 'Forró 社交舞 · 零基础也能参加',
    summary: '一小时入门工作坊，随后自由跳舞',
    startsAt: '2026-12-02T19:00:00+01:00',
    endsAt: '2026-12-02T23:00:00+01:00',
    place: 'Amare · Kunstenplein · Den Haag',
    fee: '免费 · 自由入场',
    price: '免费 · 自由入场',
    sourceName: 'Amare Den Haag',
    sourceUrl: 'https://www.amare.nl/',
    checkedOn: '2026-11-28',
  };

  const withWants = activityShareCopy(event, { wantCount: 2, now });
  assert.match(withWants, /有人一起去吗？【Den Haag · 社交】Forró 社交舞/);
  assert.match(withWants, /12 月 2 日/);
  assert.match(withWants, /19:00–23:00/);
  assert.match(withWants, /已有 2 人标记想去/);
  assert.match(withWants, /https:\/\/hebaogj\.xyz\/events\?activity=forro-amare-2026-12-02/);

  const zeroWants = activityShareCopy(event, { wantCount: 0, now });
  assert.match(zeroWants, /标记想去一起组队/);
  assert.doesNotMatch(zeroWants, /已有 0 人/);

  const startedCopy = activityShareCopy(event, { wantCount: 3, now: new Date('2026-12-03T00:00:00Z') });
  assert.doesNotMatch(startedCopy, /有人一起去吗/);
  assert.match(startedCopy, /查看活动详情：https:\/\/hebaogj\.xyz\/events\?activity=forro-amare-2026-12-02/);

  const cardHtml = activityCard(event, { includeCity: true, href: '/news?activity=forro-amare-2026-12-02', wantCount: 2, now });
  assert.match(cardHtml, /data-share-activity="forro-amare-2026-12-02"[^>]*>.*<span>海报<\/span>/);
  const detailHtml = activityDetailContent(event, { ready: true, failed: false, now, wantCount: 2 });
  assert.match(detailHtml, /data-share-activity="forro-amare-2026-12-02">生成约伴海报<\/button>/);
});

test('Amsterdam Canal Tavern rules, room invite/result copy and live /play?room= OG metadata work accurately', async () => {
  const {
    TAVERN_CARDS, TAVERN_TAUNTS, sanitizeRoomCode, tavernRoomLink, tavernInviteCopy, tavernResultCopy,
  } = await import('../delft/tavern-rules.js');

  const totalCards = Object.values(TAVERN_CARDS).reduce((sum, c) => sum + c.count, 0);
  assert.equal(totalCards, 20);
  assert.equal(TAVERN_CARDS.crown.wild, true);
  assert.ok(TAVERN_TAUNTS.length >= 6);
  assert.equal(sanitizeRoomCode('k7-m2!'), 'K7M2');
  assert.equal(tavernRoomLink('k7m2', 'https://hebaogj.xyz'), 'https://hebaogj.xyz/play?room=K7M2');

  const invite = tavernInviteCopy({ code: 'K7M2', hostName: '小明', playerCount: 1, origin: 'https://hebaogj.xyz' });
  assert.match(invite, /运河骗子酒馆/);
  assert.match(invite, /房间号：K7M2/);
  assert.match(invite, /https:\/\/hebaogj\.xyz\/play\?room=K7M2/);

  const result = tavernResultCopy({
    code: 'K7M2', winnerName: '小红', round: 4,
    players: [{ name: '小红', alive: true }, { name: '小明', alive: false }],
    origin: 'https://hebaogj.xyz',
  });
  assert.match(result, /小红 活到最后/);
  assert.match(result, /激战 4 轮/);

  assert.equal(pageFromLocation({ pathname: '/play', search: '?room=K7M2' }), 'dutch');
  const lobbyOg = await resolveShareMeta({
    pathname: '/play',
    searchParams: new URLSearchParams('room=K7M2'),
    origin: 'https://hebaogj.xyz',
    getTavernRoom: async () => ({ code: 'K7M2', phase: 'lobby', round: 0, hostName: '小明', winnerName: '', playerCount: 2, maxPlayers: 4 }),
  });
  assert.match(lobbyOg.title, /小明 邀你进《运河骗子酒馆》开打（2\/4 人）/);
  assert.match(lobbyOg.description, /房间号 K7M2/);

  const winOg = await resolveShareMeta({
    pathname: '/play',
    searchParams: new URLSearchParams('room=K7M2'),
    origin: 'https://hebaogj.xyz',
    getTavernRoom: async () => ({ code: 'K7M2', phase: 'finished', round: 5, hostName: '小明', winnerName: '小红', playerCount: 3, maxPlayers: 4 }),
  });
  assert.match(winOg.title, /小红 拿下《运河骗子酒馆》赌神/);
});

test('single-column grid containers wrapping horizontal scrollers use minmax(0, 1fr) to prevent mobile right-edge clipping', () => {
  const css = readFileSync(new URL('../delft/theme.css', import.meta.url), 'utf8');
  for (const sel of ['.news-shell', '.market-chips-stack', '.detail-hero-gallery', '.tv-modal', '.tv-body']) {
    const escaped = sel.replace('.', '\\.');
    const m = css.match(new RegExp(`${escaped}\\s*\\{[^}]*\\}`));
    assert.ok(m, `Expected rule for ${sel}`);
    assert.match(m[0], /grid-template-columns:\s*minmax\(0,\s*1fr\)/, `${sel} must constrain its grid track with minmax(0, 1fr)`);
  }
  const toolbar = css.match(/\.news-feed-toolbar\s*\{[^}]*\}/);
  assert.ok(toolbar && /min-width:\s*0/.test(toolbar[0]) && /max-width:\s*100%/.test(toolbar[0]));
});

test('2027 Policy Radar rules, /2027 dynamic OG, bilingual /voices brief, and CSS grid constraints stay accurate', async () => {
  const { evaluatePolicy2027, daysUntilAmsterdam, policyShareCopy } = await import('../delft/policy-2027-rules.js');
  const { renderVoicesBriefHtml } = await import('../api/_voices-page.js');

  const now = new Date('2026-12-08T12:00:00+01:00');
  assert.equal(daysUntilAmsterdam('2027-01-01', now), 24);
  assert.equal(daysUntilAmsterdam('2027-03-17', now), 99);

  // Pre-2024 ruling stays protected at 30%; resident-permit holder has 1 ballot (Waterschap) on 2027-03-17
  const pre = evaluatePolicy2027({ status: 'km', city: 'eindhoven', ruling: 'pre2024', incomeBand: '90_130', now });
  assert.match(pre.taxCard.badge, /仍按 30%/);
  assert.equal(pre.voteCard.ballots, 1);
  assert.match(pre.voteCard.title, /水务局/);
  assert.ok(pre.factChecks.some(f => /仍是 5 年/.test(f.status)));

  // Post-2024 ruling drops to 27% with monthly estimate; Dutch citizen has 2 ballots
  const post = evaluatePolicy2027({ status: 'citizen', city: 'delft', ruling: 'post2024', incomeBand: '65_90', now });
  assert.match(post.taxCard.badge, /27%/);
  assert.match(post.taxCard.summary, /€\d+–€\d+/);
  assert.equal(post.voteCard.ballots, 2);
  assert.match(post.voteCard.title, /省议会和水务局/);

  // Share copy links to /2027 and omits salary figures
  const copy = policyShareCopy({ evaluation: pre, pulse: { total: 42 }, origin: 'https://hebaogj.xyz' });
  assert.match(copy, /https:\/\/hebaogj\.xyz\/2027/);
  assert.match(copy, /已有 42 位/);
  assert.doesNotMatch(copy, /90k|130k|€/);

  // /2027 routing and dynamic OG metadata
  assert.equal(pageFromLocation({ pathname: '/2027', search: '' }), 'dutch');
  const ogEarly = await resolveShareMeta({
    pathname: '/2027',
    searchParams: new URLSearchParams(''),
    origin: 'https://hebaogj.xyz',
    getPolicyPulse: async () => ({ total: 2 }),
  });
  assert.match(ogEarly.title, /2027 荷兰新规核对/);
  assert.equal(ogEarly.url, 'https://hebaogj.xyz/2027');

  const ogLive = await resolveShareMeta({
    pathname: '/2027',
    searchParams: new URLSearchParams(''),
    origin: 'https://hebaogj.xyz',
    getPolicyPulse: async () => ({ total: 128 }),
  });
  assert.match(ogLive.title, /已有 128 人参与统计/);

  // Bilingual /voices brief escapes XSS and renders live deduplicated stats in EN/NL
  const voicesHtml = renderVoicesBriefHtml({
    origin: 'https://hebaogj.xyz',
    lang: 'nl',
    pulse: {
      total: 12,
      voteReminders: 7,
      byStay: { stay: 6, watch: 4, reconsider: 2, undecided: 0 },
      byPriority: { policy_stability: 8, housing: 4 },
      byStatus: { km: 7, research: 5 },
      byCity: { delft: 6, eindhoven: 6 },
      recentVoices: [{ city: 'delft', status: 'research', text: '<script>alert(1)</script>稳定政策很重要' }],
    },
  });
  assert.match(voicesHtml, /data-lang="nl"/);
  assert.match(voicesHtml, /N = 12/);
  assert.match(voicesHtml, /Waterschapsverkiezingen/);
  assert.doesNotMatch(voicesHtml, /<script>alert\(1\)<\/script>/);
  assert.match(voicesHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);

  // Mobile safety check on new policy-2027.css single-column grids
  const p27Css = readFileSync(new URL('../delft/policy-2027.css', import.meta.url), 'utf8');
  assert.match(p27Css, /\.p27-hero-card\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(p27Css, /\.p27-pulse-strip\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});

test('Practical guides data, client-side letter templates, /guides routing & OG, speak cross-links, and mobile CSS stay valid', async () => {
  const { GUIDES, getGuideById, guideShareLink, guideShareCopy } = await import('../delft/guides-data.js');
  const { SCENARIOS } = await import('../delft/dutch-scenarios.js');
  const scenarioIds = new Set(SCENARIOS.map(s => s.id));

  assert.ok(GUIDES.length >= 6);
  for (const g of GUIDES) {
    assert.ok(g.id && g.title && g.summary && g.keyDeadline);
    assert.ok(Array.isArray(g.steps) && g.steps.length >= 3);
    assert.ok(Array.isArray(g.officialLinks) && g.officialLinks.length >= 2);
    for (const lk of g.officialLinks) assert.match(lk.url, /^https:\/\//);
    if (g.speakScenarioId) assert.ok(scenarioIds.has(g.speakScenarioId), `missing scenario ${g.speakScenarioId}`);
  }

  // Client-side Dutch deposit demand letter cites art. 7:261b BW and fills user fields
  const deposit = getGuideById('deposit');
  const depositText = deposit.template.buildText({
    landlordName: 'de heer Jansen',
    address: 'Voorstraat 12, Delft',
    endDate: '30 november 2026',
    amount: '1500',
    iban: 'NL00INGB0001234567',
    tenantName: 'Li Wei',
  });
  assert.match(depositText, /artikel 7:261b/);
  assert.match(depositText, /Voorstraat 12, Delft/);
  assert.match(depositText, /€ 1500/);
  assert.match(depositText, /Meldpunt goed verhuurderschap/);

  // VSO reply template supports both English and Dutch
  const vso = getGuideById('vso_km');
  assert.match(vso.template.buildText({ hrName: 'Sarah' }, 'en'), /vaststellingsovereenkomst/i);
  assert.match(vso.template.buildText({ hrName: 'Sarah' }, 'nl'), /arbeidsrechtjurist/);

  // Share links & copy point cleanly to /guides?id=<slug>
  assert.equal(guideShareLink('deposit', 'https://hebaogj.xyz'), 'https://hebaogj.xyz/guides?id=deposit');
  assert.match(guideShareCopy(deposit), /https:\/\/hebaogj\.xyz\/guides\?id=deposit/);

  // /guides routing and dynamic OG per slug
  assert.equal(pageFromLocation({ pathname: '/guides', search: '' }), 'events');
  assert.equal(pageFromLocation({ pathname: '/guides', search: '?id=deposit' }), 'events');
  const ogIndex = await resolveShareMeta({
    pathname: '/guides',
    searchParams: new URLSearchParams(''),
    origin: 'https://hebaogj.xyz',
  });
  assert.match(ogIndex.title, /在荷办事指南/);
  assert.equal(ogIndex.url, 'https://hebaogj.xyz/guides');

  const ogDeposit = await resolveShareMeta({
    pathname: '/guides',
    searchParams: new URLSearchParams('id=deposit'),
    origin: 'https://hebaogj.xyz',
  });
  assert.match(ogDeposit.title, /押金/);
  assert.equal(ogDeposit.url, 'https://hebaogj.xyz/guides?id=deposit');

  // HTML structure & mobile CSS safety
  const html = readFileSync(new URL('../delft/index.html', import.meta.url), 'utf8');
  assert.match(html, /data-buddy-mode="guides"/);
  assert.match(html, /id="guidesSection"/);
  const guidesCss = readFileSync(new URL('../delft/guides.css', import.meta.url), 'utf8');
  assert.match(guidesCss, /\.gd-wrap\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(guidesCss, /\.gd-sheet-stack\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
});

test('Netherlands rights & impact map (/rights) covers all 4 personas, valid cross-links, OG meta, and mobile CSS safety', async () => {
  const { PERSONAS, IMPACT_LEVERS, getPersonaById, mapPolicyStatusToPersona, buildPersonalActions, rightsShareCopy } = await import('../delft/rights-data.js');
  const { getGuideById } = await import('../delft/guides-data.js');
  const { SCENARIOS } = await import('../delft/dutch-scenarios.js');
  const scenarioIds = new Set(SCENARIOS.map(s => s.id));

  assert.equal(PERSONAS.length, 4);
  assert.equal(IMPACT_LEVERS.length, 3);
  assert.equal(mapPolicyStatusToPersona('student'), 'student');
  assert.equal(mapPolicyStatusToPersona('km'), 'work_under5');
  assert.equal(mapPolicyStatusToPersona('pr_family'), 'long_5y');
  assert.equal(mapPolicyStatusToPersona('citizen'), 'citizen');

  for (const p of PERSONAS) {
    assert.ok(p.overview.resourcesHeadline && p.overview.actionsHeadline && p.overview.impactHeadline);
    assert.equal(p.resources.length, 4);
    for (const r of p.resources) {
      if (r.href) assert.match(r.href, /^(https:\/\/|\/)/);
      if (r.action?.type === 'guides' && r.action.id) assert.ok(getGuideById(r.action.id));
      if (r.action?.type === 'speak' && r.action.id) assert.ok(scenarioIds.has(r.action.id));
    }
    const actions = buildPersonalActions(p);
    assert.equal(actions.length, 6);
    for (const a of actions) {
      assert.ok(a.id && a.effort && a.eligibility && a.title && a.body);
      if (a.href) assert.match(a.href, /^https:\/\//);
    }
  }

  // Citizen vote copy reflects two ballots including Provinciale Staten / Senate
  const citizenVote = buildPersonalActions(getPersonaById('citizen')).find(a => a.id === 'vote_2027');
  assert.match(citizenVote.body, /省议会|Eerste Kamer/);

  // /rights routing, OG metadata, and share copy
  assert.equal(pageFromLocation({ pathname: '/rights', search: '' }), 'dutch');
  assert.match(rightsShareCopy('https://hebaogj.xyz'), /https:\/\/hebaogj\.xyz\/rights/);
  const ogRights = await resolveShareMeta({
    pathname: '/rights',
    searchParams: new URLSearchParams(''),
    origin: 'https://hebaogj.xyz',
  });
  assert.match(ogRights.title, /在荷权益/);
  assert.equal(ogRights.url, 'https://hebaogj.xyz/rights');

  const dutchSrc = readFileSync(new URL('../delft/dutch.js', import.meta.url), 'utf8');
  assert.match(dutchSrc, /data-dutch-pillar="rights"/);
  const rightsCss = readFileSync(new URL('../delft/rights.css', import.meta.url), 'utf8');
  assert.match(rightsCss, /\.rt-shell\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(rightsCss, /\.rt-hero\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);

  // Verify live ES module linkage across frontend modules (catches any broken named imports)
  const [dutchMod, rightsMod, guidesMod] = await Promise.all([
    import('../delft/dutch.js'),
    import('../delft/rights.js'),
    import('../delft/guides.js'),
  ]);
  assert.equal(typeof dutchMod.mountDutch, 'function');
  assert.equal(typeof rightsMod.mountRightsMap, 'function');
  assert.equal(typeof guidesMod.mountGuides, 'function');
});






