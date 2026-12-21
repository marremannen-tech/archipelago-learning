import mix from './mix.json' with { type: 'json' }
import { rate, type samples } from './samples.ts'
import type { Landing } from '../player/landing'

type Bank = ReturnType<typeof samples>

function mixer(ctx:AudioContext, data:Bank) {
    const bank = {} as Record<keyof Bank,AudioBuffer>
    for (const name of Object.keys(data) as (keyof Bank)[]) {
        const buffer = ctx.createBuffer(1,data[name].length,rate)
        buffer.copyToChannel(data[name],0)
        bank[name] = buffer
    }
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    function play(name:keyof typeof bank, loop=false, level=1) {
        const source = ctx.createBufferSource()
        source.buffer = bank[name]
        source.loop = loop
        const gain = ctx.createGain()
        gain.gain.value = loop ? 0 : level*mix[name]
        if (!loop) source.playbackRate.value = .93+Math.random()*.14
        source.connect(gain).connect(master)
        source.start()
        return {rate:source.playbackRate,volume:gain.gain}
    }
    const motor = play('motor',true), wind = play('wind',true), water = play('water',true)
    let nextMix=0, nextCall=0, nextSplash=0
    function update(time:number,speed:number,trip:Landing|undefined,fishDistance:number,gullDistance:number,motorLevel=1) {
        const outside = trip?.ambience() ?? 1
        const land = trip?.mode==='walking'
        if (land && trip.footstep) play(trip.footstep)
        if (fishDistance<32 && time>=nextSplash) {
            play('splash',false,outside*(1-fishDistance/32))
            nextSplash=time+.8
        }
        if (time<nextMix) return
        nextMix=time+.1
        const now=ctx.currentTime
        const power = Math.min(1,Math.abs(speed)/18)
        motor.rate.setTargetAtTime(1+power*3.4,now,.12)
        motor.volume.setTargetAtTime(land ? 0 : motorLevel*mix.motor*(.34+.66*power),now,.14)
        water.volume.setTargetAtTime(outside*mix.water*(land ? .13 : .31+power*.69)*(.85+.15*Math.sin(time*1.42)),now,.28)
        wind.volume.setTargetAtTime(outside*mix.wind*(.45+.4*power+.15*Math.sin(time*.59)),now,.4)
        if (!nextCall) nextCall=time+6
        if (time>=nextCall) {
            if (land) play('bird',false,outside)
            else if (gullDistance<75) play('gull',false,1-gullDistance/75)
            nextCall=time+14+Math.random()*16
        }
    }
    function turn(index:number) {
        play('paper')
        if (index===1 || index===4) play('stamp')
        if (index===3) play('chime')
    }
    return {update,turn,play,master:master.gain,output:master}
}

export function sound(paused:()=>boolean,musicEnabled=true) {
    const enabled=document.querySelector<HTMLInputElement>('#sound-enabled')!
    const volume=document.querySelector<HTMLInputElement>('#volume')!
    const status=document.querySelector<HTMLElement>('#sound-status')!
    let context:AudioContext | undefined, audio:ReturnType<typeof mixer> | undefined
    let active=false
    let title = false
    let score:AudioBuffer | undefined
    let passage:AudioBuffer | undefined
    let requested = false, sailing = false
    let music:AudioBufferSourceNode | undefined
    let fade:GainNode | undefined
    let indicator:HTMLButtonElement | undefined
    function syncTheme() {
        if (indicator) {
            const playing = !!score && musicEnabled && context?.state==='running'
            indicator.disabled = enabled.disabled || !enabled.checked || !volume.valueAsNumber
            indicator.textContent = indicator.disabled ? '♫ Ljud av' : playing ? '♫ Stäng av musik' : '♫ Spela musik'
        }
        if (!context || !audio) return
        const next = musicEnabled ? (title ? score : sailing ? passage : undefined) : undefined
        const now = context.currentTime
        if (music && fade && music.buffer!==next) {
            fade.gain.setTargetAtTime(0,now,.065)
            if (paused() || context.state!=='running') music.stop()
            else music.stop(now+.35)
            music = undefined
            fade = undefined
        }
        if (next && !music) {
            music = context.createBufferSource()
            music.buffer = next
            music.loop = true
            fade = context.createGain()
            fade.gain.value = 0
            fade.gain.setTargetAtTime(title ? mix.theme : mix.passage,now,.35)
            music.connect(fade).connect(audio.output)
            music.start()
        }
    }
    function preparePassage() {
        if (requested || !context || !musicEnabled || enabled.disabled) return
        const ctx = context
        requested = true
        // This optional score must never interrupt gameplay or the effects mixer.
        try {
            const worker = new Worker(new URL('./generate.ts',import.meta.url),{type:'module'})
            worker.onerror = ()=>worker.terminate()
            worker.onmessage = ({data}:MessageEvent<Float32Array<ArrayBuffer>>)=>{
                worker.terminate()
                if (enabled.disabled) return
                passage = ctx.createBuffer(1,data.length,rate)
                passage.copyToChannel(data,0)
                syncTheme()
            }
            worker.postMessage('passage')
        } catch (error) {
            console.warn('Kunde inte förbereda finalmusiken.',error)
        }
    }
    let pendingRadio = false
    let pendingPage:number | undefined
    function unavailable() {
        active=false
        if (indicator) indicator.disabled=true
        enabled.checked=false
        enabled.disabled=volume.disabled=true
        status.textContent='Ljud är inte tillgängligt i den här webbläsaren.'
        void context?.close().catch(()=>{})
    }
    function sync() {
        volume.disabled=!enabled.checked
        syncTheme()
        if (!context || enabled.disabled) return
        const playing=enabled.checked && volume.valueAsNumber>0 && !document.hidden && !paused()
        audio?.master.setTargetAtTime(playing ? volume.valueAsNumber/100 : 0,context.currentTime,.025)
        if (playing===active) return
        active=playing
        if (playing) void context.resume().catch(unavailable)
        else void context.suspend().catch(unavailable)
    }
    function unlock(event?:Event) {
        // Let the music button unlock audio on click, not pointerdown, to avoid toggling it back off.
        if (indicator && event?.target===indicator) return
        if (enabled.disabled || !enabled.checked || !volume.valueAsNumber || document.hidden) return
        if (event instanceof KeyboardEvent && (event.repeat || event.ctrlKey || event.altKey || event.metaKey)) return
        if (event instanceof PointerEvent && event.type==='pointerdown' && event.pointerType!=='mouse') return
        try {
            if (!context) {
                context=new AudioContext()
                const ctx=context
                ctx.onstatechange=syncTheme
                active=true
                if (!paused()) void ctx.resume().catch(unavailable)
                const worker=new Worker(new URL('./generate.ts',import.meta.url),{type:'module'})
                worker.postMessage(title)
                worker.onerror=()=>{ worker.terminate(); unavailable() }
                worker.onmessage=({data}:MessageEvent<{bank:Bank,theme?:Float32Array<ArrayBuffer>}>)=>{
                    worker.terminate()
                    if (enabled.disabled) return
                    try {
                        audio=mixer(ctx,data.bank)
                        if (data.theme) {
                            score=ctx.createBuffer(1,data.theme.length,rate)
                            score.copyToChannel(data.theme,0)
                        }
                        sync()
                        if (active && pendingPage!==undefined) audio.turn(pendingPage)
                        pendingPage=undefined
                        if (active && pendingRadio) audio.play('radio')
                        pendingRadio=false
                    } catch { unavailable() }
                }
            } else if (active && context.state!=='running' && !paused()) {
                void context.resume().catch(unavailable)
            } else return
            sync()
        } catch { unavailable() }
    }
    if (typeof AudioContext==='undefined') unavailable()
    else {
        for (const event of ['keydown','pointerdown','pointerup','touchend']) {
            window.addEventListener(event,unlock,{capture:true,passive:true})
        }
        enabled.addEventListener('change',sync)
        volume.addEventListener('input',sync)
        document.addEventListener('visibilitychange',()=>{
            if (title && !context) unlock()
            sync()
        })
        sync()
    }
    return {
        get musicEnabled() { return musicEnabled },
        sync,
        passage(playing:boolean) {
            if (!requested) preparePassage()
            if (playing===sailing) return
            sailing = playing
            syncTheme()
        },
        titleMusic(button?:HTMLButtonElement) {
            title = !!button
            indicator = button
            if (button) {
                button.onclick = ()=>{
                    musicEnabled = !score || !musicEnabled || context?.state!=='running'
                    if (musicEnabled) unlock()
                    syncTheme()
                }
                unlock()
            }
            syncTheme()
        },
        mute() {
            if (!enabled.disabled) enabled.checked = !enabled.checked
            if (enabled.checked && !context) unlock()
            sync()
            return !enabled.checked
        },
        radio() {
            if (!active || !enabled.checked || !volume.valueAsNumber) return
            if (audio) audio.play('radio')
            else pendingRadio=true
        },
        turn(index:number) {
            if (!active) return
            if (audio) audio.turn(index)
            else pendingPage=index
        },
        update(time:number,speed:number,trip:Landing|undefined,fishDistance:number,gullDistance:number,motorLevel=1) {
            const cue = trip?.takeSound()
            if (active && cue) audio?.play(cue)
            if (active) audio?.update(time,speed,trip,fishDistance,gullDistance,motorLevel)
        }
    }
}
