import inactive from './inactive.json' with { type: 'json' }

export type Question = {
    id: string
    type: 'single_select' | 'multi_select' | 'true_false' | 'comparison'
    prompt: string
    options: { id: string, text: string }[]
    correctOptionIds: string[]
    feedbackCorrect: string
    feedbackIncorrect: string
}

export type Lesson = {
    id: string
    order: number
    title: string
    intro: string
    points: number
    questions: Question[]
}

export const pointsPerLesson = 100
export const allQuestionIds = (id: number) => [1,2,3].map(n => `b${String(id).padStart(2,'0')}-q0${n}`)
const disabled:Readonly<Record<number,string>> = inactive
export function questionIds(id:number) {
    return allQuestionIds(id).filter(q => q !== disabled[id])
}

export function activeLesson(lesson:Lesson):Lesson {
    const ids = questionIds(lesson.order)
    const questions = lesson.questions.filter(q=>ids.includes(q.id))
    if (questions.length!==2) throw new Error('Förväntade två aktiva frågor')
    return {...lesson,questions}
}

const name = (id: number) => 'buoy-' + String(id).padStart(2,'0')
const nonempty = (v: unknown) => typeof v === 'string' && v.trim().length > 0

export function validateLesson(data: unknown, id: number): Lesson {
    const lesson = data as Lesson
    const expected = new Set(allQuestionIds(id))
    if (lesson?.id !== name(id) || lesson.order !== id || !nonempty(lesson.title) ||
        !nonempty(lesson.intro) || lesson.points !== pointsPerLesson ||
        !Array.isArray(lesson.questions) || lesson.questions.length !== expected.size) {
        throw new Error('Ogiltigt innehåll för lektion ' + id)
    }
    for (const q of lesson.questions) {
        if (!expected.delete(q?.id) || !nonempty(q.prompt) || !nonempty(q.feedbackCorrect) ||
            !nonempty(q.feedbackIncorrect) || !Array.isArray(q.options) || q.options.length < 2 ||
            !Array.isArray(q.correctOptionIds) ||
            !['single_select','multi_select','true_false','comparison'].includes(q.type)) {
            throw new Error('Ogiltig fråga i lektion ' + id)
        }
        const options = new Set(q.options.map(o => o.id))
        const correct = new Set(q.correctOptionIds)
        if (q.options.some(o => !nonempty(o.id) || !nonempty(o.text)) ||
            options.size !== q.options.length || correct.size !== q.correctOptionIds.length ||
            q.correctOptionIds.some(k => !options.has(k)) ||
            (q.type === 'multi_select' ? correct.size < 2 : correct.size !== 1) ||
            (q.type === 'comparison' && options.size !== 2) ||
            (q.type === 'true_false' && (options.size !== 2 || !options.has('true') || !options.has('false')))) {
            throw new Error('Ogiltiga svarsalternativ i ' + q.id)
        }
    }
    return lesson
}

export function isCorrect(question: Question, selected: Set<string>) {
    return selected.size === question.correctOptionIds.length &&
        question.correctOptionIds.every(id => selected.has(id))
}

export class Course {
    private lessons = new Map<number,Lesson>()

    get(id:number) {
        return this.lessons.get(id)
    }

    async load(id:number) {
        try {
            const url = new URL(import.meta.env.BASE_URL + 'courses/ai-introduktion/' + name(id) + '.json',document.baseURI)
            const response = await fetch(url,{signal:AbortSignal.timeout(10000),cache:'no-cache'})
            if (!response.ok) throw new Error('HTTP ' + response.status)
            this.lessons.set(id,activeLesson(validateLesson(await response.json(),id)))
        } catch (error) {
            console.warn('Kunde inte läsa lektion ' + id,error)
        }
    }
}
