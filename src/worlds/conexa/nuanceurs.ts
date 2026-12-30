/**
 * Les nuanceurs du campus. Un seul modèle d'éclairage pour tout : ciel et lune, lumière cuite (lampadaires, fenêtres,
 * occlusion du ciel), cinq zones qui s'allument, lueur orange du départ, brume et halos calculés le long du regard.
 */

/** Emprise de la texture de lumière cuite, un peu plus large que l'écran du téléphone. */
export const TAILLE = [22, 45] as const

const HASARD = /* glsl */ `
  float h11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
`

/** Ciel, brume et halos : partagé par tout ce qui est visible. */
const ATMOSPHERE = /* glsl */ `
  uniform float uTemps, uCrepuscule, uBord, uBrume, uLueur;
  uniform vec4 uZones[5];
  uniform vec3 uTeintes[5];
  uniform float uForces[5];
  uniform vec3 uPorte;

  const vec3 SOLEIL = normalize(vec3(-.42, .23, -.88));
  const vec3 LUNE = normalize(vec3(.62, .68, -.30));
  const vec3 ORANGE = vec3(1., .083, .007);

  vec3 horizon(vec3 d) {
    float a = max(dot(normalize(d.xz + 1e-4), normalize(SOLEIL.xz)), 0.);
    vec3 soir = mix(vec3(.050, .036, .105), vec3(.62, .170, .175), pow(a, 5.) * .95);
    // sous l'horizon, la brume s'assombrit : le campus flotte dans le soir
    soir *= mix(1., .16, smoothstep(0., .55, -d.y));
    return mix(vec3(.0062, .0075, .0130), soir, uCrepuscule);
  }
  vec3 ciel(vec3 d) {
    float h = abs(d.y);
    vec3 haut = mix(vec3(.0028, .0032, .0058), vec3(.030, .034, .115), uCrepuscule);
    vec3 milieu = mix(vec3(.0040, .0050, .0092), vec3(.120, .052, .165), uCrepuscule);
    vec3 c = mix(horizon(vec3(d.x, h, d.z)), milieu, smoothstep(0., .24, h));
    return mix(c, haut, smoothstep(.12, .62, h));
  }
  /** Lumière diffusée par l'air entre l'œil et le point, pour chaque zone allumée (intégrale exacte). */
  vec3 halos(vec3 o, vec3 d, float s) {
    vec3 c = vec3(0.);
    for (int i = 0; i < 5; i++) {
      vec3 q = o - uZones[i].xyz;
      float b = dot(d, q);
      float h = inversesqrt(max(dot(q, q) - b * b, 0.) + .22 * uZones[i].w);
      c += uTeintes[i] * uForces[i] * uZones[i].w * h * (atan((s + b) * h) - atan(b * h));
    }
    return c * .0065;
  }
  float bordure(vec2 p) {
    vec2 q = vec2(10., 21.65) - abs(p);
    return smoothstep(-.1, 2.8, min(q.x, q.y));
  }
  /** Dernière étape de chaque pixel : bords perdus dans la brume, distance, halos. */
  vec3 finir(vec3 c, vec3 P, vec3 oeil) {
    vec3 v = P - oeil;
    float s = length(v);
    vec3 d = v / s;
    vec3 fond = horizon(d);
    c = mix(fond, c, mix(bordure(P.xz), 1., uBord));
    c = mix(c, fond, 1. - exp(-s * uBrume));
    return c + halos(oeil, d, s);
  }
`

const LUMIERE = /* glsl */ `
  uniform sampler2D uCuisson;
  uniform float uFenetres;
  const vec2 TAILLE = vec2(22., 45.);
  const vec3 LAMPE = vec3(1., .56, .24);
  const vec3 FENETRE = vec3(1., .52, .22);

  vec3 eclairer(vec3 P, vec3 N, vec3 V, vec3 albedo, float satin) {
    vec4 c = texture2D(uCuisson, (P.xz + N.xz * .42) / TAILLE + .5);
    float vis = mix(c.b, 1., smoothstep(0., 2.2, P.y));
    float dehors = mix(c.a, 1., smoothstep(0., 1.5, P.y));
    vec3 sol = mix(vec3(.0050, .0055, .0100), vec3(.050, .030, .055), uCrepuscule);
    vec3 dome = mix(vec3(.0170, .0245, .0520), vec3(.135, .110, .235), uCrepuscule);
    vec3 E = mix(sol, dome, N.y * .5 + .5) * vis;
    E += vec3(1.05, .36, .26) * (uCrepuscule * max(dot(N, SOLEIL), 0.) * dehors);
    float lune = max(dot(N, LUNE) * .5 + .5, 0.);
    E += vec3(.042, .062, .118) * lune * lune * lune * vis;
    E += LAMPE * (c.r * exp(-P.y * 1.9) * (.6 + .4 * N.y));
    E += FENETRE * (c.g * exp(-P.y * 1.1) * (.62 + .38 * N.y) * uFenetres);
    for (int i = 0; i < 5; i++) {
      vec3 L = uZones[i].xyz - P;
      float d2 = dot(L, L);
      float k = 1. / (1. + d2 / (uZones[i].w * uZones[i].w));
      float w = dot(N, L) * inversesqrt(d2) * .5 + .5;
      E += uTeintes[i] * (uForces[i] * k * k * w * w);
    }
    vec3 L = uPorte - P;
    float d2 = dot(L, L);
    float w = max(dot(N, L) * inversesqrt(d2) * .7 + .3, 0.);
    E += ORANGE * (uLueur * w * 26. / (6. + d2 * .32));
    vec3 r = reflect(-V, N);
    float f = pow(1. - max(dot(N, V), 0.), 5.);
    vec3 brillant = ciel(vec3(r.x, abs(r.y), r.z)) * (satin * (.12 + .88 * f)) * vis;
    return albedo * E + brillant;
  }
`

const ESPACE = /* glsl */ `
  uniform float uOuverture, uMiroir;
  vec2 tourner(vec2 v, vec2 cs) { return vec2(cs.x * v.x + cs.y * v.y, -cs.y * v.x + cs.x * v.y); }
`
const OEIL = /* glsl */ `
  uniform float uMiroir;
  vec3 oeil() { return vec3(cameraPosition.x, cameraPosition.y * uMiroir, cameraPosition.z); }
`

/** Boîtes biseautées (BISEAU) et bâtons : la position de base ne porte que des signes, la taille vient de l'instance. */
export const boite = {
  sommets: /* glsl */ `
    ${ESPACE}
    attribute vec4 aCentre, aDemi, aTour, aTeinte;
    varying vec3 vP, vM, vN, vTeinte;
    varying vec3 vPlus;
    void main() {
      #ifdef BISEAU
        float r = min(aDemi.w, min(aDemi.x, min(aDemi.y, aDemi.z)));
        vec3 p = position * (aDemi.xyz - r) + normal * r;
        vPlus.x = aTeinte.w * max(-normal.y, 0.);
      #else
        vec3 p = position * aDemi.xyz;
        vPlus.x = aTeinte.w * abs(normal.x);
      #endif
      p.xz = tourner(p.xz, aTour.xy);
      p += aCentre.xyz;
      vP = p;
      vN = vec3(tourner(normal.xz, aTour.xy), normal.y).xzy;
      vTeinte = aTeinte.rgb;
      vPlus.yz = aTour.zw;
      p.x += aCentre.w * uOuverture;
      vM = p;
      p.y *= uMiroir;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}${OEIL}
    varying vec3 vP, vM, vN, vTeinte;
    varying vec3 vPlus;
    void main() {
      vec3 N = normalize(vN);
      vec3 V = normalize(oeil() - vM);
      vec3 c = eclairer(vP, N, V, vTeinte, .35);
      c += vTeinte * FENETRE * (vPlus.x * .55 * uFenetres * smoothstep(.02, .5, vP.y));
      if (vPlus.z > 0.) {
        int zone = int(vPlus.y + .5);
        float force = vPlus.y < -.5 ? 1. : uForces[zone];
        c += vTeinte * vPlus.z * force;
      }
      gl_FragColor = vec4(finir(c, vM, oeil()), 1.);
    }
  `,
}

/** Façades : travées et étages, pièces en relief derrière les vitres, une lumière par pièce. */
export const facade = {
  sommets: /* glsl */ `
    ${ESPACE}
    attribute vec4 aCentre, aDemi, aTour, aTeinte, aPlus;
    varying vec3 vP, vM, vN, vTeinte, vLoc, vNl, vRayon, vDemi;
    flat varying vec4 vFen;
    flat varying float vPart;
    void main() {
      vec3 p = position * aDemi.xyz;
      vLoc = vec3(p.x, p.y + aDemi.y, p.z);
      vNl = normal;
      vDemi = aDemi.xyz;
      vFen = vec4(aPlus.xy, aTeinte.w, aTour.z);
      vPart = aTour.w;
      p.xz = tourner(p.xz, aTour.xy);
      p += aCentre.xyz;
      vP = p;
      vN = vec3(tourner(normal.xz, aTour.xy), normal.y).xzy;
      vTeinte = aTeinte.rgb;
      p.x += aCentre.w * uOuverture;
      vM = p;
      vec3 r = p - vec3(cameraPosition.x, cameraPosition.y * uMiroir, cameraPosition.z);
      vRayon = vec3(tourner(r.xz, vec2(aTour.x, -aTour.y)), r.y).xzy;
      p.y *= uMiroir;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}${OEIL}
    varying vec3 vP, vM, vN, vTeinte, vLoc, vNl, vRayon, vDemi;
    flat varying vec4 vFen;
    flat varying float vPart;

    float bande(float a, float b, float x, float w) { return smoothstep(a - w, a + w, x) - smoothstep(b - w, b + w, x); }

    /** Une pièce vue par la fenêtre : plafond éclairé, mur du fond, meubles en silhouette. */
    vec3 piece(vec2 o, vec2 dim, float prof, vec3 d, vec3 teinte, float g) {
      vec3 inv = 1. / max(abs(d), vec3(1e-3));
      float tx = (d.x > 0. ? dim.x - o.x : o.x) * inv.x;
      float ty = (d.y > 0. ? dim.y - o.y : o.y) * inv.y;
      float tz = prof * inv.z;
      float t = min(tx, min(ty, tz));
      vec3 p = vec3(o, 0.) + d * t;
      vec2 u = p.xy / dim;
      float l;
      if (tz <= min(tx, ty)) {
        float meuble = step(u.y, .24 + .22 * h11(floor(p.x * 13. + g * 40.)));
        l = mix(.55 + .5 * u.y, .16, meuble);
      } else if (ty <= tx) {
        l = d.y > 0. ? .85 + 1.1 * bande(.38, .62, fract(p.x / dim.x * 2.), .08) : .34;
      } else l = .62;
      l *= 1.12 - .45 * abs(p.z / prof - .45);
      return teinte * l;
    }

    void main() {
      vec3 N = normalize(vN), V = normalize(oeil() - vM), nl = normalize(vNl);
      vec3 mur = eclairer(vP, N, V, vTeinte, .1);
      vec3 T = vec3(nl.z, 0., -nl.x);
      float L = max(abs(T.x) * vDemi.x + abs(T.z) * vDemi.z, .01);
      vec3 r = normalize(vRayon);
      vec3 d = normalize(vec3(dot(r, T), r.y, max(-dot(r, nl), .03)));
      float n = max(1., floor(2. * L / vFen.x + .5));
      float b = 2. * L / n;
      float ne = max(1., floor(2. * vDemi.y / vFen.y + .5));
      float e = 2. * vDemi.y / ne;
      vec2 g = vec2((dot(vLoc, T) + L) / b, vLoc.y / e);
      vec2 w = min(fwidth(g) * .75, vec2(.5));
      vec2 id = min(floor(g), vec2(n, ne) - 1.);
      vec2 q = g - id;
      float graine = vFen.w * 17.31 + dot(floor(nl + .5), vec3(3.1, 0., 7.7));
      float style = vFen.z;
      float bout = step(.5, abs(nl.x)) * step(style, 1.5);

      float k = style < .5 ? 3. : style < 1.5 ? 1. : 5.;
      float s = floor(id.x / k);
      float al = h21(vec2(s, id.y) + graine);
      float al2 = h21(vec2(s, id.y) * 1.7 + graine + 9.3);
      float part = clamp(uFenetres * vPart, 0., 1.);
      float allume = smoothstep(al - .03, al + .03, part) * (.72 + .5 * al2);
      vec3 teinte = mix(vec3(1., .50, .20), vec3(1., .74, .46), al2);
      teinte = mix(teinte, vec3(.62, .82, 1.), step(.93, al2) * step(style, .5));
      teinte = mix(teinte, vec3(1., .40, .52), step(al2, .07) * step(.5, style) * step(style, 1.5));

      vec2 o = vec2((g.x - s * k) * b, q.y * e);
      vec2 dim = vec2(min(k, n - s * k) * b, e);
      float masque, couverture;
      vec3 vitre = piece(o, dim, style > 1.5 ? .8 : .42, d, teinte, al);

      if (style < .5) {
        masque = bande(.05, .95, q.x, w.x) * bande(.24, .93, q.y, w.y);
        couverture = .62;
      } else if (style < 1.5) {
        masque = bande(.16, .84, q.x, w.x) * bande(.04, .86, q.y, w.y);
        float rideau = al2 * .42;
        float tissu = 1. - bande(.16 + rideau * .5, .84 - rideau, q.x, w.x);
        vitre = mix(vitre, teinte * vec3(.62, .52, .46) * (.8 + .2 * sin(q.x * 90.)), tissu);
        couverture = .5;
      } else if (style < 2.5) {
        masque = bande(.035, .965, q.x, w.x) * bande(.03, .95, q.y, w.y);
        couverture = .86;
      } else if (style < 3.5) {
        vec2 c = g * vec2(4., max(1., floor(4. * e / b + .5)));
        vec2 wc = fwidth(c);
        vec2 f = abs(fract(c) - .5);
        vec2 f2 = abs(fract(c - d.xy / d.z * .35) - .5);
        float a = 1. - smoothstep(.30, .30 + wc.x + .02, max(f.x, f.y));
        float a2 = 1. - smoothstep(.30, .30 + wc.x + .02, max(f2.x, f2.y));
        masque = mix(a * a2, .22, smoothstep(.35, .9, max(wc.x, wc.y)));
        vitre = teinte * (.75 + .4 * q.y);
        couverture = .24;
      } else {
        masque = bande(.36, .64, (dot(vLoc, T) + L) / (2. * L), .02) * step(.42, vLoc.y) * step(vLoc.y, 2. * vDemi.y - .14);
        masque *= .55 + .45 * bande(.12, .95, q.y, w.y);
        vitre = vec3(1., .66, .36) * .9;
        allume = 1.;
        couverture = .3;
      }
      if (bout > .5) {
        masque = style < .5 ? bande(.44, .56, (dot(vLoc, T) + L) / (2. * L), .006) * bande(.2, .9, q.y, w.y) : 0.;
        couverture = .1;
      }

      // vitre : intérieur éclairé ou reflet du ciel
      float fres = .04 + .7 * pow(1. - d.z, 4.);
      vec3 reflet = ciel(reflect(-V, N)) * 1.1 + FENETRE * .012;
      vec3 verre = vitre * allume * 1.35 + vitre * .012 + reflet * fres;
      float loin = smoothstep(.32, 1., max(w.x, w.y) / .75);
      vec3 detail = mix(mur, verre, masque);
      vec3 moyenne = mix(mur, teinte * allume * .74, couverture * (1. - bout));
      // ombre portée de la dalle du dessus
      detail *= mix(1., .55, smoothstep(.72, 1., q.y) * step(style, 1.5) * (1. - masque * allume));
      vec3 c = abs(nl.y) > .5 ? mur : mix(detail, moyenne, loin);
      gl_FragColor = vec4(finir(c, vM, oeil()), 1.);
    }
  `,
}

/** Plaques posées au sol : pelouses, places, jardin au chemin en cœur, terrain de football. */
export const plaque = {
  sommets: /* glsl */ `
    ${ESPACE}
    attribute vec4 aCentre, aDemi, aTour, aTeinte;
    varying vec3 vP, vM, vN, vTeinte;
    varying vec2 vLoc;
    varying vec3 vPlus;
    void main() {
      float R = min(aDemi.w, min(aDemi.x, aDemi.z));
      float b = min(.018, aDemi.y);
      float dessus = abs(normal.y);
      vec2 o = position.xz * (aDemi.xz - R) + normal.xz * (R - dessus * b);
      float y = position.y > .75 ? aDemi.y : position.y > .25 ? aDemi.y - b : -aDemi.y;
      vec3 p = vec3(o.x, y, o.y);
      vec3 n = dessus > .5 ? vec3(0., sign(normal.y), 0.) : vec3(normal.x, 0., normal.z);
      vLoc = p.xz;
      p.xz = tourner(p.xz, aTour.xy);
      p += aCentre.xyz;
      vP = p;
      vN = vec3(tourner(n.xz, aTour.xy), n.y).xzy;
      vTeinte = aTeinte.rgb;
      vPlus = vec3(aTour.zw, aTeinte.w * max(-n.y, 0.));
      p.x += aCentre.w * uOuverture;
      vM = p;
      p.y *= uMiroir;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}${OEIL}
    uniform vec2 uCoeur;
    uniform vec4 uMats;
    varying vec3 vP, vM, vN, vTeinte;
    varying vec2 vLoc;
    varying vec3 vPlus;

    float trait(float d, float e) { float w = fwidth(d); return 1. - smoothstep(e, e + max(w * 1.4, .0015), abs(d)); }

    /** Distance au contour du cœur, et abscisse le long du contour (0 au creux, 1 à la pointe). */
    vec2 coeur(vec2 p) {
      p.x = abs(p.x);
      if (p.x + p.y > 1.) {
        vec2 v = p - vec2(.25, .75);
        float a = atan(v.y, v.x);
        return vec2(length(v) - .35355, (2.35619 - a) * .35355 / 1.8178);
      }
      vec2 a = p - vec2(0., 1.), c = p - .5 * max(p.x + p.y, 0.);
      return vec2(sqrt(min(dot(a, a), dot(c, c))) * sign(p.x - p.y), (1.1107 + .7071 - max(p.x + p.y, 0.) * .7071) / 1.8178);
    }

    void main() {
      vec3 N = normalize(vN);
      vec3 V = normalize(oeil() - vM);
      vec3 alb = vTeinte;
      vec3 plus = vec3(0.);
      float genre = vPlus.x, satin = .1;
      float grain = bruit(vP.xz * 34.) * .6 + bruit(vP.xz * 91.) * .4;
      if (genre < .5) {
        alb *= .72 + .56 * grain;
        alb *= .86 + .28 * bruit(vP.xz * 1.7);
        satin = 0.;
      } else if (genre < 1.5) {
        vec2 j = vP.xz * 2.5;
        j.x += floor(j.y) * .5;
        vec2 f = abs(fract(j) - .5);
        vec2 w = fwidth(j);
        float joint = max(smoothstep(.5 - .02 - w.x, .5, f.x) * step(w.x, .5), smoothstep(.5 - .02 - w.y, .5, f.y) * step(w.y, .5));
        alb *= (.86 + .2 * h21(floor(j))) * (1. - joint * .45);
        satin = .5;
      } else if (genre < 2.5) {
        vec2 h = vec2(vLoc.x, -vLoc.y + .52 * 4.7) / 4.7;
        vec2 k = coeur(h);
        float d = abs(k.x) * 4.7;
        float chemin = 1. - smoothstep(.20, .215 + fwidth(d), d);
        float bordure2 = trait(d - .215, .012);
        alb *= .72 + .56 * grain;
        alb *= .84 + .32 * bruit(vP.xz * 1.9);
        alb = mix(alb, vec3(.33, .30, .30) * (.85 + .25 * grain), chemin);
        alb = mix(alb, vec3(.5), bordure2 * .5);
        // la trace des deux promeneurs, puis tout le chemin quand ils se rejoignent
        float t = uCoeur.x;
        float ici = smoothstep(t + .004, t - .012, k.y) * step(.0001, t);
        float queue = mix(exp(-(t - k.y) * 3.2), 1., uCoeur.y * .85);
        float large = exp(-d * d * 60.) + .35 * exp(-d * 5.5);
        vec3 deux = mix(uTeintes[1], vec3(.212, .680, 1.), step(0., vLoc.x) * (1. - uCoeur.y));
        plus = deux * (ici * queue * large * (.9 + .5 * uCoeur.y));
        float onde = length(vLoc - vec2(0., 2.44)) - uCoeur.y * 4.5;
        plus += uTeintes[1] * exp(-onde * onde * 9.) * uCoeur.y * (1. - uCoeur.y) * 3.;
        satin = 0.;
      } else if (genre < 3.5) {
        vec2 t = vLoc;
        float tonte = step(.5, fract((t.y + 4.72) / 1.888));
        alb = mix(vec3(.018, .118, .046), vec3(.030, .172, .066), tonte) * (.72 + .56 * grain);
        vec2 q = abs(t);
        const vec2 D = vec2(3.05, 4.72);
        float l = trait(max(q.x - D.x, q.y - D.y), .016);
        l = max(l, trait(t.y, .012) * step(q.x, D.x));
        l = max(l, trait(length(t) - .83, .012));
        l = max(l, 1. - smoothstep(.035, .045, length(t)));
        float c = q.y - D.y;
        l = max(l, trait(max(q.x - 1.83, -c - 1.5), .012) * step(c, 0.));
        l = max(l, trait(max(q.x - .83, -c - .5), .012) * step(c, 0.));
        l = max(l, trait(length(vec2(q.x, c + 1.)) - .83, .012) * step(1.5, -c));
        l = max(l, 1. - smoothstep(.03, .04, length(vec2(q.x, c + 1.))));
        l = max(l, trait(length(q - D) - .1, .01));
        l *= step(max(q.x - D.x, q.y - D.y), .02);
        alb = mix(alb, vec3(.62, .66, .63), l * .85);
        // quatre mâts, allumés l'un après l'autre
        vec3 E = vec3(0.);
        for (int i = 0; i < 4; i++) {
          vec2 m = vec2(i < 2 ? -3.3 : 3.3, (i == 0 || i == 2) ? -4.2 : 4.2);
          vec2 cible = m * .28;
          float a = exp(-dot(t - cible, t - cible) * .085);
          E += vec3(.88, 1., .90) * uMats[i] * a * .55;
        }
        plus = alb * E * 1.7;
        satin = 0.;
      } else if (genre < 4.5) {
        float l = fract(vLoc.y * 9.);
        alb *= (.72 + .4 * h11(floor(vLoc.y * 9.))) * (1. - .5 * smoothstep(.06, .0, l));
        satin = .8;
      }
      if (N.y < .5) plus *= .3;
      vec3 c = eclairer(vP, N, V, alb, satin) + plus;
      c += alb * FENETRE * vPlus.z * .55 * uFenetres;
      gl_FragColor = vec4(finir(c, vM, oeil()), 1.);
    }
  `,
}

/** Le sol : le verre de l'écran. Les reflets sont la géométrie miroir, vue au travers. */
export const verre = {
  sommets: /* glsl */ `
    varying vec3 vM;
    void main() {
      vM = position;
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}
    uniform float uOuverture, uInterface;
    uniform sampler2D uBarre;
    varying vec3 vM;
    void main() {
      vec2 q = abs(vM.xz) - vec2(10., 21.65) + 3.1;
      float coin = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 3.1;
      if (coin > 0.) discard;
      // coordonnée d'origine : l'allée s'étire quand les deux moitiés s'écartent
      const float A = 1.75;
      float ax = abs(vM.x);
      float xl = sign(vM.x) * (ax > A + uOuverture ? ax - uOuverture : ax * A / (A + uOuverture));
      vec3 P = vec3(xl, 0., vM.z);
      vec3 V = normalize(cameraPosition - vM);
      vec3 N = vec3(0., 1., 0.);

      float w = fwidth(xl) + 1e-4;
      float eau = (1. - smoothstep(.55 - w, .55 + w, abs(xl))) * step(-12.4, vM.z) * step(vM.z, 15.4);
      vec2 j = vec2(vM.x, vM.z) * 1.6;
      vec2 f = abs(fract(j) - .5), wj = fwidth(j);
      float joint = max(smoothstep(.488 - wj.x, .5, f.x) * step(wj.x, .4), smoothstep(.488 - wj.y, .5, f.y) * step(wj.y, .4));
      float pave = .86 + .24 * h21(floor(j));
      vec3 alb = vec3(.135, .140, .165) * pave * (1. - .5 * joint) * (.9 + .2 * bruit(vM.xz * 40.));

      vec3 sol = eclairer(P, N, V, alb, 0.);
      float F = pow(1. - max(V.y, 0.), 4.);
      float vent = bruit(vec2(vM.x * 5., vM.z * 1.4) + uTemps * vec2(.35, .12));
      float mir = mix(.07 + .42 * F, (.42 + .56 * F) * (.88 + .24 * vent), eau);
      sol = mix(sol, sol * .06 + vec3(.0012, .0020, .0034), eau);
      sol = finir(sol, vec3(vM.x, 0., vM.z), cameraPosition);

      // barre du bas et barre d'état de l'application
      vec2 uv = vec2(vM.x / 20. + .5, 0.);
      vec4 ui = vec4(0.);
      if (vM.z > 17.95) ui = texture2D(uBarre, vec2(uv.x, (21.65 - vM.z) / 3.7 * .5));
      if (vM.z < -19.1) ui = texture2D(uBarre, vec2(uv.x, .5 + (-19.1 - vM.z) / 2.55 * .5));
      float a = 1. - mir;
      ui.a *= uInterface;
      sol = mix(sol, ui.rgb, ui.a);
      a = mix(a, 1., ui.a * .85);
      gl_FragColor = vec4(sol * mix(a, 1., ui.a), a);
    }
  `,
}

/** Arbres de maquette : boules de mousse posées sur une tige. */
export const arbre = {
  sommets: /* glsl */ `
    ${HASARD}${ESPACE}
    uniform float uTemps;
    attribute vec4 aLieu;
    varying vec3 vP, vM, vN, vO;
    flat varying float vG;
    void main() {
      vec3 n = normalize(position);
      float g = aLieu.w * 31.7;
      float d = .5 + .5 * sin(n.x * 4.1 + g) * sin(n.y * 3.7 + g * 1.7) * sin(n.z * 4.3 + g * .6);
      float r = aLieu.z * .40 * (.80 + .34 * d);
      vec3 p = n * r * vec3(1., .88, 1.);
      p.y += aLieu.z * .78;
      p.x += sin(uTemps * .8 + g) * .012 * p.y;
      vO = n;
      vG = aLieu.w;
      vN = normalize(n + .35 * vec3(cos(n.x * 4.1 + g), 0., cos(n.z * 4.3 + g)));
      p.xz += aLieu.xy;
      vP = p;
      p.x += sign(aLieu.x) * uOuverture;
      vM = p;
      p.y *= uMiroir;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}${OEIL}
    varying vec3 vP, vM, vN, vO;
    flat varying float vG;
    void main() {
      vec3 V = normalize(oeil() - vM);
      vec2 s = vec2(atan(vO.z, vO.x) * 7., vO.y * 11.) + vG * 50.;
      float mousse = bruit(s * 1.6) * .6 + bruit(s * 3.7) * .4;
      vec3 N = normalize(vN + (mousse - .5) * .9 * normalize(vec3(vO.y, 1., -vO.x)));
      vec3 alb = mix(vec3(.055, .110, .078), vec3(.125, .185, .115), fract(vG * 7.3)) * (.55 + .9 * mousse);
      // les arbres du jardin fleurissent en rose
      float jardin = smoothstep(4.2, 3.4, max(abs(vP.x + 5.9), abs(vP.z - .75)));
      alb = mix(alb, vec3(.78, .47, .56) * (.45 + .95 * mousse), jardin * .9);
      float creux = .45 + .55 * smoothstep(-.9, .7, vO.y);
      vec3 c = eclairer(vP, N, V, alb, 0.) * creux;
      vec4 l = texture2D(uCuisson, vP.xz / TAILLE + .5);
      c += alb * LAMPE * l.r * exp(-vP.y * 1.5) * (.9 - .6 * vO.y) * .8;
      gl_FragColor = vec4(finir(c, vM, oeil()), 1.);
    }
  `,
}

/** Palmiers de papier plié. */
export const palmier = {
  sommets: /* glsl */ `
    ${ESPACE}
    uniform float uTemps;
    attribute vec4 aLieu;
    attribute float aFeuille;
    varying vec3 vP, vM, vN;
    varying float vF;
    void main() {
      float a = aLieu.w * 6.283;
      vec2 cs = vec2(cos(a), sin(a));
      vec3 p = position * aLieu.z;
      p.y += sin(uTemps * 1.1 + aLieu.w * 40. + position.x * 5.) * .012 * aFeuille;
      p.xz = tourner(p.xz, cs) + aLieu.xy;
      vP = p;
      vN = vec3(tourner(normal.xz, cs), normal.y).xzy;
      vF = aFeuille;
      p.x += sign(aLieu.x) * uOuverture;
      vM = p;
      p.y *= uMiroir;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}${OEIL}
    varying vec3 vP, vM, vN;
    varying float vF;
    void main() {
      vec3 V = normalize(oeil() - vM);
      vec3 N = normalize(vN);
      if (dot(N, V) < 0.) N = -N;
      vec3 alb = mix(vec3(.24, .19, .15), vec3(.085, .165, .105), step(.01, vF));
      vec3 c = eclairer(vP, N, V, alb, .5);
      vec4 l = texture2D(uCuisson, vP.xz / TAILLE + .5);
      c += alb * LAMPE * l.r * exp(-vP.y * .8) * .55;
      gl_FragColor = vec4(finir(c, vM, oeil()), 1.);
    }
  `,
}

/** Géométrie libre (arches, coque de scène), déjà en place. */
export const libre = {
  sommets: /* glsl */ `
    ${ESPACE}
    attribute vec4 aTeinte;
    attribute vec4 aPlus;
    varying vec3 vP, vM, vN;
    varying vec4 vTeinte;
    varying vec3 vPlus;
    void main() {
      vec3 p = position;
      vP = p;
      vN = normal;
      vTeinte = aTeinte;
      vPlus = aPlus.yzw;
      p.x += aPlus.x * uOuverture;
      vM = p;
      p.y *= uMiroir;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}${OEIL}
    varying vec3 vP, vM, vN;
    varying vec4 vTeinte;
    varying vec3 vPlus;
    void main() {
      vec3 V = normalize(oeil() - vM);
      vec3 N = normalize(vN);
      vec3 c = eclairer(vP, N, V, vTeinte.rgb, .35);
      float force = vPlus.x < -.5 ? 1. : uForces[int(vPlus.x + .5)];
      if (vPlus.x < -.5 && vPlus.y > 0.) {
        // la porte de la bibliothèque : lumière plus forte au pied, fondue vers le haut, orange au départ
        float k = .42 + .85 * exp(-vP.y * 1.1) + .25 * exp(-vP.x * vP.x * 9.);
        c = mix(vTeinte.rgb, ORANGE * 1.6, uLueur * .85) * k * vPlus.y;
      } else c += vTeinte.rgb * (vPlus.y * force);
      // éclairage rasant au pied de l'arche
      c += vTeinte.rgb * LAMPE * (.55 * exp(-vP.y * 1.0) * max(N.z, 0.) * step(vP.z, -15.) * (1. - step(.01, vPlus.y)));
      gl_FragColor = vec4(finir(c, vM, oeil()), 1.);
    }
  `,
}

/** Où se trouve chaque personne : promeneur sur son chemin, joueur, public, client… puis rangée d'honneur au départ. */
const FOULE = /* glsl */ `
  attribute vec4 aMarche;
  attribute vec4 aAllure;
  uniform sampler2D uChemins;
  uniform float uTemps, uRangs, uPas, uEcart, uOuverture;
  uniform float uForces[5];
  uniform vec3 uTeintes[5];

  vec3 surChemin(float k, float s) {
    float x = fract(s) * 96.;
    float i = floor(x);
    vec2 a = texelFetch(uChemins, ivec2(int(i) % 96, int(k)), 0).xy;
    vec2 b = texelFetch(uChemins, ivec2(int(i + 1.) % 96, int(k)), 0).xy;
    vec2 t = normalize(b - a + 1e-5);
    vec2 p = mix(a, b, x - i) + vec2(-t.y, t.x) * aMarche.w;
    return vec3(p.x, 0., p.y);
  }

  /** Renvoie la position au sol, et dans w la présence (0 : absent). */
  vec4 lieu() {
    float genre = aAllure.x, g = aAllure.y;
    vec3 p;
    float la = 1.;
    if (genre < .5) {
      p = surChemin(aMarche.x, aMarche.y + (uTemps + 40.) * aMarche.z + uPas * sign(aMarche.z));
      p.y = .012 * abs(sin(uTemps * 5. + g * 40.));
      p.x += sign(p.x) * uOuverture * step(1.75, abs(p.x));
      float rang = aAllure.w;
      if (rang >= 0.) {
        float cote = mod(rang, 2.) * 2. - 1.;
        vec3 r = vec3(cote * (1.12 + uOuverture * .62), .0, 14.6 - floor(rang * .5) * uEcart);
        float e = smoothstep(0., 1., clamp(uRangs * 1.6 - g * .6, 0., 1.));
        r.y = .02 * sin(uTemps * 1.4 + rang);
        p = mix(p, r, e);
        p.y += .35 * sin(e * 3.1416);
      } else la = 1. - smoothstep(0., .55, uRangs);
    } else if (genre < 1.5) {
      vec2 o = vec2(sin(uTemps * .55 * (.7 + g) + g * 43.), cos(uTemps * .45 * (.7 + g) + g * 71.));
      p = vec3(aMarche.x, .05, aMarche.y) + vec3(o.x, .012 * abs(sin(uTemps * 7. + g * 30.)), o.y) * vec3(aMarche.z, 1., aMarche.z);
      p.x -= uOuverture;
      la = smoothstep(.0, .5, uForces[0]);
    } else {
      float bond = genre < 2.5 ? pow(abs(sin(uTemps * 2.6 + g * 5.)), 3.) * .035 * uForces[2] : 0.;
      p = vec3(aMarche.x, aMarche.w + bond, aMarche.y);
      p.xz += aMarche.z * vec2(sin(uTemps * .7 + g * 50.), cos(uTemps * .6 + g * 31.));
      p.x += sign(p.x) * uOuverture;
    }
    return vec4(p, la);
  }

  vec3 teinteDe() {
    float genre = aAllure.x, g = aAllure.y;
    vec3 blanc = mix(vec3(1., .74, .50), vec3(1., .90, .80), fract(g * 13.7));
    float t = fract(g * 7.13);
    if (genre < .5) {
      if (t > .90) return mix(blanc, vec3(.212, .680, 1.), .85);
      if (t > .82) return mix(blanc, vec3(1., .197, .447), .75);
      return blanc;
    }
    if (genre < 1.5) return aMarche.w > .5 ? vec3(.10, .75, .20) : vec3(1., .95, .92);
    if (genre < 2.5) return mix(blanc, uTeintes[2], .55 * min(uForces[2], 1.)) * mix(.42, .55, min(uForces[2], 1.));
    return blanc;
  }
`

/** Les étudiants : des gélules de lumière. */
export const gelule = {
  sommets: /* glsl */ `
    ${FOULE}
    uniform float uMiroir;
    varying vec3 vN, vM, vC;
    varying float vH;
    void main() {
      vec4 l = lieu();
      float t = aAllure.z * l.w;
      vec3 p = position * t;
      vH = position.y / .22;
      p += l.xyz;
      p.y += .045 * step(1.75, abs(l.x)) * step(aAllure.x, .5);
      vN = normal;
      vC = teinteDe();
      vM = p;
      p.y *= uMiroir;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${ATMOSPHERE}${OEIL}
    varying vec3 vN, vM, vC;
    varying float vH;
    void main() {
      vec3 V = normalize(oeil() - vM);
      float f = max(dot(normalize(vN), V), 0.);
      vec3 c = vC * (.30 + 1.25 * smoothstep(0., .95, vH)) * (.55 + .65 * f);
      c = mix(c, ORANGE * 1.4 + vC * .5, uLueur * .35);
      gl_FragColor = vec4(finir(c, vM, oeil()), 1.);
    }
  `,
}

/** Halo au sol et éclat autour de chaque étudiant (sans jamais descendre sous deux pixels). */
export const eclat = {
  sommets: /* glsl */ `
    ${FOULE}
    uniform float uPixel;
    attribute float aSol;
    varying vec2 vUv;
    varying vec3 vC, vM;
    void main() {
      vec4 l = lieu();
      vUv = position.xy;
      vC = teinteDe() * l.w * mix(.75, .20, aSol) * (aAllure.x > 1.5 && aAllure.x < 2.5 ? .30 : 1.);
      vec3 p = l.xyz;
      p.y += .045 * step(1.75, abs(l.x)) * step(aAllure.x, .5);
      if (aSol > .5) {
        p += vec3(position.x, .055 + step(1.5, aAllure.x) * .02, position.y) * vec3(.42, 1., .42) * l.w;
        vM = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      } else {
        p.y += .17 * aAllure.z;
        vM = p;
        vec4 v = viewMatrix * vec4(p, 1.);
        float r = max(.13, -v.z * uPixel * 2.2);
        vC *= .13 / r * mix(1., 2.2, smoothstep(.13, .3, r));
        v.xyz += vec3(position.xy * r, .12);
        gl_Position = projectionMatrix * v;
      }
    }
  `,
  fragments: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vC, vM;
    uniform float uBord, uLueur;
    void main() {
      float d = dot(vUv, vUv);
      if (d > 1.) discard;
      float a = exp(-d * 4.2) - .015;
      vec2 q = vec2(10., 21.65) - abs(vM.xz);
      a *= mix(smoothstep(0., 2., min(q.x, q.y)), 1., uBord);
      gl_FragColor = vec4(mix(vC, vec3(1., .25, .06) * dot(vC, vec3(.4)), uLueur * .4) * a, 1.);
    }
  `,
}

/** Halos fixes : lampadaires, projecteurs. */
export const halo = {
  sommets: /* glsl */ `
    ${ESPACE}
    attribute vec4 aLieu;
    attribute vec4 aTeinte;
    uniform float uForces[5];
    uniform float uPixel;
    varying vec2 vUv;
    varying vec3 vC, vM;
    void main() {
      vUv = position.xy;
      float force = aTeinte.w < -.5 ? .30 : uForces[int(aTeinte.w + .5)];
      vC = aTeinte.rgb * force;
      vec3 p = aLieu.xyz;
      p.x += sign(aLieu.x) * uOuverture;
      vM = p;
      p.y *= uMiroir;
      vec4 v = viewMatrix * vec4(p, 1.);
      float r = max(aLieu.w, -v.z * uPixel * 3.);
      vC *= mix(1., .55, smoothstep(aLieu.w, aLieu.w * 2.5, r));
      v.xyz += vec3(position.xy * r, r * .4);
      gl_Position = projectionMatrix * v;
    }
  `,
  fragments: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vC, vM;
    uniform float uBord;
    void main() {
      float d = length(vUv);
      if (d > 1.) discard;
      float a = pow(1. - d, 2.6) * .55 + exp(-d * d * 60.) * .9;
      vec2 q = vec2(10., 21.65) - abs(vM.xz);
      a *= mix(smoothstep(0., 2., min(q.x, q.y)), 1., uBord);
      gl_FragColor = vec4(vC * a, 1.);
    }
  `,
}

/** Faisceaux : cônes additifs, doux sur les bords, qui s'éteignent avec la distance. */
export const faisceau = {
  sommets: /* glsl */ `
    ${ESPACE}
    attribute vec4 aDepart, aArrivee, aTeinte;
    uniform float uForces[5];
    uniform vec4 uMats;
    varying vec3 vM, vN, vC;
    varying float vT;
    void main() {
      vec3 axe = aArrivee.xyz - aDepart.xyz;
      vec3 d = normalize(axe);
      vec3 u = normalize(cross(d, abs(d.y) > .95 ? vec3(1., 0., 0.) : vec3(0., 1., 0.)));
      vec3 v = cross(u, d);
      float r = mix(aDepart.w, aArrivee.w, position.y);
      vec3 radial = u * position.x + v * position.z;
      vec3 p = aDepart.xyz + axe * position.y + radial * r;
      vN = radial;
      vT = position.y;
      float mat = aTeinte.w;
      float force = mat < 3.5 ? uMats[int(mat + .5)] : uForces[int(mat - 9.5)];
      vC = aTeinte.rgb * force;
      p.x += sign(aDepart.x) * uOuverture;
      vM = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}
    uniform float uTemps;
    varying vec3 vM, vN, vC;
    varying float vT;
    void main() {
      vec3 V = normalize(cameraPosition - vM);
      float f = abs(dot(normalize(vN), V));
      float a = pow(f, 1.8) * pow(clamp(1. - vT, 0., 1.), 1.6) * smoothstep(0., .03, vT);
      a *= .8 + .35 * bruit(vM.xy * 2.2 + uTemps * .15) ;
      gl_FragColor = vec4(vC * a, 1.);
    }
  `,
}

/** Rubans lumineux : les services qui passent de main en main. */
export const arc = {
  sommets: /* glsl */ `
    ${ESPACE}
    attribute vec4 aDepart, aArrivee, aTeinte;
    uniform float uPixel;
    varying float vT, vB;
    varying vec3 vC;
    varying float vRang;
    vec3 point(float t) {
      vec3 p = mix(aDepart.xyz, aArrivee.xyz, t);
      p.y += aDepart.w * 4. * t * (1. - t);
      return p;
    }
    void main() {
      float t = position.x;
      vec3 p = point(t);
      vec3 tangente = normalize(point(t + .01) - point(t - .01));
      p.x += sign(p.x) * uOuverture;
      vec3 vers = normalize(cameraPosition - p);
      vec3 cote = normalize(cross(tangente, vers));
      float dist = length(cameraPosition - p);
      p += cote * position.y * max(.075, dist * uPixel * 2.4);
      vT = t;
      vB = position.y;
      vC = aTeinte.rgb;
      vRang = aArrivee.w;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    uniform float uTemps, uPassage, uForceArcs;
    varying float vT, vB, vRang;
    varying vec3 vC;
    void main() {
      float tete = uPassage - vRang;
      float trace = smoothstep(tete, tete - .06, vT) * step(0., tete);
      float vie = fract(uTemps * .22 - vRang * .37);
      float pouls = exp(-abs(vT - vie) * 16.) * step(1.05, tete);
      float bout = exp(-abs(vT - tete) * 14.) * step(tete, 1.02);
      float ame = exp(-vB * vB * 26.);
      float voile = exp(-vB * vB * 3.4) * .20;
      float reste = mix(1., .42, smoothstep(1., 2.6, tete));
      vec3 c = vC * (ame + voile) * trace * reste + (vC * .5 + .5) * ame * (pouls * .9 + bout * 2.2) * step(0., tete);
      gl_FragColor = vec4(c * uForceArcs, 1.);
    }
  `,
}

/** Le ciel : dégradé du crépuscule à la nuit. */
export const dome = {
  sommets: /* glsl */ `
    varying vec3 vD;
    void main() {
      vD = position;
      vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 50., 1.);
      gl_Position = p.xyww;
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}
    varying vec3 vD;
    void main() {
      vec3 d = normalize(vD);
      vec3 c = ciel(d) + halos(cameraPosition, d, 60.);
      c += uLueur * ORANGE * .55 * exp(-length(d - normalize(uPorte - cameraPosition)) * 5.);
      c += (h21(gl_FragCoord.xy + fract(uTemps) * 91.) - .5) * .0012;
      gl_FragColor = vec4(c, 1.);
    }
  `,
}

/** Obscurité calme sous le texte, et grain léger contre les bandes. */
export const voile = {
  sommets: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
  `,
  fragments: /* glsl */ `
    ${HASARD}
    uniform float uVoile, uBas, uTemps;
    varying vec2 vUv;
    void main() {
      float g = 1. - smoothstep(.20, .62, vUv.x);
      float b = 1. - smoothstep(.36, .60, vUv.y);
      float a = mix(g * (.80 + .12 * (1. - abs(vUv.y - .5) * 2.)), b * .92, uBas) * uVoile;
      a += (h21(gl_FragCoord.xy + fract(uTemps) * 57.) - .5) * .012;
      gl_FragColor = vec4(vec3(.0021, .0021, .0030), clamp(a, 0., 1.));
    }
  `,
}

/** Lumière cuite : r lampadaires, g fenêtres, b ciel visible, a dernier rayon du soir. */
export const cuisson = {
  sommets: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
  `,
  fragments: /* glsl */ `
    uniform sampler2D uRelief;
    uniform vec3 uLampes[80];
    uniform int uNombre;
    varying vec2 vUv;
    const vec2 TAILLE = vec2(22., 45.);
    const vec3 SOLEIL = normalize(vec3(-.42, .23, -.88));
    float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 P = (vUv - .5) * TAILLE;
      float ciel = 0., chaud = 0.;
      float a0 = h21(floor(vUv * 900.)) * .7;
      for (int i = 0; i < DIRECTIONS; i++) {
        float a = (float(i) + a0) * 6.28318 / float(DIRECTIONS);
        vec2 d = vec2(cos(a), sin(a));
        float m = 0., g = 0.;
        for (int j = 1; j <= PAS; j++) {
          float t = pow(float(j) / float(PAS), 1.6) * 5.2;
          vec2 r = texture2D(uRelief, (P + d * t) / TAILLE + .5).rg;
          float s = r.r / t;
          if (s > m) { m = s; g = r.g * exp(-t * .45); }
        }
        float sinus = m / sqrt(1. + m * m);
        ciel += 1. - sinus;
        chaud += sinus * g;
      }
      ciel /= float(DIRECTIONS);
      chaud /= float(DIRECTIONS);
      float soir = 1.;
      vec2 s = normalize(SOLEIL.xz);
      float pente = SOLEIL.y / length(SOLEIL.xz);
      for (int j = 1; j <= 40; j++) {
        float t = float(j) * .16;
        float h = texture2D(uRelief, (P + s * t) / TAILLE + .5).r;
        soir = min(soir, 1. - smoothstep(-.02 - .05 * t, .04 + .06 * t, h - t * pente));
      }
      float lampe = 0.;
      for (int i = 0; i < 80; i++) {
        if (i >= uNombre) break;
        vec2 v = P - uLampes[i].xy;
        float h = uLampes[i].z * 1.25;
        lampe += .20 * h / pow(dot(v, v) + h * h, 1.5);
      }
      gl_FragColor = vec4(min(lampe, 2.4) * .42, chaud * 1.5, ciel * ciel, soir);
    }
  `,
}

/** Trajectoire du ballon, partagée avec `ballonA` dans campus.ts. */
export const VOL = { a: [-1.75, 3.75, 18.3], b: [-3.6, 4.6, 12.4], c: [-5.45, 0.2, 7.12] } as const
const v3 = (v: readonly number[]) => `vec3(${v.map((n) => n.toFixed(3)).join(", ")})`

export const ballon = {
  sommets: /* glsl */ `
    uniform vec3 uCentre;
    uniform mat3 uRoulis;
    varying vec3 vO, vN, vM;
    void main() {
      vO = normal;
      vN = uRoulis * normal;
      vM = uRoulis * position + uCentre;
      gl_Position = projectionMatrix * viewMatrix * vec4(vM, 1.);
    }
  `,
  /** Pentagones sombres aux douze sommets de l'icosaèdre, coutures entre les hexagones. */
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}
    varying vec3 vO, vN, vM;
    void main() {
      vec3 n = normalize(vO), a = abs(n);
      const float f = .52573, g = .85065;
      float m = max(dot(a, vec3(0., f, g)), max(dot(a, vec3(f, g, 0.)), dot(a, vec3(g, 0., f))));
      const float h = .57735, i = .35682, j = .93417;
      vec4 d = vec4(dot(a, vec3(h)), dot(a, vec3(0., j, i)), dot(a, vec3(i, 0., j)), dot(a, vec3(j, i, 0.)));
      float p = max(max(d.x, d.y), max(d.z, d.w));
      float s = min(max(d.x, d.y), max(d.z, d.w));
      s = max(s, max(min(d.x, d.y), min(d.z, d.w)));
      float w = fwidth(m) + .002;
      float noir = smoothstep(.932 - w, .932 + w, m);
      float couture = (1. - smoothstep(.008, .016 + w, p - s)) * (1. - noir);
      vec3 alb = mix(vec3(.88), vec3(.012, .014, .02), noir) * (1. - .6 * couture);
      vec3 N = normalize(vN), V = normalize(cameraPosition - vM);
      vec3 c = eclairer(vM, N, V, alb, .5);
      c += alb * (vec3(.62, 1., .72) * (.30 + .55 * max(dot(N, normalize(vec3(-.5, .5, -.6))), 0.)) + vec3(.30, .34, .42) * max(N.y, 0.)) * uForces[0];
      gl_FragColor = vec4(finir(c, vM, cameraPosition), 1.);
    }
  `,
}

export const trainee = {
  sommets: /* glsl */ `
    uniform float uVol, uPixel;
    varying vec2 vT;
    vec3 vol(float t) { float u = 1. - t; return u * u * ${v3(VOL.a)} + 2. * u * t * ${v3(VOL.b)} + t * t * ${v3(VOL.c)}; }
    void main() {
      float t = clamp(uVol - (1. - position.x) * .42, 0., 1.);
      vec3 p = vol(t);
      vec3 d = normalize(vol(t + .01) - vol(t - .01));
      vec3 c = normalize(cross(d, normalize(cameraPosition - p)));
      p += c * position.y * .13 * (.15 + .85 * position.x);
      vT = position.xy;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    uniform float uVol;
    uniform float uForces[5];
    varying vec2 vT;
    void main() {
      float vie = smoothstep(0., .06, uVol) * (1. - smoothstep(.92, 1., uVol)) * uForces[0];
      float a = pow(clamp(vT.x, 0., 1.), 1.8) * exp(-vT.y * vT.y * 3.2);
      gl_FragColor = vec4(mix(vec3(.012, .485, .089), vec3(.6, 1., .7), vT.x) * a * vie * .75, 1.);
    }
  `,
}

/** Rideau métallique de la boutique : il s'enroule vers le haut. */
export const rideau = {
  sommets: /* glsl */ `
    ${ESPACE}
    uniform float uRideau;
    uniform vec4 uBaie;
    varying vec3 vM, vP;
    varying float vL;
    void main() {
      float bas = mix(.06, .80, uRideau);
      vec3 p = vec3(uBaie.x + position.x * uBaie.z, mix(bas, .83, position.y * .5 + .5), uBaie.y);
      vL = p.y - bas;
      vP = p;
      p.x += uOuverture;
      vM = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}
    uniform float uRideau;
    varying vec3 vM, vP;
    varying float vL;
    void main() {
      float f = fract(vL / .052) * 2. - 1.;
      vec3 N = normalize(vec3(0., f * .75, 1.));
      vec3 c = eclairer(vP, N, normalize(cameraPosition - vM), vec3(.42, .43, .47), .4);
      c *= 1. - .6 * smoothstep(.8, 1., abs(f));
      c += vec3(1., .72, .42) * exp(-vL * 22.) * smoothstep(0., .08, uRideau) * 1.2;
      gl_FragColor = vec4(finir(c, vM, cameraPosition), 1.);
    }
  `,
}

/** Store en toile rayée, qui se déplie au-dessus de la vitrine. */
export const store = {
  sommets: /* glsl */ `
    ${ESPACE}
    uniform float uStore, uTemps;
    uniform vec4 uBaie;
    varying vec3 vM, vP;
    varying vec2 vU;
    void main() {
      vec2 u = position.xy * .5 + .5;
      float v = 1. - u.y;
      float toile = min(v / .84, 1.), volant = max(v - .84, 0.) / .16;
      float o = mix(.03, .62, uStore);
      vec3 p = vec3(uBaie.x + position.x * (uBaie.z + .08), 1.0 - toile * mix(.05, .20, uStore) - volant * .085, uBaie.y + .05 + toile * o);
      p.z += volant * .012 * sin(uTemps * 1.6 + position.x * 5.);
      vU = vec2(u.x, v);
      vP = p;
      p.x += uOuverture;
      vM = p;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}${LUMIERE}
    uniform float uStore;
    varying vec3 vM, vP;
    varying vec2 vU;
    void main() {
      float x = vU.x * 13.;
      float feston = .955 + .045 * sqrt(max(1. - pow(fract(x) * 2. - 1., 2.), 0.));
      if (vU.y > feston) discard;
      float w = fwidth(x);
      float raie = smoothstep(.5 - w, .5 + w, abs(fract(x * .5) - .5) * 2.);
      vec3 alb = mix(vec3(.86, .84, .82), vec3(1., .197, .447), raie);
      vec3 N = vU.y > .84 ? vec3(0., .1, 1.) : normalize(vec3(0., 1., .32));
      vec3 V = normalize(cameraPosition - vM);
      vec3 c = eclairer(vP, N, V, alb, .05) * (vU.y > .84 ? .85 : 1.);
      // la vitrine éclaire la toile par transparence
      c += alb * vec3(1., .74, .50) * uForces[4] * (.20 + .30 * vU.y);
      gl_FragColor = vec4(finir(c, vM, cameraPosition), 1.);
    }
  `,
}

/** Les deux promeneurs du jardin, plus grands que les autres. */
export const promeneur = {
  sommets: /* glsl */ `
    uniform vec3 uCentre;
    uniform float uTaille;
    varying vec3 vN, vM;
    varying float vH;
    void main() {
      vH = position.y / .22;
      vN = normal;
      vM = position * uTaille + uCentre;
      gl_Position = projectionMatrix * viewMatrix * vec4(vM, 1.);
    }
  `,
  fragments: /* glsl */ `
    ${ATMOSPHERE}
    uniform vec3 uCouleur;
    varying vec3 vN, vM;
    varying float vH;
    void main() {
      float f = max(dot(normalize(vN), normalize(cameraPosition - vM)), 0.);
      vec3 c = (uCouleur * (.5 + 1.1 * vH) + .35 * vH) * (.5 + .7 * f);
      gl_FragColor = vec4(finir(c, vM, cameraPosition), 1.);
    }
  `,
}

/** Halos mobiles : les deux promeneurs, le ballon, l'artiste, la vitrine. */
export const phare = {
  sommets: /* glsl */ `
    attribute vec4 aLieu, aTeinte;
    varying vec2 vUv;
    varying vec3 vC;
    void main() {
      vUv = position.xy;
      vC = aTeinte.rgb;
      vec4 v = viewMatrix * vec4(aLieu.xyz, 1.);
      v.xyz += vec3(position.xy * aLieu.w, .15 + aLieu.w * .7);
      gl_Position = projectionMatrix * v;
    }
  `,
  fragments: /* glsl */ `
    varying vec2 vUv;
    varying vec3 vC;
    void main() {
      float d = length(vUv);
      if (d > 1.) discard;
      gl_FragColor = vec4(vC * (pow(1. - d, 2.4) * .5 + exp(-d * d * 40.) * .5), 1.);
    }
  `,
}

/** La brume qui cache les bords du téléphone jusqu'à la révélation. */
export const plaine = {
  sommets: /* glsl */ `
    varying vec3 vM;
    void main() { vM = vec3(position.x, .004, position.z); gl_Position = projectionMatrix * viewMatrix * vec4(vM, 1.); }
  `,
  fragments: /* glsl */ `
    ${HASARD}${ATMOSPHERE}
    varying vec3 vM;
    void main() {
      vec2 q = abs(vM.xz) - vec2(10., 21.65) + 3.1;
      float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 3.1;
      if (d < -.03) discard;
      vec3 v = vM - cameraPosition;
      float s = length(v);
      v /= s;
      vec3 c = horizon(v) + halos(cameraPosition, v, s);
      c += uLueur * ORANGE * .55 * exp(-length(v - normalize(uPorte - cameraPosition)) * 5.);
      c += (h21(gl_FragCoord.xy + fract(uTemps) * 91.) - .5) * .0012;
      gl_FragColor = vec4(c, 1. - uBord);
    }
  `,
}

/** La lueur orange au bout de l'allée, et son reflet dans le bassin. */
export const lueur = {
  sommets: /* glsl */ `
    uniform vec3 uPorte;
    uniform float uMiroir;
    varying vec2 vUv;
    varying float vH;
    void main() {
      vUv = position.xy;
      vec3 p = uPorte;
      p.y *= uMiroir;
      vec4 v = viewMatrix * vec4(p, 1.);
      v.xy += position.xy * vec2(13., 10.);
      vH = p.y + position.y * 10.;
      gl_Position = projectionMatrix * v;
    }
  `,
  fragments: /* glsl */ `
    uniform float uLueur, uTemps, uMiroir;
    varying vec2 vUv;
    varying float vH;
    void main() {
      float d = length(vUv);
      // le reflet reste sous la ligne du sol
      if (d > 1. || (uMiroir < 0. && vH > 0.)) discard;
      float r = .96 + .04 * sin(uTemps * 1.3);
      vec3 c = vec3(1., .083, .007) * pow(1. - d, 2.2) * 1.2 + vec3(1., .30, .08) * exp(-d * d * 70.) * 2.;
      gl_FragColor = vec4(c * uLueur * r, 1.);
    }
  `,
}
