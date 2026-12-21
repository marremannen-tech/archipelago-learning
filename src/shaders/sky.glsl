varying vec3 direction;
uniform sampler2D grain;
uniform vec3 sun;
uniform int qualityLevel;

float noise(vec2 p) { return texture2D(grain, p / 256.).r; }

void main() {
    vec3 d = normalize(direction);
    float h = max(0., d.y);
    vec3 sky = mix(vec3(.84,.91,.94), vec3(.105,.455,.825), 1.-exp(-4.65*h));
    vec2 p = d.xz / (h+.025) * vec2(1.95,3.45);
    float n = noise(p)*.52 + noise(p*2.2)*.26 + noise(p*5.)*.13;
    n += qualityLevel == 2 ? .045 : noise(p*12.)*.09;
    float glow = max(dot(d,sun),0.);
    float cloud = smoothstep(.515,.695,n) * smoothstep(.02,.135,h);
    vec3 cotton = mix(vec3(.765,.836,.915),vec3(1.,.985,.94),smoothstep(.54,.68,n+.035*glow));
    sky = mix(sky,cotton,cloud);
    sky += vec3(1.,.84,.58)*(.26*pow(glow,9.)+.54*pow(glow,158.)+pow(glow,2400.));
    gl_FragColor = vec4(sky,1.);
}
