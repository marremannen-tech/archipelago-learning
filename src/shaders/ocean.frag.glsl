uniform float time;
uniform float speed;
uniform int qualityLevel;
uniform sampler2D grain;
uniform vec3 sun;
varying float shore;
uniform vec2 buoy;
uniform vec2 boat;
uniform vec2 axis;
varying vec3 point;
varying vec2 slope;

vec2 ripple(vec2 p) { return texture2D(grain,p/256.).rg-.5; }

void main(){
    vec2 p = point.xz;
    vec3 eye = cameraPosition-point;
    float dist = length(eye);
    vec3 v = eye/dist;
    vec2 t = time*vec2(.58,.78);
    vec2 r = ripple(p*vec2(1.3,2.4)+t) + .62*ripple(p*vec2(3.1,6.)-t*1.9);
    if (qualityLevel < 2) r += .41*ripple(p*vec2(9.,16.)+t*3.);
    // Fine ripples and the sharpest highlights shimmer at grazing angles.
    float detail = 1. - smoothstep(11.,47.,dist);
    vec2 s = slope + r*vec2(.19,.25)*mix(.29,1.,detail);
    vec3 n = normalize(vec3(-s.x,1.,-s.y));
    vec3 refl = reflect(-v,n);
    float grazing = 1.-clamp(dot(v,n),0.,1.);
    float f = grazing*grazing*grazing;
    float shallows = 1.-smoothstep(-3.,10.,shore);
    vec3 base = mix(vec3(.025,.238,.382),vec3(.095,.535,.605),.31+.78*point.y);
    base = mix(base,vec3(.14,.655,.596),shallows*(.67+.2*r.y));
    vec3 sky = mix(vec3(.84,.91,.94),vec3(.105,.425,.755),smoothstep(.0,.63,refl.y));
    float land = 1.-smoothstep(-1.,7.,shore + 2.8*r.x + 3.*refl.y);
    sky = mix(sky,vec3(.08,.254,.235),land*.79);
    vec3 color = mix(base,sky,.18+.78*f);
    float spec = max(dot(refl,sun),0.);
    float sunPatch = pow(spec,24.);
    float shine = sunPatch*sunPatch*sunPatch;
    shine *= shine;
    float spark = shine*shine*shine;
    float glint = .16*sunPatch+.56*shine+2.25*detail*spark*spark;
    color += vec3(1.,.935,.735)*glint;
    // Shore is an approximate island radius, not the actual waterline.
    if (shore<1.5 && qualityLevel<2) {
        float froth = smoothstep(.32,.66,r.y+.85*point.y) * (1.-smoothstep(-2.,1.5,shore));
        color = mix(color,vec3(.8,.96,.92),froth*.52*detail);
    }
    vec2 q = p-boat;
    // At 6 m even the elongated stern shadow has faded to zero.
    if (dot(q,q) < 36.) {
        float aft = dot(q,axis);
        float side = abs(dot(q,vec2(axis.y,-axis.x)));
        float hull = length(vec2(aft*.39,side));
        color *= .48+.52*smoothstep(.72,1.7,hull+r.x*.18);
        // Narrow bow waves widen into the two crests of the stern trail.
        float edge = .24 + .86 * smoothstep(-2.85, .4, aft);
        float crest = 1. - smoothstep(.015,.33,abs(side-edge+r.x*.19));
        float churn = 1. - smoothstep(.15,.83,length(vec2(side, (aft-2.95)*.75)));
        float spray = crest * smoothstep(-3.,-1.,aft) * (1.-smoothstep(2.45,3.,aft));
        float foam = spray * smoothstep(.5,11.,speed) + churn * smoothstep(.1,5.,abs(speed));
        color = mix(color, vec3(.87,1.,1.), clamp(foam * (.68+.85*r.y),0.,1.));
    }
    vec2 delta = p-buoy;
    if (dot(delta,delta) < 1.11) color *= .61+.39*smoothstep(.38,1.05,length(delta));
    color = mix(color,vec3(.84,.91,.94),smoothstep(55.,360.,dist));
    gl_FragColor = vec4(color,1.);
}
