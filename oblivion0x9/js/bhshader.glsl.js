/* Buco nero di Schwarzschild SENZA disco: solo l'ombra e la lente gravitazionale sul cielo.
   Stesso ray tracer di ORIZZONTE (geodetiche nulle, unità rs = 1). */
window.BH_FRAG = `
    precision highp float;
    uniform vec2 uView, uRes;
    uniform float uT, uFov, uStepK, uDark, uSky, uRing;
    uniform vec3 uCam, uFwd, uRight, uUp;
    #define MAXSTEPS __STEPS__

    float hash13(vec3 p){ p = fract(p*0.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
    float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*0.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
      return mix(mix(hash12(i), hash12(i+vec2(1,0)), f.x), mix(hash12(i+vec2(0,1)), hash12(i+vec2(1,1)), f.x), f.y);
    }
    float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }

    vec3 stars(vec3 d, float scale, float thr){
      vec3 q = d*scale; vec3 id = floor(q); vec3 f = fract(q)-0.5;
      float hsh = hash13(id);
      if(hsh < thr) return vec3(0.0);
      vec3 off = vec3(hash13(id+1.3), hash13(id+7.1), hash13(id+3.7))-0.5;
      float dd = length(f - off*0.6);
      float b = smoothstep(0.11, 0.0, dd) * (hsh-thr)/(1.0-thr);
      vec3 tint = mix(vec3(0.85,0.88,1.0), vec3(1.0,0.86,0.72), hash13(id+5.0)*0.6);
      return tint*b*4.5;
    }
    // cielo freddo e quasi nero: stelle e una Via Lattea appena accennata
    vec3 sky(vec3 d){
      vec3 col = stars(d, 70.0, 0.962) + stars(d, 160.0, 0.975)*0.6 + stars(d, 340.0, 0.985)*0.4;
      vec3 n = normalize(vec3(0.35, 0.85, 0.4));
      float y = dot(d, n);
      float band = exp(-y*y*14.0);
      vec2 bp = vec2(d.x*4.0 + d.y*1.5, d.z*4.0) + vec2(y*6.0, -y*3.0);
      float neb = fbm(bp*1.6);
      float dust = smoothstep(0.42, 0.72, fbm(bp*3.0+4.0));
      col += band * mix(vec3(0.30,0.33,0.40), vec3(0.62,0.64,0.72), neb) * (0.10 + 0.34*neb) * (1.0 - 0.8*dust);
      return col * uSky;
    }

    void main(){
      vec2 vUv = gl_FragCoord.xy / uView;
      vec2 uv = (vUv*2.0 - 1.0); uv.x *= uRes.x/uRes.y;
      vec3 rd = normalize(uFwd*uFov + uRight*uv.x + uUp*uv.y);
      vec3 p = uCam, v = rd;
      vec3 hv = cross(p, v); float h2 = dot(hv, hv);
      vec3 col = vec3(0.0); bool hole = false; float minR = 100.0;
      for(int i=0;i<MAXSTEPS;i++){
        float r2 = dot(p,p);
        if(r2 < 1.0){ hole = true; break; }
        float r = sqrt(r2);
        minR = min(minR, r);
        float dt = clamp(uStepK*r, 0.015, 2.5);
        v += -1.5*h2*p/(r2*r2*r)*dt;
        p += v*dt;
        if(r2 > 2500.0 && dot(p, v) > 0.0) break;
      }
      if(!hole) col = sky(normalize(v));
      // anello fotonico: un filo di luce fredda, appena visibile
      col += vec3(0.75,0.82,1.0)*smoothstep(0.05,0.0,abs(minR-1.5))*0.22*uRing;
      col *= 1.5;
      col = col/(1.0+col*0.7);
      float vig = 1.0 - 0.55*dot(vUv-0.5, vUv-0.5)*2.0;
      float grain = (hash12(gl_FragCoord.xy + fract(uT)*91.0) - 0.5) * 0.025;
      col = col*vig + grain;
      col *= (1.0 - uDark);
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`;
