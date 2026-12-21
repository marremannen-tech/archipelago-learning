import { Course, isCorrect, pointsPerLesson, type Lesson } from '../education/course'
import { type Progress, bonusLessons, bonusStatus } from '../education/progress'
import { action, node as element } from './adventure-elements'

export function stationPanel(progress:Progress,changed:()=>void) {
    const markers = {ids:Object.keys(bonusLessons).map(Number), started:new Set<number>(), completed:new Set<number>()}
    const course = new Course()
    const dialog = document.querySelector<HTMLDialogElement>('#lesson')!
    const title = dialog.querySelector('h1')!
    const kicker = dialog.querySelector('small')!
    const content = dialog.querySelector<HTMLElement>('#content')!
    const award = document.querySelector<HTMLButtonElement>('#award')!
    const format = new Intl.NumberFormat('sv-SE')
    let session = 0
    function refresh() {
        markers.started.clear()
        markers.completed.clear()
        for (const buoy of markers.ids) {
            const status = bonusStatus(progress,buoy)
            if (status.solved) markers.started.add(buoy)
            if (status.complete) markers.completed.add(buoy)
        }
        changed()
        document.querySelector('#ai-score')!.textContent = summary()
        award.hidden = !progress.finished
        for (const notice of document.querySelectorAll<HTMLElement>('.storage')) {
            notice.hidden = !progress.warning
            notice.textContent = progress.warning
        }
    }

    function page(label:string, heading:string) {
        kicker.textContent = label
        title.textContent = heading
        content.replaceChildren()
        if (!dialog.open) dialog.showModal()
        dialog.scrollTop = 0
        title.focus({preventScroll:true})
    }

    function close() {
        dialog.close()
    }

    function medal(feedback?:HTMLElement) {
        progress.showMedal()
        refresh()
        page('UTBILDNINGEN ÄR KLAR','AI-kunnig')
        const badge = element('div','★','medal')
        badge.setAttribute('aria-hidden','true')
        if (feedback) content.append(feedback)
        content.append(badge,element('p','Du har genomfört alla tio AI-lektioner!'),
            element('p','5/5 bojar · 1 000/1 000 poäng','reward'),
            element('p','Du kan visa medaljen igen i pausmenyn.','hint'),
            action('Fortsätt resan',close))
    }

    function question(buoy:number, lessons:Lesson[], stepIndex:number, repeat:boolean) {
        const lesson = lessons[Math.floor(stepIndex/2)]
        const index = stepIndex%2
        const number = (bonusLessons[buoy].indexOf(lesson.order)*2)+index+1
        const {order:id,questions} = lesson
        const q = questions[index]
        const multi = q.type === 'multi_select'
        page(`AI-BONUS · BOJ ${buoy}${repeat ? ' · REPETITION' : ''}`,lesson.title)
        if (index === 0) content.append(element('p',lesson.intro,'intro'))
        const step = element('div',`Fråga ${number} av 4`,'step')
        const bar = element('progress')
        bar.max = 4
        bar.value = repeat ? number-1 : bonusStatus(progress,buoy).solved
        bar.setAttribute('aria-label','Klara frågor vid bojen')
        step.append(bar)

        const options = element('fieldset')
        const legend = element('legend',q.type === 'true_false' ? 'Sant eller falskt? '+q.prompt : q.prompt)
        legend.tabIndex = -1
        options.append(legend)
        const hint = multi ? 'Flera svar är rätt. Markera alla som stämmer.' : 'Välj ett svar.'
        options.append(element('div',hint,'hint'))
        const feedback = element('div','','feedback')
        feedback.setAttribute('role','status')
        const check = element('button','Kontrollera svar')
        check.disabled = true
        const inputs = q.options.map(option => {
            const choice = element('label')
            const input = element('input')
            input.type = multi ? 'checkbox' : 'radio'
            input.name = 'answer'
            input.value = option.id
            choice.append(input,element('span',option.text))
            options.append(choice)
            return input
        })
        options.onchange = () => {
            check.disabled = !inputs.some(input => input.checked)
            feedback.replaceChildren()
            check.textContent = 'Kontrollera svar'
        }
        check.onclick = () => {
            const selected = new Set(inputs.filter(input => input.checked).map(input => input.value))
            if (!isCorrect(q,selected)) {
                feedback.className = 'feedback retry'
                feedback.textContent = q.feedbackIncorrect
                check.disabled = true
                check.textContent = 'Ändra ditt svar'
                inputs[0].focus()
                feedback.scrollIntoView({block:'nearest'})
                return
            }
            options.disabled = true
            const earned = !progress.completed.has(id)
            progress.credit(id,q.id)
            refresh()
            bar.value = repeat ? number : bonusStatus(progress,buoy).solved
            feedback.className = 'feedback correct'
            feedback.replaceChildren(element('b','Rätt svar! '),document.createTextNode(q.feedbackCorrect))
            const next = lessons.flatMap(l=>l.questions).findIndex((item,i)=>i>stepIndex && (repeat || !progress.solved.has(item.id)))
            if (earned && progress.completed.has(id)) feedback.append(element('div',`Lektion klar · +${pointsPerLesson} AI-poäng`,'reward'))
            if (next<0 && progress.finished && !progress.medalShown) return medal(feedback)
            check.textContent = next<0 ? 'Fortsätt resan' : 'Nästa fråga'
            check.onclick = next<0 ? close : () => question(buoy,lessons,next,repeat)
            check.focus()
            check.scrollIntoView({block:'nearest'})
        }
        content.append(step,options,feedback,check)
        if (index > 0) legend.focus({preventScroll:true})
    }

    function summary() {
        return `AI-bonus · ${markers.completed.size}/5 bojar · ${format.format(progress.score)} / 1 000 AI-poäng`
    }

    async function open(buoy:number) {
        if (dialog.open) return
        const current = ++session
        const {lessons:ids,complete} = bonusStatus(progress,buoy)
        page('BOJ '+buoy,'Hämtar frågor…')
        await Promise.all(ids.filter(id=>!course.get(id)).map(id=>course.load(id)))
        if (!dialog.open || session!==current) return
        const lessons = ids.map(id=>course.get(id)).filter((l):l is Lesson=>!!l)
        if (lessons.length!==ids.length) {
            page('BOJ '+buoy,'Frågorna kunde inte läsas')
            content.append(element('p','Försök igen eller stäng rutan och fortsätt resan.'),
                action('Försök igen',()=>{ close(); void open(buoy) }))
            return
        }
        const index = complete ? 0 : lessons.flatMap(l=>l.questions).findIndex(q=>!progress.solved.has(q.id))
        question(buoy,lessons,index,complete)
    }

    dialog.querySelector('#leave')!.addEventListener('click',close)
    award.addEventListener('click',()=>medal())
    const reset = document.querySelector<HTMLButtonElement>('#reset-course')!
    const confirm = document.querySelector<HTMLElement>('#confirm-reset')!
    const cancel = document.querySelector<HTMLButtonElement>('#cancel-reset')!
    function confirmReset(show:boolean) {
        reset.hidden = show
        confirm.hidden = !show
        if (show) cancel.focus()
        else reset.focus()
    }
    reset.onclick = () => confirmReset(true)
    cancel.onclick = () => confirmReset(false)
    document.querySelector('#erase')!.addEventListener('click',()=>{
        progress.reset()
        refresh()
        confirmReset(false)
    })
    document.querySelector('#pause-menu')!.addEventListener('close',()=>{
        confirm.hidden = true
        reset.hidden = false
    })

    refresh()
    return {dialog, markers, get score(){return progress.score}, open, status:(id:number)=>bonusStatus(progress,id)}
}
