import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { activeLesson, isCorrect, validateLesson } from '../src/education/course.ts'
import { Progress, bonusLessons, bonusStatus } from '../src/education/progress.ts'

const ids = Array.from({length:10},(_,i) => i+1)
const lessons = ids.map(id => {
    const file = 'buoy-' + String(id).padStart(2,'0') + '.json'
    return validateLesson(JSON.parse(readFileSync('public/courses/ai-introduktion/'+file,'utf8')),id)
})

function storage() {
    const data = new Map()
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
        getItem:key => data.get(key) ?? null,
        setItem:(key,value) => data.set(key,value),
        removeItem:key => data.delete(key)
    }})
    return data
}

test('Alla svarskombinationer för de 30 frågorna stämmer med facit',()=>{
    const expected = 'b true a c false abd bcd false a b true c b abd false b true a c false a a true b c a true b true acd'.split(' ')
    const questions = lessons.flatMap(l => l.questions)
    assert.equal(new Set(questions.map(q => q.id)).size,30)
    questions.forEach((question,index)=>{
        for (let mask=0; mask<2**question.options.length; mask++) {
            const chosen = question.options.filter((_,i)=>mask & (1<<i)).map(o=>o.id)
            assert.equal(isCorrect(question,new Set(chosen)),chosen.sort().join('') === expected[index])
        }
    })
})

test('Ogiltiga frågor och alternativ avvisas',()=>{
    for (const invalid of [{type:'other'}, {options:[]}, {correctOptionIds:['x']},
        {correctOptionIds:['a','b']}, {id:'b01-q02'}, {feedbackCorrect:''}]) {
        const lesson = structuredClone(lessons[0])
        Object.assign(lesson.questions[0],invalid)
        assert.throws(()=>validateLesson(lesson,1))
    }
})

test('Återupptagning, repetition, medalj och avgränsad återställning',()=>{
    const data = storage()
    data.set('graphics','high')
    let progress = new Progress(ids)
    for (const lesson of lessons.map(activeLesson).reverse()) {
        const id = lesson.order
        progress.begin(id)
        const before = progress.score
        for (const [index,q] of lesson.questions.entries()) {
            progress.credit(id,q.id)
            progress = new Progress(ids)
            assert(progress.solved.has(q.id))
            assert.equal(progress.score,before+(index===1 ? 100 : 0))
            assert.equal(progress.finished,progress.score===1000)
        }
        for (const q of lesson.questions) progress.credit(id,q.id)
        assert.equal(progress.score,before+100)
    }
    assert(!progress.medalShown)
    progress.showMedal()
    progress = new Progress(ids)
    assert(progress.medalShown)
    progress.reset()
    assert.equal(new Progress(ids).score,0)
    assert.deepEqual([...data],[['graphics','high']])
})

test('Skadad lagring, ogiltiga poäng och blockerad lagring',()=>{
    const data = storage()
    const progress = new Progress(ids)
    progress.begin(1)
    const key = [...data.keys()][0]
    data.set(key,'{')
    assert(new Progress(ids).warning)
    data.set(key,JSON.stringify({started:[1],completed:ids,solved:['fake','b01-q01'],medalShown:true}))
    const safe = new Progress(ids)
    assert.equal(safe.score,0)
    assert(!safe.medalShown)
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('blocked')}})
    const offline = new Progress(ids)
    for(const q of activeLesson(lessons[0]).questions) offline.credit(1,q.id)
    assert.equal(offline.score,100)
    assert(offline.warning)
})

test('Äldre sparningar behåller medaljen men vilande frågor ger ingen ny poäng',()=>{
    const data = storage()
    new Progress(ids).begin(1)
    const [key] = data.keys()
    const solved = lessons.flatMap(l=>l.questions.map(q=>q.id))
    data.set(key,JSON.stringify({started:ids,solved,medalShown:true}))
    const completed = new Progress(ids)
    assert.equal(completed.score,1000)
    assert(completed.medalShown)
    for (const lesson of lessons) {
        const {order:id,questions} = activeLesson(lesson)
        assert.equal(questions.length,2)
        const inactive = lesson.questions.find(q=>!questions.includes(q))
        data.set(key,JSON.stringify({started:[id],solved:[inactive.id,questions[0].id]}))
        const partial = new Progress(ids)
        assert.equal(partial.score,0)
        partial.credit(id,questions[1].id)
        assert.equal(new Progress(ids).score,100)
        assert(JSON.parse(data.get(key)).solved.includes(inactive.id))
    }
})

test('AI-bonus parar alla lektioner en gång och återupptar gamla svar oberoende av ordning',()=>{
    storage()
    const saved = new Progress(ids)
    const seen = new Set()
    for (const [buoy,pair] of Object.entries(bonusLessons)) {
        assert.ok(Number(buoy)>=1 && Number(buoy)<=5)
        assert.equal(pair.length,2)
        const [first,second] = pair.map(id=>activeLesson(lessons[id-1]))
        for (const question of second.questions) saved.credit(second.order,question.id)
        saved.credit(first.order,first.questions[0].id)
        const status = bonusStatus(new Progress(ids),Number(buoy))
        assert.equal(status.solved,3)
        assert.deepEqual(status.lessons,[first.order])
        saved.credit(first.order,first.questions[1].id)
        assert.ok(bonusStatus(saved,Number(buoy)).complete)
        for (const id of pair) {
            assert.ok(!seen.has(id))
            seen.add(id)
        }
    }
    assert.deepEqual(seen,new Set(ids))
    assert.equal(new Progress(ids).score,1000)
})
