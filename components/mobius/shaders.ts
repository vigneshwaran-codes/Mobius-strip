/**
 * Builds the shared GLSL vertex deformation & hover/cut/intro transform chunk
 * injected into physical glass, depth-shadow, wireframe, edge rail, and core materials.
 */
export function createBoxHoverGlsl(rCutLoop: number): string {
  return /* glsl */ `
    #define MAX_IMPULSES 8
    #define R_CUT_LOOP ${rCutLoop.toFixed(2)}
    uniform vec4 uImpulses[MAX_IMPULSES];
    uniform vec4 uImpulseNormals[MAX_IMPULSES];
    uniform float uImpulseDur;
    uniform vec3 uHoverPos;
    uniform float uHoverStrength;
    uniform vec4 uClickPulse;
    uniform float uMotionScale;
    uniform float uManualSplit;
    uniform float uLoadPhase;
    uniform float uTime;
    uniform float uFlicker;
    uniform float uIntro;
    uniform float uCut;
    uniform float uCutRaw;
    uniform vec2 uCutArc;
    uniform float uCutW;
    uniform float uIsRim;
    attribute vec3 aBoxCenter;
    attribute vec3 aPieceCenter;
    attribute vec3 aBoxNormal;
    attribute vec3 aBoxTanU;
    attribute vec3 aBoxTanV;
    attribute float aBoxSeed;
    attribute float aPieceIndex;
    attribute float aBoxU;
    attribute vec4 aCutData; // (s, wLocal, nLocal, cutHalf)
    attribute vec2 aCutBoxS; // (sMid, pieceWLocal)

    void cutLoopFrame(float s, out vec3 center, out vec3 tanU, out vec3 dirV, out vec3 dirN) {
      float th = s * 0.5;
      float ct = cos(th);
      float st = sin(th);
      center = vec3(R_CUT_LOOP * ct, 0.58 * sin(2.0 * th) + 0.16, R_CUT_LOOP * st);
      tanU = normalize(vec3(-R_CUT_LOOP * st, 1.16 * cos(2.0 * th), R_CUT_LOOP * ct));
      vec3 bRef = normalize(cross(tanU, vec3(0.0, 1.0, 0.0)));
      vec3 nRef = normalize(cross(bRef, tanU));
      dirV = bRef * ct + nRef * st;
      dirN = -bRef * st + nRef * ct;
    }

    float computeLoadGlow() {
      float uNorm = mix(aBoxU, aCutData.x / 12.566370614, uCut);
      float d = abs(fract(uNorm - uLoadPhase + 0.5) - 0.5);
      float head = smoothstep(0.11, 0.0, d);
      float trail = smoothstep(0.28, 0.0, fract(uLoadPhase - uNorm)) * 0.45;
      return clamp(head + trail, 0.0, 1.0);
    }

    void computeBoxTransform(vec3 pos, vec3 nrm, out vec3 outPos, out vec3 outNrm, out float outHover, out float outLoad) {
      vec3 basePos = pos;
      vec3 baseNrm = nrm;
      vec3 curBoxCenter = aBoxCenter;
      vec3 curPieceCenter = aPieceCenter;
      vec3 curTanU = aBoxTanU;
      vec3 curTanV = aBoxTanV;
      vec3 curBoxNorm = aBoxNormal;

      float cutSeamGlow = 0.0;
      if (uCutRaw > 0.0005 || uCutArc.y > 0.001) {
        float uCell = aBoxU * 6.2831853;
        float relU = mod(uCell - uCutArc.x + 6.2831853, 6.2831853);
        float isArcFull = step(6.24, uCutArc.y);
        float cellSliced = max(
          isArcFull,
          step(0.002, uCutArc.y) * (1.0 - smoothstep(max(uCutArc.y - 0.09, 0.0), uCutArc.y + 0.02, relU))
        );
        float tipDist = min(abs(relU - uCutArc.y), 6.2831853 - abs(relU - uCutArc.y));
        float laserHead = step(0.002, uCutArc.y) * (1.0 - isArcFull) * exp(-tipDist * tipDist * 28.0);
        float seamGap = cellSliced * 0.24 * (1.0 - smoothstep(0.55, 0.92, uCutRaw));
        curPieceCenter += curTanV * (aCutData.w * seamGap);
        basePos += curTanV * (aCutData.w * seamGap);

        if (uCut > 0.0005) {
          vec3 cP; vec3 cT; vec3 cV; vec3 cN;
          cutLoopFrame(aCutData.x, cP, cT, cV, cN);
          vec3 cutPos = cP + cV * (aCutData.y * uCutW) + cN * aCutData.z;
          float archLift = sin(uCut * 3.14159265);
          cutPos += vec3(0.0, aCutData.w * archLift * 0.82, 0.0) + cN * (aCutData.w * archLift * 0.36);

          vec3 mC; vec3 mT; vec3 mV; vec3 mN;
          cutLoopFrame(aCutBoxS.x, mC, mT, mV, mN);
          vec3 cutPieceC = mC + mV * (aCutBoxS.y * uCutW) + vec3(0.0, aCutData.w * archLift * 0.82, 0.0) + mN * (aCutData.w * archLift * 0.36);
          float h = aCutData.w;
          vec3 cutNrm = normalize(
            mT * dot(nrm, aBoxTanU) +
            mV * (dot(nrm, aBoxTanV) * h) +
            mN * (dot(nrm, aBoxNormal) * h)
          );

          basePos = mix(basePos, cutPos, uCut);
          baseNrm = normalize(mix(nrm, cutNrm, uCut));
          curBoxCenter = mix(aBoxCenter, mC, uCut);
          curPieceCenter = mix(curPieceCenter, cutPieceC, uCut);
          curTanU = normalize(mix(aBoxTanU, mT, uCut));
          curTanV = normalize(mix(aBoxTanV, mV * h, uCut));
          curBoxNorm = normalize(mix(aBoxNormal, mN * h, uCut));
        }

        float nearCenterSeam = 1.0 - clamp(abs(aPieceIndex), 0.0, 1.0);
        cutSeamGlow = clamp(laserHead * (0.45 + 0.95 * nearCenterSeam) + sin(uCut * 3.14159265) * 0.65, 0.0, 1.0);
      }

      vec3 rel = basePos - curPieceCenter;
      vec3 offset = vec3(0.0);
      float hoverGlow = 0.0;
      float rollAngle = 0.0;
      float yawAngle = 0.0;

      float bandCenter = 1.0 - clamp(abs(aPieceIndex), 0.0, 1.0);
      float flowWave = sin(aBoxU * 6.2831853 * 4.0 - uTime * 3.2 + abs(aPieceIndex) * 0.85);

      // 1. Motion-designer continuous magnetic louver wave under cursor
      float dHover = distance(curBoxCenter, uHoverPos);
      float magField = exp(-dHover * dHover * 0.92) * uHoverStrength * uMotionScale;
      if (uIsRim < 0.5 && magField > 0.002) {
        vec3 toCur = uHoverPos - curBoxCenter;
        float nSign = dot(curBoxNorm, toCur) >= 0.0 ? 1.0 : -1.0;
        offset += curBoxNorm * (nSign * mix(0.14, 0.34, bandCenter) * magField);
        offset += curTanV * (aPieceIndex * 0.16 * magField);
        rollAngle += (0.28 * bandCenter * flowWave + aPieceIndex * 0.22 * nSign) * magField;
        yawAngle += 0.12 * flowWave * magField;
        hoverGlow = max(hoverGlow, magField);
      } else if (magField > 0.002) {
        offset += curTanV * (aPieceIndex * 0.045 * magField);
        hoverGlow = max(hoverGlow, magField * 0.75);
      }

      // 2. Smooth damped spring wake trailing pointer motion across the surface
      if (uIsRim < 0.5) {
        for (int i = 0; i < MAX_IMPULSES; i++) {
          float age = uImpulses[i].w;
          if (age >= 0.0 && age < uImpulseDur) {
            float d = distance(curBoxCenter, uImpulses[i].xyz);
            float spatial = exp(-d * d * 1.15);
            if (spatial > 0.004) {
              float tNorm = age / uImpulseDur;
              float springEnv = sin(tNorm * 3.14159265) * exp(-tNorm * 1.55) * spatial * uImpulseNormals[i].w * uMotionScale;
              vec3 impN = uImpulseNormals[i].xyz;
              float nSign = dot(curBoxNorm, impN) >= 0.0 ? 1.0 : -1.0;
              vec3 liftDir = normalize(mix(curBoxNorm * nSign, impN, 0.55));
              offset += liftDir * (mix(0.18, 0.42, bandCenter) * springEnv);
              offset += curTanV * (aPieceIndex * 0.22 * springEnv);
              rollAngle += (aPieceIndex * nSign * 0.32 + 0.18 * flowWave) * springEnv;
              hoverGlow = max(hoverGlow, springEnv * 1.15);
            }
          }
        }
      }

      // 3. Traveling click soliton ripple wrapping continuously around the loop
      if (uClickPulse.w > 0.0 && uClickPulse.w < 2.2) {
        float cAge = uClickPulse.w;
        float cDist = distance(curBoxCenter, uClickPulse.xyz);
        float front = cAge * 4.4;
        float ring = exp(-pow(cDist - front, 2.0) * 2.2) * (1.0 - smoothstep(0.6, 2.2, cAge));
        if (uIsRim < 0.5 && ring > 0.003) {
          offset += curBoxNorm * (0.28 * bandCenter * ring * uMotionScale);
          rollAngle += 0.36 * ring * uMotionScale;
        }
        hoverGlow = max(hoverGlow, ring * 1.3);
      }

      // 4. Manual exploded architectural inspection from Options drawer
      if (uIsRim < 0.5 && uManualSplit > 0.001) {
        float m = uManualSplit * uMotionScale;
        offset += curBoxNorm * (mix(0.24, 0.56, bandCenter) * m);
        offset += curTanV * (aPieceIndex * 0.52 * m);
        rollAngle += aPieceIndex * 0.32 * m;
        hoverGlow = max(hoverGlow, uManualSplit * 0.85);
      }

      // 5. Entrance 3D motion-render assembly wave rising from hologram mat
      if (uIntro > 0.001) {
        float cellReveal = clamp(uIntro * 1.45 - (1.0 - aBoxU) * 0.45, 0.0, 1.0);
        float cSq = cellReveal * cellReveal;
        offset += curBoxNorm * (0.48 * cSq * (1.0 - 0.5 * step(0.5, uIsRim)));
        offset.y -= 0.72 * cSq;
        rollAngle += (0.85 + aPieceIndex * 0.4) * cSq;
        hoverGlow = max(hoverGlow, cellReveal * 0.85);
      }

      // 6. Periodic 3-second GPU motion-graphic double-beat holographic flicker
      float flickerWave = 0.0;
      if (uFlicker > 0.005) {
        flickerWave = uFlicker * (0.48 + 0.52 * sin(aBoxU * 25.1327 - uTime * 28.0 + aBoxSeed * 6.28318));
        if (uIsRim < 0.5) {
          offset += curBoxNorm * (0.042 * flickerWave * uMotionScale);
        }
      }

      float cr = cos(rollAngle);
      float sr = sin(rollAngle);
      vec3 r1 = rel * cr + cross(curTanU, rel) * sr + curTanU * dot(curTanU, rel) * (1.0 - cr);
      vec3 n1 = baseNrm * cr + cross(curTanU, baseNrm) * sr + curTanU * dot(curTanU, baseNrm) * (1.0 - cr);

      float cy = cos(yawAngle);
      float sy = sin(yawAngle);
      vec3 r2 = r1 * cy + cross(curBoxNorm, r1) * sy + curBoxNorm * dot(curBoxNorm, r1) * (1.0 - cy);
      outNrm = n1 * cy + cross(curBoxNorm, n1) * sy + curBoxNorm * dot(curBoxNorm, n1) * (1.0 - cy);

      outPos = curPieceCenter + r2 + offset;

      float prox = smoothstep(1.65, 0.0, dHover) * uHoverStrength;
      outHover = clamp(hoverGlow * 1.15 + prox * 0.55 + cutSeamGlow + flickerWave * 0.42, 0.0, 1.0);
      outLoad = clamp(computeLoadGlow() + prox * 0.55 + hoverGlow * 0.45 + cutSeamGlow * 0.75 + flickerWave * 0.88, 0.0, 1.0);
    }
  `
}
