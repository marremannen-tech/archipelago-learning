import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadAdventure } from '../src/adventure/adventure.ts'
import { formatTime } from '../src/adventure/time.ts'
import { questionIds } from '../src/education/course.ts'
import { playSession } from '../src/engine/replay.ts'

const key = 'archipelago-learning:adventure:den-forsvunna-ritningen:v1'
const course = 'archipelago-learning:ai-introduktion:v1'
const file = './adventures/den-forsvunna-ritningen/adventure.json'
const content = JSON.parse(readFileSync(new URL('../public/' + file,import.meta.url),'utf8'))

function setup(t) {
    const original = Object.getOwnPropertyDescriptor(globalThis,'localStorage')
    t.after(()=>{
        if (original) Object.defineProperty(globalThis,'localStorage',original)
        else delete globalThis.localStorage
    })
    const saved = new Map()
    const data = structuredClone(content)
    t.mock.method(globalThis,'fetch',async url => {
        assert.equal(url,file)
        return Response.json(data)
    })
    Object.defineProperty(globalThis,'localStorage',{ configurable:true, value:{
        getItem:k => saved.get(k) ?? null,
        setItem:(k,v) => saved.set(k,v)
    }})
    return {saved,data}
}

test('Anslag, nytt försök, återupptagning och fotografi ger poäng en gång utan att ändra kursen',async t => {
    const {saved} = setup(t)
    const original = JSON.stringify({solved:['b01-q01'],medalShown:true})
    saved.set(course,original)
    let adventure = await loadAdventure()
    adventure.collect()
    assert(!adventure.started && !adventure.found)
    adventure.offer()
    adventure.accept()
    adventure.start()
    adventure = await loadAdventure()
    assert(adventure.started)
    for (const index of [0,2,-1,3]) assert.equal(adventure.answer(index),false)
    adventure.collect()
    assert.equal(adventure.points,0)
    assert(adventure.answer(1))
    adventure = await loadAdventure()
    assert(adventure.corrected && !adventure.found)
    assert.equal(adventure.points,100)
    adventure.collect()
    adventure = await loadAdventure()
    assert(adventure.found)
    adventure.start()
    assert(!adventure.answer(0))
    assert(adventure.answer(1))
    adventure.collect()
    assert.equal(adventure.points,150)
    assert.equal(saved.get(course),original)
    assert.equal(saved.size,2)
})

test('Trasig sparning, dubbletter och fynd utan rättat anslag ger inga extra poäng',async t => {
    const {saved,data} = setup(t)
    saved.set(key,'{')
    const fresh = await loadAdventure()
    assert(fresh.warning && !fresh.started)
    saved.set(key,JSON.stringify([data.missionId,data.photo.clueId,'unknown']))
    assert.equal((await loadAdventure()).points,0)
    saved.set(key,JSON.stringify([data.missionId,data.stepId,data.stepId,'unknown']))
    assert.equal((await loadAdventure()).points,100)
})

test('Blockerad lagring varnar men hindrar inte uppdraget',async t => {
    setup(t)
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){ throw new Error() }})
    const adventure = await loadAdventure()
    assert(adventure.warning)
    adventure.offer()
    adventure.accept()
    adventure.start()
    adventure.answer(1)
    adventure.collect()
    assert(adventure.warning)
    assert.equal(adventure.points,150)
})

test('Saknad fil, motstridigt facit, tom källa och delade ID:n avvisas',async t => {
    const {data} = setup(t)
    fetch.mock.mockImplementationOnce(async () => new Response(null,{status:404}))
    await assert.rejects(loadAdventure,/hämtas/)
    data.buoy = 6
    await assert.rejects(loadAdventure,/ogiltigt/)
    data.buoy = content.buoy
    data.choices[0].correct = true
    await assert.rejects(loadAdventure,/ogiltigt/)
    data.choices[0].correct = false
    data.photo.source = ' '
    await assert.rejects(loadAdventure,/ogiltigt/)
    data.photo.source = content.photo.source
    data.stepId = data.missionId
    await assert.rejects(loadAdventure,/ogiltigt/)
})

test('Första anropet väntar tio spelade sekunder och kräver ett svar, inte bara tid',async t=>{
    const {saved} = setup(t)
    const game = await loadAdventure()
    assert.ok(game.waitingForCall)
    assert.ok(!game.advanceFirstCall(9.75))
    assert.ok(!game.advanceFirstCall(0))
    assert.ok(game.advanceFirstCall(.25))
    assert.ok(!game.advanceFirstCall(30))
    assert.ok(game.incomingCall && !game.unlocked && !game.offered)
    game.answerFirstCall()
    assert.ok(!game.incomingCall && !game.waitingForCall && !game.unlocked)
    assert.equal(saved.size,0)
    game.offer()
    const returning = await loadAdventure()
    assert.ok(!returning.waitingForCall && !returning.advanceFirstCall(11))
    returning.accept()
    const accepted = await loadAdventure()
    assert.ok(accepted.unlocked && !accepted.advanceFirstCall(15) && !accepted.incomingCall)
})

test('AI-BOB kan lämnas och återupptas utan att öppna tavlan före acceptans',async t=>{
    setup(t)
    let game = await loadAdventure()
    game.accept()
    game.start()
    assert(!game.unlocked && !game.started)
    game.offer()
    game = await loadAdventure()
    assert(game.offered && !game.unlocked)
    game.accept()
    game.accept()
    game = await loadAdventure()
    assert(game.unlocked && !game.started && !game.points)
    game.start()
    assert(game.started)
})

test('Flaskan låses upp först när AI-BOBs meddelande öppnas och kan bara tas en gång',async t=>{
    setup(t)
    let game = await loadAdventure()
    game.offer()
    game.accept()
    game.acknowledge()
    assert(!game.bottleAvailable && !game.discoverBottle())
    game.start()
    game.answer(1)
    game.collect()
    assert(!game.discoverBottle())
    assert(game.transmit(true))
    game = await loadAdventure()
    assert(game.unread && !game.bottleAvailable && !game.discoverBottle())
    game.acknowledge()
    game = await loadAdventure()
    assert(game.bottleAvailable && game.discoverBottle())
    assert(!game.bottleAvailable && !game.discoverBottle())
    game = await loadAdventure()
    assert(game.bottleFound && !game.bottleAvailable)
    assert.equal(game.points,150)
})

test('Äldre H1-sparningar fortsätter utan AI-BOB-krav',async t=>{
    const {saved,data} = setup(t)
    const steps = [data.missionId,data.stepId,data.photo.clueId]
    for (const [i,points] of [0,100,150].entries()) {
        saved.set(key,JSON.stringify(steps.slice(0,i+1)))
        const game = await loadAdventure()
        assert(game.unlocked)
        assert.equal(game.points,points)
        assert.equal(game.found,i===2)
    }
})

test('Radion sänder först ombord efter fotot, en gång även över omladdningar',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify([data.missionId,data.stepId]))
    let game = await loadAdventure()
    assert(!game.transmit(true))
    game.collect()
    assert(!game.transmit(false))
    assert(game.transmit(true) && game.unread)
    game = await loadAdventure()
    assert(game.unread && !game.transmit(true))
    game.acknowledge()
    game = await loadAdventure()
    assert(game.received && !game.unread && !game.transmit(true))
    assert.equal(game.points,150)
})

test('Bara öppnat radiomeddelande kvitteras, även när flasktipset kommer före Ändebol',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify([data.missionId,data.stepId,data.photo.clueId]))
    let game = await loadAdventure()
    assert(game.transmit(true) && game.transmitTrail())
    game = await loadAdventure()
    assert.equal(game.unreadCount,2)
    const messages = ['radio-bottle','radio-trail','radio-work']
    assert.deepEqual(game.newestFirst(messages),['radio-trail','radio-bottle'])
    game.acknowledge('radio-trail')
    game = await loadAdventure()
    assert.equal(game.unreadCount,1)
    assert(game.unread && !game.trailUnread && !game.discoverBottle())
    assert.deepEqual(game.newestFirst(messages),['radio-trail','radio-bottle'])
    game.acknowledge('radio-bottle')
    assert(game.discoverBottle())
    assert.equal((await loadAdventure()).unreadCount,0)
})

test('Fynd i fri ordning överlever fler sparningar utan att ogiltiga steg återinförs',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify(['bo-accepted','booking-03','planned-03','service-card',
        'inventory-05','unknown',data.missionId,data.stepId,data.photo.clueId]))
    const game = await loadAdventure()
    game.startSorting()
    for (const item of data.recycling.items) game.sort(item.id,item.bin)
    game.collectSketch()
    const ids = ['white-shutters',data.photo.clueId,'inventory-05','service-card','unknown']
    assert.deepEqual((await loadAdventure()).newestFirst(ids),['white-shutters',data.photo.clueId,'service-card'])
})

test('En redan hittad flaskpost utlöser inte ett inaktuellt tips',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify([data.missionId,data.stepId,data.photo.clueId,'bottle-01']))
    const game = await loadAdventure()
    assert(!game.transmit(true) && !game.unread && game.bottleFound)
    assert.equal(game.points,150)
})

test('Sortering kan avbrytas, byta ö och återupptas utan dubbla poäng',async t=>{
    const {data} = setup(t)
    let game = await loadAdventure()
    game.startSorting()
    assert(!game.sorting && !game.mission)
    game.discoverGold()
    game.offer()
    game.accept()
    game.startSorting()
    const [first,...others] = data.recycling.items
    assert(!game.sort(first.id,others[0].bin))
    assert(game.sort(first.id,first.bin))
    assert(!game.sort(first.id,first.bin))
    game.collectSketch()
    assert(!game.sketchFound && !game.points)
    game.select('village')
    game = await loadAdventure()
    assert.equal(game.mission,'village')
    assert(game.goldFound && game.sorted.has(first.id))
    game.start()
    game.answer(1)
    game.select('andebol')
    game = await loadAdventure()
    assert.equal(game.mission,'andebol')
    assert(game.corrected)
    for (const item of others) assert(game.sort(item.id,item.bin))
    game = await loadAdventure()
    assert.equal(game.points,200)
    game.collectSketch()
    game.collectSketch()
    assert.equal(game.mission,'village')
    assert.equal(game.points,250)
    game.collect()
    game = await loadAdventure()
    assert.equal(game.evidence,2)
    assert.equal(game.points,300)
    assert(game.mission==='english' && !game.transmitTrail())
    assert(game.transmit(true))
})

test('Äldre foto öppnar Ändebol utan flaskkrav, radio och skiss är oberoende',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify([data.missionId,data.stepId,data.photo.clueId,'white-shutters','carton']))
    let game = await loadAdventure()
    assert.equal(game.mission,'andebol')
    assert(!game.sketchFound && !game.sorted.size)
    assert(game.transmitTrail())
    game = await loadAdventure()
    assert(game.trailUnread && !game.transmitTrail())
    game.acknowledge()
    assert(!game.bottleAvailable)
    game.startSorting()
    for (const item of data.recycling.items) game.sort(item.id,item.bin)
    game.collectSketch()
    game = await loadAdventure()
    assert(!game.trailUnread && game.trailReceived)
    assert.equal(game.points,300)
})

test('Trasig sorteringsguide och dubbla bojar avvisas före start',async t=>{
    const {data} = setup(t)
    data.recycling.buoy = data.buoy
    await assert.rejects(loadAdventure,/Miljörummets/)
    data.recycling.buoy = content.recycling.buoy
    data.recycling.items[1].id = 'carton'
    await assert.rejects(loadAdventure,/Miljörummets/)
})

test('Arbetsordern kräver möte, bokning och rätt status; nyckeln är en fristående souvenir',async t=>{
    const {data} = setup(t)
    let game = await loadAdventure()
    game.discoverKey()
    game.readBooking()
    assert(!game.bookingRead && !game.points)
    game.offer()
    game.accept()
    game.select('english')
    assert(!game.confirmStatus(data.service.correct))
    game.readBooking()
    game = await loadAdventure()
    assert.equal(game.mission,'english')
    assert(game.keyFound && game.bookingRead)
    assert(!game.confirmStatus(data.service.statuses[0]))
    game.collectCard()
    assert(!game.cardFound && !game.points)
    assert(game.confirmStatus(data.service.correct))
    game = await loadAdventure()
    assert.equal(game.points,100)
    game.collectCard()
    game.collectCard()
    assert.equal(game.points,150)
    assert.equal(game.mission,'village')
})

test('300 sparade poäng leder till Engelska huset utan krav på hemligheter',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify([data.missionId,data.stepId,data.photo.clueId,'sorting-02','carton','glass','plastic','white-shutters','service-card']))
    let game = await loadAdventure()
    assert.equal(game.points,300)
    assert.equal(game.mission,'english')
    assert(game.transmitWork())
    game = await loadAdventure()
    assert(game.workUnread && !game.transmitWork())
    game.acknowledge()
    game.readBooking()
    game.confirmStatus(data.service.correct)
    game.collectCard()
    game = await loadAdventure()
    assert(!game.workUnread && game.mission==='laundry' && game.cardFound)
    assert.equal(game.evidence,3)
    assert.equal(game.points,450)
})


test('Ekan kräver precis rätt underlag och sparar enbart löst steg och registrerat fynd',async t=>{
    const {saved} = setup(t)
    let game = await loadAdventure()
    const right = new Set(['day','time','place'])
    game.startLaundry()
    game.prepareNotice(right)
    game.collectRegister()
    assert(!game.noticeReady && !game.registerFound)
    game.discoverCoffee()
    game.offer()
    game.accept()
    game.startLaundry()
    const wrong = game.prepareNotice(new Set(['place','time','phone']))
    assert.deepEqual(wrong.missing.map(f=>f.id),['day'])
    assert.deepEqual(wrong.extra,['phone'])
    assert.deepEqual(game.prepareNotice(new Set([...right,'register'])).extra,['register'])
    game.prepareNotice(new Set([...right,'list']))
    game.collectRegister()
    assert(!game.registerFound && !game.points)
    assert(!saved.get(key).includes('phone'))
    game = await loadAdventure()
    assert(game.coffeeFound && game.washing && !game.noticeReady)
    assert.equal(game.mission,'laundry')
    game.prepareNotice(right)
    game = await loadAdventure()
    assert(game.noticeReady && !game.registerFound)
    assert.equal(game.points,100)
    game.collectRegister()
    game.collectRegister()
    game = await loadAdventure()
    assert.equal(game.points,150)
    assert.equal(game.mission,'village')
    assert(game.registerFound && game.coffeeFound)
})

test('Äldre tre fynd öppnar Tallön och AI-BOBs tips utan krav på kaffekoppen',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify([data.missionId,data.stepId,data.photo.clueId,'sorting-02','carton','plastic','glass',
        'white-shutters','booking-03','planned-03','service-card','register-04','notice-04']))
    let game = await loadAdventure()
    assert.equal(game.points,450)
    assert.equal(game.mission,'laundry')
    assert(game.transmitLaundry())
    game = await loadAdventure()
    assert(game.laundryUnread && !game.transmitLaundry())
    game.acknowledge()
    game.startLaundry()
    game.prepareNotice(new Set(['place','day','time']))
    game.collectRegister()
    game = await loadAdventure()
    assert.equal(game.points,600)
    assert.equal(game.evidence,4)
    assert(game.mission==='archive' && !game.coffeeFound && !game.laundryUnread && game.laundryReceived)
})

test('Tvättstugan får inte dela boj eller ha tvetydiga kategorier',async t=>{
    const {data} = setup(t)
    data.laundry.buoy = data.service.buoy
    await assert.rejects(loadAdventure,/Tvättstugans/)
    data.laundry.buoy = content.laundry.buoy
    data.laundry.fields[1].id = data.laundry.fields[0].id
    await assert.rejects(loadAdventure,/Tvättstugans/)
})


test('Arkivplattan kräver rätt källor, instruktion och båda markeringarna även efter avbrott',async t=>{
    const {saved} = setup(t)
    const pair = new Set(['receipt','inventory'])
    let game = await loadAdventure()
    game.discoverChair()
    game.startArchive()
    assert(!game.chooseSources(pair))
    game.offer()
    game.accept()
    game.startArchive()
    assert(!game.chooseSources(new Set(['receipt'])))
    assert(!game.chooseSources(new Set([...pair,'plan'])))
    assert(!game.instruct(1))
    assert(game.chooseSources(pair))
    game = await loadAdventure()
    assert(game.chairFound && game.mission==='archive' && game.sourcesReady)
    assert(!game.instruct(0))
    game.mark('receipt','Låda 17')
    assert(!game.marked('receipt'))
    assert(game.instruct(1))
    assert(!game.mark('receipt','Låda 18'))
    assert(!game.mark('inventory','Låda 16'))
    assert(!game.marked('inventory') && !game.marked('receipt'))
    game.mark('inventory','Låda 17')
    game.compare()
    game.collectInventory()
    assert(!game.linked && !game.inventoryFound && !game.points)
    const partial = saved.get(key)
    saved.set(key,JSON.stringify([...JSON.parse(partial).steps,'linked-05','inventory-05']))
    game = await loadAdventure()
    assert(game.marked('inventory') && !game.linked && !game.inventoryFound)
    game.mark('receipt','Låda 17')
    game.compare()
    game = await loadAdventure()
    assert.equal(game.points,100)
    game.collectInventory()
    game.collectInventory()
    assert.equal(game.points,150)
    assert.equal(game.mission,'village')
})

test('600 poäng från C.3 ger ett radiotips och kräver inget omspel',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify([data.missionId,data.stepId,data.photo.clueId,'sorting-02','carton','plastic','glass',
        'white-shutters','booking-03','planned-03','service-card','laundry-04','notice-04','register-04']))
    let game = await loadAdventure()
    assert.equal(game.points,600)
    assert.equal(game.mission,'archive')
    assert(game.transmitArchive())
    game = await loadAdventure()
    assert(game.archiveUnread && !game.transmitArchive())
    game.acknowledge()
    assert(!(await loadAdventure()).archiveUnread)
})

test('Speltid följer start, synlighet och pausmeny oberoende av rendering och omladdning',async t=>{
    const {saved} = setup(t)
    let now = 0, changed, tick
    t.mock.method(performance,'now',()=>now)
    const doc = Object.assign(new EventTarget(),{hidden:false})
    const win = Object.assign(new EventTarget(),{setInterval(fn){tick=fn;return 1}})
    const pause = {open:false}
    for (const [name,value] of Object.entries({document:doc,window:win,MutationObserver:class {
        constructor(fn){changed=fn}
        observe(target){assert.equal(target,pause)}
    }})) {
        const original = Object.getOwnPropertyDescriptor(globalThis,name)
        t.after(()=>{ if (original) Object.defineProperty(globalThis,name,original); else delete globalThis[name] })
        Object.defineProperty(globalThis,name,{configurable:true,value})
    }
    const game = await loadAdventure()
    const play = playSession(game,pause)
    now = 5000
    assert(!saved.has(key))
    play(true)
    now += 15000
    tick()
    assert.equal((await loadAdventure()).clock.elapsed,15000)
    pause.open = true; changed()
    now += 9000
    doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange'))
    pause.open = false; changed()
    now += 10000
    doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange'))
    now += 1000
    win.dispatchEvent(new Event('pagehide'))
    now += 50000
    win.dispatchEvent(new Event('pageshow'))
    now += 2000
    play(false)
    now += 86400000
    const restored = await loadAdventure()
    assert.equal(restored.clock.elapsed,18000)
    restored.checkpoint(true)
    now += 500
    assert.equal(restored.clock.elapsed,18500)
})

test('Alla 120 uppdragsordningar ger fem fynd och 750 poäng utan hemligheter',async t=>{
    const {data} = setup(t)
    function* orders(ids) {
        if (!ids.length) yield []
        for (const id of ids) for (const rest of orders(ids.filter(i=>i!==id))) yield [id,...rest]
    }
    const all = [...orders((await loadAdventure()).missions)]
    assert.equal(all.length,120)
    for (const order of all) {
        let game = await loadAdventure()
        assert(game.waitingForCall && !game.evidence && !game.finale.available)
        game.checkpoint(true)
        game.offer()
        game.accept()
        for (const [i,id] of order.entries()) {
            game.select(id)
            assert.equal(game.mission,id)
            switch (id) {
                case 'village': game.start(); game.answer(1); game.collect(); break
                case 'andebol':
                    game.startSorting()
                    for (const item of data.recycling.items) game.sort(item.id,item.bin)
                    game.collectSketch()
                    break
                case 'english': game.readBooking(); game.confirmStatus(data.service.correct); game.collectCard(); break
                case 'laundry': game.startLaundry(); game.prepareNotice(new Set(['day','time','place'])); game.collectRegister(); break
                case 'archive':
                    game.startArchive()
                    game.chooseSources(new Set(['receipt','inventory']))
                    game.instruct(1)
                    game.mark('receipt','Låda 17')
                    game.mark('inventory','Låda 17')
                    game.compare()
                    game.collectInventory()
                    break
            }
            game = await loadAdventure()
            assert.equal(game.points,(i+1)*150)
            assert.equal(game.evidence,i+1)
            assert.equal(game.islandMystery,i===2 || i===3 ? data.finale.turn : undefined)
            assert.equal(game.finale.available,i===4)
        }
        assert.equal(game.mission,undefined)
        const end = game.finale
        assert(end.chooseHouse('Lotsvillan') && end.chooseSource('service-card') && end.reveal())
        assert(end.take('case-b') && end.seeLighthouse() && end.explain(1))
        assert.equal(game.points,1000)
        assert(game.restart())
    }
})

test('Arkivet avvisar dubbla lådnummer och ett kvitto utan matchning',async t=>{
    const {data} = setup(t)
    data.archive.rows[0].box = data.archive.link
    await assert.rejects(loadAdventure,/Arkivets/)
    data.archive.rows[0].box = 'Låda 16'
    data.archive.link = 'Låda 99'
    await assert.rejects(loadAdventure,/Arkivets/)
})

const originals = ['move-notice','notice-corrected','red-roof','sorting-02','carton','plastic','glass',
    'white-shutters','booking-03','planned-03','service-card','laundry-04','notice-04','register-04',
    'archive-05','sources-05','instruction-05','mark-receipt','mark-inventory','linked-05','inventory-05']

test('Sluttiden fryses vid rätt svar. Omstart isolerar AI-bonus, utflykter och föregående medalj',async t=>{
    const {saved,data} = setup(t)
    let now = 0
    t.mock.method(performance,'now',()=>now)
    const steps = [...originals,'house-matched','source-matched','cove-open','drawing-taken','lighthouse-seen','gold-02','side-7','bonus-7']
    saved.set(key,JSON.stringify({steps,elapsed:1476000,known:true}))
    const game = await loadAdventure()
    assert(!game.restart())
    game.checkpoint(true)
    for (const q of questionIds(1)) game.bonus.credit(1,q)
    const original = saved.get(course)
    assert(!game.finale.explain(0))
    now += 2852000
    assert(game.finale.explain(1))
    now += 100000
    game.checkpoint(true)
    assert(game.side.accept(6) && game.side.pickup())
    assert(game.side.finish(6,'ekan'))
    const finished = await loadAdventure()
    assert.deepEqual(finished.outcome,{points:1000,outings:100,ai:100,time:4328000})
    assert.equal(formatTime(finished.outcome.time),'1 tim 12 min 08 sek')
    assert(finished.restart() && !finished.restart())
    assert(game.side.accept(9))
    const fresh = await loadAdventure()
    assert.deepEqual(fresh.previous,finished.outcome)
    assert(!fresh.goldFound && !fresh.side.selected && !fresh.outcome && fresh.waitingForCall)
    assert.equal(fresh.points+fresh.side.bonus+fresh.bonus.score+fresh.clock.elapsed,0)
    fresh.offer(); fresh.accept()
    for (const id of [6,7,8,9,10]) assert(fresh.side.accept(id))
    assert(fresh.side.pickup())
    for (const i of [0,1,2]) assert(fresh.side.gather(i))
    for (const [i,answer] of ['ekan','english',data.outings.signal,'recycling',data.outings.caption].entries()) assert(fresh.side.finish(i+6,answer))
    for (const id of fresh.bonus.ids) for (const q of questionIds(id)) fresh.bonus.credit(id,q)
    const again = await loadAdventure()
    assert.equal(again.side.bonus,500)
    assert.equal(again.bonus.score,1000)
    assert.equal(saved.get(course),original)
    assert.deepEqual(again.previous,finished.outcome)
})

test('Äldre sparning saknar fullständig tid och nekad omstart behåller medaljen',async t=>{
    const {saved} = setup(t)
    saved.set(key,JSON.stringify([...originals,'house-matched','source-matched','cove-open','drawing-taken','lighthouse-seen']))
    const game = await loadAdventure()
    game.checkpoint(true)
    assert(game.finale.explain(1))
    const restored = await loadAdventure()
    assert.equal(formatTime(restored.outcome.time),'Fullständig tid saknas')
    t.mock.method(localStorage,'setItem',()=>{throw Error('quota')})
    assert(!restored.restart())
    assert((await loadAdventure()).finale.finished)
    assert.equal(formatTime(1476999),'24 min 36 sek')
})

test('Sundsvik syns först efter fem fynd, rätt hus, rätt källa och uttryckligt avslöjande',async t=>{
    const {saved} = setup(t)
    saved.set(key,JSON.stringify(originals))
    let game = await loadAdventure()
    assert.equal(game.points,750)
    assert(!game.finale.revealed && !game.finale.take('case-b'))
    assert(!game.finale.chooseHouse('Fyren på Fyrön'))
    assert(!game.finale.chooseSource('service-card'))
    assert(game.finale.chooseHouse('Lotsvillan'))
    game = await loadAdventure()
    assert(game.finale.houseMatched && !game.finale.reveal())
    assert(!game.finale.chooseSource('inventory-05'))
    assert(game.finale.chooseSource('service-card'))
    game = await loadAdventure()
    assert(game.finale.solved && !game.finale.revealed)
    assert(game.finale.reveal() && !game.finale.reveal())
    game = await loadAdventure()
    assert(game.finale.revealed && !game.finale.take('case-a') && !game.finale.seeLighthouse())
    assert(game.finale.take('case-b') && !game.finale.take('case-b'))
    game = await loadAdventure()
    assert(game.finale.carrying && !game.finale.explain(1))
    assert(game.finale.seeLighthouse() && !game.finale.seeLighthouse())
    game = await loadAdventure()
    assert(game.finale.carrying && game.finale.lighthouseSeen && !game.finale.explain(0))
    assert.equal(game.points,750)
    assert(game.finale.explain(1) && !game.finale.explain(1))
    game = await loadAdventure()
    assert(game.finale.finished && !game.finale.carrying && game.finale.revealed)
    assert.equal(game.points,1000)
})

test('Finalmusiken hör till den öppnade farleden fram till första landstigningen',async t=>{
    const {saved} = setup(t)
    saved.set(key,JSON.stringify([...originals,'house-matched','source-matched','cove-landed']))
    const game = await loadAdventure()
    game.landAtCove()
    assert.ok(!game.passagePending)
    assert.ok(game.finale.reveal() && game.passagePending)
    const resumed = await loadAdventure()
    assert.ok(resumed.passagePending)
    resumed.landAtCove()
    const landed = await loadAdventure()
    assert.ok(!landed.passagePending && landed.finale.take('case-b'))
    assert.equal(landed.points,750)
    saved.set(key,JSON.stringify([...originals,'house-matched','source-matched','cove-open','drawing-taken']))
    assert.ok(!(await loadAdventure()).passagePending)
})

test('Äldre medalj behålls utan fönstersteget men kräver ritningen',async t=>{
    const {saved} = setup(t)
    const legacy = [...originals,'house-matched','source-matched','cove-open','register-fixed']
    saved.set(key,JSON.stringify(legacy))
    let game = await loadAdventure()
    assert(!game.finale.lighthouseSeen && !game.finale.finished)
    assert.equal(game.points,750)
    saved.set(key,JSON.stringify([...legacy.slice(0,-1),'drawing-taken','register-fixed']))
    game = await loadAdventure()
    assert(game.finale.finished && !game.finale.explain(1))
    assert.equal(game.points,1000)
})

test('Saknat original eller hoppade steg kan inte ge medalj eller öppna Sundsvik',async t=>{
    const {saved} = setup(t)
    for (const missing of ['red-roof','white-shutters','service-card','register-04','inventory-05','source-matched']) {
        saved.set(key,JSON.stringify([...originals,'house-matched','source-matched','cove-open','drawing-taken','register-fixed'].filter(id=>id!==missing)))
        const game = await loadAdventure()
        assert(!game.finale.revealed && !game.finale.finished && game.points<=750)
    }
})

test('Huskorten kräver samtliga ledtrådar och tillåter inte två lösningar',async t=>{
    const {data} = setup(t)
    const houses = data.finale.houses
    const game = await loadAdventure()
    const {clues} = data.finale
    assert.deepEqual(houses.filter(h=>game.finale.mismatch(h.name)===-1).map(h=>h.name),['Lotsvillan'])
    for (const [i,trait] of clues.entries()) {
        assert(houses.filter(h=>h.traits[i]===trait).length<=houses.length/2)
        assert(houses.some(h=>h.traits[i]!==trait && h.traits.every((value,j)=>i===j || value===clues[j])))
    }
    houses[0].traits = houses[1].traits
    await assert.rejects(loadAdventure,/kännetecken/)
    houses[0].traits = data.finale.clues
    await assert.rejects(loadAdventure,/kännetecken/)
})


test('Boj 6: paketet återupptas utan att huvudmålet eller kursens poäng påverkas',async t=>{
    const {saved} = setup(t)
    saved.set(course,'orörd')
    let game = await loadAdventure()
    assert(!game.side.accept(6))
    game.offer(); game.accept(); game.select('english')
    game.side.follow(6)
    assert(!game.side.pickup())
    assert(game.side.accept(6))
    assert(!game.side.finish(6,'ekan'))
    assert(game.side.pickup() && !game.side.pickup())
    game = await loadAdventure()
    assert(game.side.carrying && game.side.selected===6)
    assert(game.side.finish(6,'ekan') && !game.side.finish(6,'ekan'))
    game = await loadAdventure()
    assert(!game.side.selected && !game.side.carrying && !game.side.accept(6))
    assert.equal(game.mission,'english')
    assert.equal(game.side.bonus,100)
    assert.equal(game.points,0)
    assert.equal(saved.get(course),'orörd')
})


test('Fem samtidiga utflykter efter medaljen: avbrott, felsvar och 500 separata bonuspoäng',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify([...originals,'house-matched','source-matched','cove-open','drawing-taken','register-fixed']))
    let game = await loadAdventure()
    for (let i=6;i<=10;i++) assert(game.side.accept(i))
    assert(game.side.pickup())
    assert(game.side.searching)
    game.side.revealPhoto()
    assert(game.side.gather(2) && !game.side.gather(2) && !game.side.gather(3))
    assert(!game.side.finish(9,'recycling'))
    assert(!game.side.finish(7,'village') && !game.side.finish(8,'Fika') && !game.side.finish(10,'Invigd 3 juni'))
    game = await loadAdventure()
    assert(!game.side.searching && game.side.active(7))
    assert(game.side.carrying && game.side.collected(2) && game.side.count===1)
    assert.equal(game.side.selected,10)
    assert(game.side.finish(10,data.outings.caption))
    assert(!game.side.selected)
    game.side.follow(9)
    assert(game.side.gather(1) && game.side.gather(0))
    game = await loadAdventure()
    assert(game.side.finish(9,'recycling'))
    assert(game.side.finish(6,'ekan') && game.side.finish(7,'english') && game.side.finish(8,data.outings.signal))
    game = await loadAdventure()
    assert.equal(game.side.bonus,500)
    assert.equal(game.points,1000)
    assert(game.finale.finished && !game.side.carrying)
    assert(!game.side.finish(10,data.outings.caption) && !game.side.gather(0))
})

test('Saknade delsteg eller okända bonus-ID:n ger inga poäng',async t=>{
    const {saved,data} = setup(t)
    saved.set(key,JSON.stringify(['bo-accepted','bonus-7','side-6','bonus-6','side-9','trash-2','trash-2','bonus-9','side-11','bonus-11']))
    const game = await loadAdventure()
    assert.equal(game.side.bonus,0)
    assert.equal(game.side.count,1)
    assert(!game.side.accept(11))
    data.excursions[2].buoy=6
    await assert.rejects(loadAdventure,/Utflykternas/)
})
