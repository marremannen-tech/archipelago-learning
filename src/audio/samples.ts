export const rate = 24000
const tau = 2*Math.PI

// Render mono samples once. Only playback rate and gain change during play.
export function samples() {
    let seed = 95
    const noise = () => (seed = seed*16807%2147483647)/1073741824-1
    function render(seconds:number, sample:(time:number,fade:number)=>number) {
        const data = new Float32Array(Math.round(seconds*rate))
        for (let i=0;i<data.length;i++) {
            const t = i/rate
            const fade = Math.min(1,t*200,(seconds-t)*80)
            data[i] = sample(t,fade)
        }
        return data
    }
    function breeze(seconds:number, cut:number, surge:number) {
        let low=0, mid=0
        return render(seconds,(t,fade)=>{
            mid += cut*(noise()-mid)
            low += .024*(mid-low)
            const swell = .68+.21*Math.sin(tau*t*2/seconds)+.11*Math.sin(tau*t*5/seconds)
            return fade*(mid-low)*swell*(1+surge*Math.sin(t*14)*Math.sin(t*7))
        })
    }
    function step(tone:number,texture:number) {
        let low=0
        return render(.24,(t,fade)=>{
            low += .38*(noise()-low)
            const impact = Math.sin(tau*t*tone)+.44*Math.sin(tau*t*tone*1.72)
            const crunch = Math.exp(-t*27)+.45*Math.exp(-Math.abs(t-.085)*36)
            return fade*(.35*impact*Math.exp(-t*32)+texture*low*crunch)
        })
    }
    function splash() {
        let wash = 0
        function drop(t:number, pitch:number) {
            if (t<0) return 0
            return Math.sin(tau*pitch*t*(1+2*t))*Math.exp(-t*48)*(1-Math.exp(-t*600))
        }
        return render(.49,(t,fade)=>{
            const spray = noise()
            wash += .26*(spray-wash)
            const impact = .31*Math.sin(tau*t*(245-330*t))*Math.exp(-t*29)
            const ripples = .16*drop(t-.074,540)+.12*drop(t-.149,870)+.08*drop(t-.253,680)
            return fade*(impact+.62*wash*Math.exp(-t*9)+.21*spray*Math.exp(-Math.abs(t-.053)*19)+ripples)
        })
    }
    function call(gull:boolean) {
        let phase=0
        return render(gull ? .86 : .52,t=>{
            const u = gull ? t/.86 : (t%.26)/.26
            const pitch = gull ? 750+365*Math.sin(Math.PI*u)-190*u+25*Math.sin(45*t)
                : 2350+650*Math.sin(4*u)+(t>.26 ? 420 : 0)
            phase += tau*pitch/rate
            const volume = Math.sin(Math.PI*u)**2
            return volume*(.55*Math.sin(phase)+(gull ? .19*Math.sin(2*phase)+.05*noise() : 0))
        })
    }
    let staticLow=0, staticMid=0
    let rumble=0
    return {
        motor:render(1,(t,fade)=>{
            rumble += .14*(noise()-rumble)
            const phase = tau*32*t+.1*Math.sin(tau*3*t)+.06*Math.sin(tau*7*t)
            const hum = .24*Math.sin(phase)+.19*Math.sin(2*phase)+.08*Math.sin(4*phase)
            // Keep the periodic harmonics continuous across the loop seam.
            return hum+fade*rumble*(.25+.17*Math.cos(phase))
        }),
        wind:breeze(5,.085,.08), water:breeze(4,.29,.33),
        wood:step(172,.22), path:step(98,.74), grass:step(76,.45),
        splash:splash(),
        gull:call(true), bird:call(false),
        paper:render(.38,(t,fade)=>fade*noise()*(.4*Math.exp(-Math.abs(t-.09)*30)+.24*Math.exp(-Math.abs(t-.22)*22))),
        stamp:render(.15,(t,fade)=>fade*(Math.sin(tau*t*(160-320*t))+.3*noise())*Math.exp(-t*42)),
        hinge:render(.73,(t,fade)=>{
            const latch = (.5*noise()+Math.sin(tau*340*t))*Math.exp(-t*58)
            const creak = Math.sin(tau*(191*t+41*t*t)+.8*Math.sin(t*34))
            return fade*(latch+.14*creak*Math.sin(Math.PI*t/.73)**2)
        }),
        shut:render(.3,(t,fade)=>fade*(Math.sin(tau*t*(109-90*t))+.35*noise())*Math.exp(-t*25)),
        drawer:render(.45,(t,fade)=>{
            const runners = .24*noise()*Math.sin(Math.PI*t/.45)
            const clicks = Math.exp(-t*50)+Math.exp(-Math.abs(t-.38)*45)
            return fade*(runners+clicks*(.44*Math.sin(tau*195*t)+.23*Math.sin(tau*460*t)))
        }),
        radio:render(.79,(t,fade)=>{
            staticMid += .55*(noise()-staticMid)
            staticLow += .12*(staticMid-staticLow)
            const burst = t<.22 ? .8 : t>.66 ? .43 : .09
            const phase = t<.44 ? t-.245 : t-.465
            const tone = phase>0 && phase<.15
                ? Math.sin(tau*phase*(t<.44 ? 830 : 1100))*Math.min(1,phase*130,(.15-phase)*80) : 0
            return fade*(burst*(staticMid-staticLow)+.45*tone)
        }),
        chime:render(.4,(t,fade)=>fade*Math.sin(tau*660*t)*Math.exp(-t*10))
    }
}
