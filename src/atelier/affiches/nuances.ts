/** Lampes accrochées au plafond : elles ne bougent pas, les feuilles passent dessous. */
export const lampes = /* glsl */ `
uniform vec3 uMur;
uniform float uNuit;
uniform float uEfface;
uniform vec2 uEcran;
float lampe(float a, float y){
  float h = exp(-pow((y - .2) / .62, 2.));
  float s = exp(-pow(a / .34, 2.)) + .8 * exp(-pow((abs(a) - .8) / .24, 2.));
  return s * h;
}
vec3 eclairer(vec3 mur, float a, float y){
  float l = lampe(a, y);
  vec3 jour = mur * (.925 + .1 * l);
  vec3 nuit = mur * (.75 + .3 * l) + vec3(1., .74, .5) * l * .17;
  return min(mix(jour, nuit, uNuit), 1.);
}
/* Haut et bas de l'écran rejoignent exactement la couleur de la page. */
vec3 bords(vec3 c){
  float y = gl_FragCoord.y / uEcran.y;
  return mix(uMur, c, smoothstep(0., .13, y) * smoothstep(0., .16, 1. - y));
}
float grain(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`

/** Une feuille pendue par deux pinces : le bas traîne quand elle glisse, les coins se relèvent. */
export const pliage = /* glsl */ `
uniform vec2 uDim;
uniform float uPli, uAvance, uTemps, uGraine, uSurvol, uRayon;
vec3 plier(vec2 p){
  float t = clamp(-p.y / uDim.y, 0., 1.);
  float u = p.x / uDim.x;
  float vie = 1. - uAvance;
  float b = uPli * vie;
  float x = p.x + b * .13 * uDim.y * t * t;
  float y = p.y + b * b * .03 * t * t * uDim.y;
  float z = .014 + vie * p.x * p.x / (2. * uRayon);
  z += abs(b) * .24 * t * t * (.3 + clamp(.5 - u * sign(b), 0., 1.));
  z += vie * .05 * pow(t, 6.) * 4. * u * u * (.6 + .4 * sin(uGraine * 7. + u * 3.));
  z += vie * .007 * sin(t * 5. + uTemps * 1.1 + uGraine) * t;
  z += vie * uSurvol * .07 * t * t;
  z += sin(uAvance * 3.14159) * .16 * sin(t * 3.14159) * uDim.y;
  return vec3(x, y, z);
}
`

export const feuilleVs = /* glsl */ `
${pliage}
uniform float uMiroir, uSol;
varying vec2 vUv;
varying vec3 vN, vV;
varying float vA, vY;
void main(){
  vUv = uv;
  vec3 p = plier(position.xy);
  vec3 px = plier(position.xy + vec2(.004, 0.)) - p;
  vec3 py = plier(position.xy + vec2(0., .004)) - p;
  vN = normalize(cross(px, py));
  vec4 m = modelMatrix * vec4(p, 1.);
  vA = atan(m.x, uRayon - m.z);
  vY = m.y;
  if (uMiroir > .5) m.y = 2. * uSol - m.y;
  vV = (transpose(mat3(modelMatrix)) * (cameraPosition - m.xyz));
  gl_Position = projectionMatrix * viewMatrix * m;
}`

export const feuilleFs = /* glsl */ `
${lampes}
uniform sampler2D uImage;
uniform vec3 uAttente;
uniform float uPret, uMiroir, uSol, uAvance;
uniform vec2 uDim;
varying vec2 vUv;
varying vec3 vN, vV;
varying float vA, vY;
void main(){
  vec3 N = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
  vec3 V = normalize(vV);
  vec3 L = normalize(vec3(-.15, .75, .8));
  float vie = 1. - uAvance;
  vec3 image = mix(uAttente, texture2D(uImage, vUv, uMiroir > .5 ? 3.2 : -.35).rgb, uPret);
  /* Tranche et dos : du papier blanc. */
  vec2 b = min(vUv, 1. - vUv) * uDim;
  image = mix(image, vec3(.97, .96, .94), (1. - smoothstep(.0009, .0022, min(b.x, b.y))) * vie);
  if (!gl_FrontFacing && uMiroir < .5) image = mix(vec3(.93, .92, .9), image, .12);
  float relief = 1. + .75 * (dot(N, L) - L.z);
  float brillant = pow(max(dot(N, normalize(L + V)), 0.), 46.) * .3;
  float l = lampe(vA, vY);
  float jour = .9 + .1 * min(l, 1.);
  float nuit = .5 + .55 * min(l, 1.);
  vec3 c = image * mix(1., relief * mix(jour, nuit, uNuit), vie);
  c += vec3(1., .93, .84) * brillant * vie * (.35 + l);
  c += (grain(floor(vUv * uDim * 900.)) - .5) * .022 * vie;
  c = mix(c, uMur, uEfface * vie * .95);
  if (uMiroir > .5) {
    float d = vY - uSol;
    float a = mix(.26, .5, uNuit) * exp(-d * 3.6) * vie * smoothstep(0., .1, vUv.y) * smoothstep(0., .05, min(vUv.x, 1. - vUv.x));
    float ecran = smoothstep(.0, .1, gl_FragCoord.y / uEcran.y);
    gl_FragColor = vec4(c, a * ecran * (1. - uEfface));
  } else gl_FragColor = vec4(c, 1.);
}`

export const ombreVs = /* glsl */ `
uniform float uRayon;
varying vec2 vP;
void main(){
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, .003 + position.x * position.x / (2. * uRayon), 1.);
}`

export const ombreFs = /* glsl */ `
uniform vec2 uDim;
uniform float uPli, uAvance, uSurvol, uNuit, uEfface;
varying vec2 vP;
float erf(float x){ return clamp(x * 1.1283 / sqrt(1. + 1.2732 * x * x * .9), -1., 1.); }
float bande(float x, float a, float b, float s){ return .5 * (erf((x - a) / s) - erf((x - b) / s)); }
void main(){
  float t = clamp(-vP.y / uDim.y, 0., 1.2);
  float leve = .014 + (abs(uPli) * .12 + uSurvol * .05 + .02) * t * t;
  float cx = uPli * .13 * uDim.y * t * t + leve * .25;
  float s = .012 + leve * .9;
  float a = bande(vP.x - cx, -.5 * uDim.x, .5 * uDim.x, s) * bande(vP.y + leve * 1.1, -uDim.y, 0., s);
  float contact = bande(vP.x - cx, -.5 * uDim.x, .5 * uDim.x, .006) * bande(vP.y + .006, -uDim.y, 0., .008);
  float force = mix(.3, .7, uNuit) * a + .16 * contact;
  gl_FragColor = vec4(mix(vec3(.16, .13, .11), vec3(0.), uNuit), force * (1. - uAvance) * (1. - uEfface));
}`

export const murVs = /* glsl */ `
uniform float uRayon;
varying float vA, vY;
void main(){
  vec4 m = modelMatrix * vec4(position, 1.);
  vA = atan(m.x, uRayon - m.z);
  vY = m.y;
  gl_Position = projectionMatrix * viewMatrix * m;
}`

export const murFs = /* glsl */ `
${lampes}
uniform float uSol;
varying float vA, vY;
void main(){
  vec3 c = eclairer(uMur, vA, vY);
  c *= 1. - .1 * exp(-(vY - uSol) * 14.);
  c += (grain(gl_FragCoord.xy) - .5) * .006;
  gl_FragColor = vec4(bords(mix(c, uMur, uEfface)), 1.);
}`

export const solFs = /* glsl */ `
${lampes}
uniform float uRayon;
varying float vA, vY;
varying vec3 vM;
void main(){
  float d = uRayon - length(vec2(vM.x, uRayon - vM.z));
  vec3 c = uMur * mix(.9, .8, uNuit);
  c = mix(c, eclairer(uMur, vA, vY), .35 * exp(-d * 2.));
  c *= 1. - .16 * exp(-d * 26.);
  c += (grain(gl_FragCoord.xy) - .5) * .006;
  gl_FragColor = vec4(bords(mix(c, uMur, uEfface)), 1.);
}`

export const solVs = /* glsl */ `
uniform float uRayon;
varying float vA, vY;
varying vec3 vM;
void main(){
  vec4 m = modelMatrix * vec4(position, 1.);
  vM = m.xyz;
  vA = atan(m.x, uRayon - m.z);
  vY = m.y;
  gl_Position = projectionMatrix * viewMatrix * m;
}`

/** Lettres peintes sur le mur courbe. */
export const motVs = /* glsl */ `
uniform float uS, uRayon;
varying vec2 vUv;
varying float vA, vY;
void main(){
  vUv = uv;
  float a = (position.x + uS) / uRayon;
  vA = a;
  vec3 p = vec3((uRayon - .004) * sin(a), position.y, uRayon - (uRayon - .004) * cos(a));
  vY = p.y;
  gl_Position = abs(a) > 1.45 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.);
}`

export const motFs = /* glsl */ `
${lampes}
uniform sampler2D uImage;
uniform vec3 uCouleur;
varying vec2 vUv;
varying float vA, vY;
void main(){
  float a = texture2D(uImage, vUv).a;
  float l = min(lampe(vA, vY), 1.);
  vec3 c = uCouleur * mix(1., .3 + .75 * l, uNuit);
  gl_FragColor = vec4(c, a * (1. - uEfface));
}`
