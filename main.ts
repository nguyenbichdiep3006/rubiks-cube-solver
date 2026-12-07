// Derive 54-facelet move permutations from 3D geometry (original derivation).
const FACES = 'URFDLB';
// position of facelet (face, r, c) in 3D, from the net in the kit header
function pos(face, r, c) {
  switch(face){
    case 'U': return [c-1, 1, r-1];
    case 'D': return [c-1, -1, 1-r];
    case 'R': return [1, 1-r, 1-c];
    case 'L': return [-1, 1-r, c-1];
    case 'F': return [c-1, 1-r, 1];
    case 'B': return [1-c, 1-r, -1];
  }
}
const NORM = {U:[0,1,0],R:[1,0,0],F:[0,0,1],D:[0,-1,0],L:[-1,0,0],B:[0,0,-1]};
// rotation matrices as functions on [x,y,z], clockwise as seen from outside the face
function rot(face){
  if(face==='U') return ([x,y,z])=>[-z,y,x];      // Ry(-90)
  if(face==='D') return ([x,y,z])=>[z,y,-x];      // Ry(+90)
  if(face==='R') return ([x,y,z])=>[x,z,-y];      // Rx(-90)
  if(face==='L') return ([x,y,z])=>[x,-z,y];      // Rx(+90)
  if(face==='F') return ([x,y,z])=>[y,-x,z];      // Rz(-90)
  if(face==='B') return ([x,y,z])=>[-y,x,z];      // Rz(+90)
}
const key = (p,n)=> p.join(',')+'|'+n.join(',');
const idxOf = new Map();
for(let f=0;f<6;f++) for(let r=0;r<3;r++) for(let c=0;c<3;c++){
  const face=FACES[f];
  idxOf.set(key(pos(face,r,c), NORM[face]), f*9+r*3+c);
}
function quarterPerm(face){
  const R=rot(face);
  const axis = face==='U'||face==='D' ? 1 : face==='R'||face==='L' ? 0 : 2;
  const layer = (face==='U'||face==='R'||face==='F') ? 1 : -1;
  const perm = new Array(54);
  for(let i=0;i<54;i++) perm[i]=i;
  for(let f=0;f<6;f++) for(let r=0;r<3;r++) for(let c=0;c<3;c++){
    const face2=FACES[f]; const p=pos(face2,r,c); const n=NORM[face2];
    if(p[axis]!==layer) continue;
    const p2=R(p), n2=R(n);
    const dest = idxOf.get(key(p2,n2));
    if(dest===undefined) throw new Error('no dest '+face+' '+p+' '+n);
    perm[dest]=f*9+r*3+c; // new[dest]=old[src]
  }
  return perm;
}
function compose(a,b){ // apply a then b: new[i]=old[ a[b[i]] ]? define perm as new[dest]=old[src]; compose p then q: result[dest]=old[p[q[dest]]]
  const out=new Array(54); for(let i=0;i<54;i++) out[i]=a[b[i]]; return out;
}
const MOVES=[]; // 18 perms, m=face*3+power
for(let f=0;f<6;f++){
  const q=quarterPerm(FACES[f]);
  MOVES.push(q);
  MOVES.push(compose(q,q));
  MOVES.push(compose(compose(q,q),q));
}
const moveName=(m)=>FACES[(m/3)|0]+['','2',"'"][m%3];
function applyFacelets(s, moves){
  let a=s.split('');
  for(const m of moves){ const p=MOVES[m]; const b=new Array(54); for(let i=0;i<54;i++) b[i]=a[p[i]]; a=b; }
  return a.join('');
}

// Own Kociemba two-phase solver, derived from 3D geometry + standard Kociemba coordinates.
// Facelet indices: U 0-8, R 9-17, F 18-26, D 27-35, L 36-44, B 45-53.

const SOLVED='UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
const f=(face,n)=>9*FACES.indexOf(face)+n-1;
const CORNER_FACELET=[
 [f('U',9),f('R',1),f('F',3)],[f('U',7),f('F',1),f('L',3)],
 [f('U',1),f('L',1),f('B',3)],[f('U',3),f('B',1),f('R',3)],
 [f('D',3),f('F',9),f('R',7)],[f('D',1),f('L',9),f('F',7)],
 [f('D',7),f('B',9),f('L',7)],[f('D',9),f('R',9),f('B',7)]];
const EDGE_FACELET=[
 [f('U',6),f('R',2)],[f('U',8),f('F',2)],[f('U',4),f('L',2)],[f('U',2),f('B',2)],
 [f('D',6),f('R',8)],[f('D',2),f('F',8)],[f('D',4),f('L',8)],[f('D',8),f('B',8)],
 [f('F',6),f('R',4)],[f('F',4),f('L',6)],[f('B',6),f('L',4)],[f('B',4),f('R',6)]];
const CORNER_COLOR=['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB'];
const EDGE_COLOR=['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR'];
// --- extract cubie coords from facelets ---
function coordsOf(s){
  const cp=new Array(8), co=new Array(8), ep=new Array(12), eo=new Array(12);
  for(let i=0;i<8;i++){
    let ori=0; while(ori<3 && s[CORNER_FACELET[i][ori]]!=='U' && s[CORNER_FACELET[i][ori]]!=='D') ori++;
    const col1=s[CORNER_FACELET[i][(ori+1)%3]], col2=s[CORNER_FACELET[i][(ori+2)%3]];
    const prim=s[CORNER_FACELET[i][ori]];
    const j=CORNER_COLOR.findIndex(cc=>cc[0]===prim&&cc[1]===col1&&cc[2]===col2);
    cp[i]=j; co[i]=ori;
  }
  for(let i=0;i<12;i++){
    const a=s[EDGE_FACELET[i][0]], b=s[EDGE_FACELET[i][1]];
    let j=EDGE_COLOR.findIndex(ec=>ec[0]===a&&ec[1]===b), o=0;
    if(j<0){ j=EDGE_COLOR.findIndex(ec=>ec[0]===b&&ec[1]===a); o=1; }
    ep[i]=j; eo[i]=o;
  }
  return {cp,co,ep,eo};
}
function faceletsOf(cp,co,ep,eo){
  const out=new Array(54);
  for(let i=0;i<6;i++) out[9*i+4]=FACES[i];
  for(let i=0;i<8;i++) for(let n=0;n<3;n++) out[CORNER_FACELET[i][(n+co[i])%3]]=CORNER_COLOR[cp[i]][n];
  for(let i=0;i<12;i++) for(let n=0;n<2;n++) out[EDGE_FACELET[i][(n+eo[i])%2]]=EDGE_COLOR[ep[i]][n];
  return out.join('');
}
// --- factorial / combination helpers ---
const FACT=[1,1,2,6,24,120,720,5040,40320];
function permIndex(p){ // p: permutation of 0..n-1, n=p.length
  let idx=0; for(let i=0;i<p.length;i++){ let c=0; for(let j=i+1;j<p.length;j++) if(p[j]<p[i]) c++; idx+=c*FACT[p.length-1-i]; } return idx;
}
function unpermIndex(idx,n){ const p=[]; const avail=[...Array(n).keys()];
  for(let i=0;i<n;i++){ const f=FACT[n-1-i]; const k=(idx/f)|0; idx%=f; p.push(avail.splice(k,1)[0]); } return p; }
function C(n,k){ if(k<0||k>n) return 0; let r=1; for(let i=0;i<k;i++) r=r*(n-i)/(i+1); return r; }
function sliceIdxFromPositions(pos){ // solved positions [8,9,10,11] -> 0
  const r=[11-pos[3],11-pos[2],11-pos[1],11-pos[0]];
  return C(r[0],1)+C(r[1],2)+C(r[2],3)+C(r[3],4);
}
function sliceIndex(ep){ const pos=[]; for(let i=0;i<12;i++) if(ep[i]>=8) pos.push(i);
  return sliceIdxFromPositions(pos); }
function unSlice(idx){ // inverse of sliceIdxFromPositions: unrank from the largest term down
  const r=[0,0,0,0]; let rem=idx;
  for(let k=3;k>=0;k--){
    let p=k; // smallest possible
    const hi = k===3 ? 8+k : Math.min(8+k, r[k+1]-1);
    while(p+1<=hi && C(p+1,k+1)<=rem) p++;
    r[k]=p; rem-=C(p,k+1);
  }
  return [11-r[3],11-r[2],11-r[1],11-r[0]];
}
// --- per-move cubie deltas (from applying the facelet move to the solved cube) ---
const ID8=[0,1,2,3,4,5,6,7], ID12=[0,1,2,3,4,5,6,7,8,9,10,11], Z8=[0,0,0,0,0,0,0,0], Z12=[0,0,0,0,0,0,0,0,0,0,0,0];
const moveCp=[], moveCo=[], moveEp=[], moveEo=[];

for(let m=0;m<18;m++){
  const s=applyFacelets(SOLVED,[m]); const c=coordsOf(s);
  moveCp.push(c.cp); moveCo.push(c.co); moveEp.push(c.ep); moveEo.push(c.eo);
}
// --- coordinate move tables ---
function buildTwistMove(){
  const t=new Uint16Array(2187*18);
  const co=new Array(8);
  for(let idx=0; idx<2187; idx++){
    let v=idx, sum=0; for(let i=6;i>=0;i--){ co[i]=v%3; sum+=co[i]; v=(v/3)|0; } co[7]=(3-sum%3)%3;
    for(let m=0;m<18;m++){
      const nc=new Array(8);
      for(let i=0;i<8;i++) nc[i]=(co[moveCp[m][i]]+moveCo[m][i])%3;
      let ni=0; for(let i=0;i<7;i++) ni=ni*3+nc[i];
      t[idx*18+m]=ni;
    }
  }
  return t;
}
function buildFlipMove(){
  const t=new Uint16Array(2048*18);
  const eo=new Array(12);
  for(let idx=0; idx<2048; idx++){
    let v=idx, sum=0; for(let i=10;i>=0;i--){ eo[i]=v%2; sum+=eo[i]; v=(v/2)|0; } eo[11]=sum%2; // real cubes have even edge-flip parity
    // transitions from valid states stay valid; invalid states never reached from a real cube.
    for(let m=0;m<18;m++){
      const ne=new Array(12);
      for(let i=0;i<12;i++) ne[i]=(eo[moveEp[m][i]]+moveEo[m][i])%2;
      let ni=0; for(let i=0;i<11;i++) ni=ni*2+ne[i];
      t[idx*18+m]=ni;
    }
  }
  return t;
}
function buildSliceMove(){
  const t=new Uint16Array(495*18);
  for(let idx=0; idx<495; idx++){
    const pos=unSlice(idx); const set=new Set(pos);
    for(let m=0;m<18;m++){
      const npos=[]; for(let q=0;q<12;q++) if(set.has(moveEp[m][q])) npos.push(q);
      t[idx*18+m]=sliceIdxFromPositions(npos);
    }
  }
  return t;
}
const P2=[0,1,2,9,10,11,4,13,7,16]; // phase-2 moves: U*,D*,R2,L2,F2,B2
function buildCpMove(){
  const t=new Uint16Array(40320*10);
  for(let idx=0; idx<40320; idx++){
    const cp=unpermIndex(idx,8);
    for(let k=0;k<10;k++){
      const m=P2[k]; const nc=new Array(8);
      for(let i=0;i<8;i++) nc[i]=cp[moveCp[m][i]];
      t[idx*10+k]=permIndex(nc);
    }
  }
  return t;
}
function buildEpMove(){
  const t=new Uint16Array(40320*10);
  for(let idx=0; idx<40320; idx++){
    const ep=unpermIndex(idx,8);
    for(let k=0;k<10;k++){
      const m=P2[k]; const ne=new Array(8);
      for(let i=0;i<8;i++) ne[i]=ep[moveEp[m][i]];
      t[idx*10+k]=permIndex(ne);
    }
  }
  return t;
}
function buildSlicePermMove(){
  const t=new Uint8Array(24*10);
  for(let idx=0; idx<24; idx++){
    const sp=unpermIndex(idx,4); // E edges 0..3 at E positions 8..11
    for(let k=0;k<10;k++){
      const m=P2[k]; const nsp=new Array(4);
      for(let q=0;q<4;q++) nsp[q]=sp[moveEp[m][8+q]-8];
      t[idx*10+k]=permIndex(nsp);
    }
  }
  return t;
}
function bfsPrune(size, moveTable, nMoves, start=0){
  const d=new Int8Array(size).fill(-1); d[start]=0;
  const q=[start];
  for(let h=0;h<q.length;h++){ const s=q[h];
    for(let m=0;m<nMoves;m++){ const ns=moveTable[s*nMoves+m];
      if(d[ns]<0){ d[ns]=d[s]+1; q.push(ns); } } }
  return d;
}
function buildTables(){
  
  const twistMove=buildTwistMove(), flipMove=buildFlipMove(), sliceMove=buildSliceMove();
  const cpMove=buildCpMove(), epMove=buildEpMove(), spMove=buildSlicePermMove();
  const twistPrune=bfsPrune(2187,twistMove,18);
  const flipPrune=bfsPrune(2048,flipMove,18);
  const slicePrune=bfsPrune(495,sliceMove,18);
  const cpPrune=bfsPrune(40320,cpMove,10);
  const epPrune=bfsPrune(40320,epMove,10);
  const spPrune=bfsPrune(24,spMove,10);
  return {twistMove,flipMove,sliceMove,cpMove,epMove,spMove,twistPrune,flipPrune,slicePrune,cpPrune,epPrune,spPrune};
}
function coordsIndices(s){
  const c=coordsOf(s);
  let tw=0; for(let i=0;i<7;i++) tw=tw*3+c.co[i];
  let fl=0; for(let i=0;i<11;i++) fl=fl*2+c.eo[i];
  const sl=sliceIndex(c.ep);
  const cp=permIndex(c.cp);
  const ep=permIndex(c.ep.slice(0,8));
  const sp=permIndex(c.ep.slice(8).map(x=>x-8));
  return {tw,fl,sl,cp,ep,sp};
}
// --- combined pruning tables: exact distance in a pair of coordinates ---
function buildCombined(sizeA, sizeB, moveA, moveB, nMoves){
  const N=sizeA*sizeB;
  const d=new Int8Array(N).fill(-1); d[0]=0;
  const q=new Int32Array(N); let qh=0, qt=0; q[qt++]=0;
  while(qh<qt){
    const s=q[qh++]; const a=(s/sizeB)|0, b=s%sizeB; const ds=d[s]+1;
    for(let m=0;m<nMoves;m++){
      const ns=moveA[a*nMoves+m]*sizeB + moveB[b*nMoves+m];
      if(d[ns]<0){ d[ns]=ds; q[qt++]=ns; }
    }
  }
  return d;
}
function buildTables2(T){
  
  const ts=buildCombined(2187,495,T.twistMove,T.sliceMove,18);
  const fs=buildCombined(2048,495,T.flipMove,T.sliceMove,18);
  const cs=buildCombined(40320,24,T.cpMove,T.spMove,10);
  const es=buildCombined(40320,24,T.epMove,T.spMove,10);
  const mx=(a)=>{ let m=0; for(let i=0;i<a.length;i++) if(a[i]>m) m=a[i]; return m; };
  return {ts,fs,cs,es,
    tsMax:mx(ts), fsMax:mx(fs), csMax:mx(cs), esMax:mx(es)};
}


const FACE_OF=m=> (m/3)|0;
const OPP=[3,4,5,0,1,2]; // U<->D(3), R<->L(4), F<->B(5)
function simplify(moves){
  const out=[];
  for(const m of moves){
    const f=FACE_OF(m), p=m%3;
    if(out.length && FACE_OF(out[out.length-1])===f){
      const q=out[out.length-1]%3;
      const tq=(p===1?2:p===2?3:1)+(q===1?2:q===2?3:1);
      out.pop();
      const r=tq%4;
      if(r===1) out.push(f*3+0);
      else if(r===2) out.push(f*3+1);
      else if(r===3) out.push(f*3+2);
    } else out.push(m);
  }
  return out;
}

// --- v5: enumerate phase1 solutions, rank by phase2 heuristic, try best first ---
function solveCube5(T, T2, s, budget){
  const {tw,fl,sl}=coordsIndices(s);
  let nodes=0;
  const h1=(a,b,c)=>Math.max(T2.ts[a*495+c], T2.fs[b*495+c]);
  const h2=(a,b,c)=>Math.max(T2.cs[a*24+c], T2.es[b*24+c]);
  function phase2(cpC,epC,spC, maxLen, cap){
    if(maxLen<0) return null;
    const startNodes=nodes;
    for(let bound=h2(cpC,epC,spC); bound<=maxLen; bound++){
      const path=[]; let found=null;
      let c1=cpC, e1=epC, s1=spC;
      function dfs(depth, prevFace){
        if(nodes>=budget || nodes-startNodes>=cap) return false;
        nodes++;
        const h=h2(c1,e1,s1);
        if(depth+h>bound) return false;
        if(h===0){ found=path.slice(); return true; }
        const cands=[];
        for(let k=0;k<10;k++){
          const m=P2[k], f=FACE_OF(m);
          if(f===prevFace) continue;
          if(prevFace>=0 && f===OPP[prevFace] && f<prevFace) continue;
          const nc=T.cpMove[c1*10+k], ne=T.epMove[e1*10+k], ns=T.spMove[s1*10+k];
          cands.push([h2(nc,ne,ns),k,nc,ne,ns,m]);
        }
        cands.sort((a,b)=>a[0]-b[0]);
        for(const [,k,nc,ne,ns,m] of cands){
          const o=[c1,e1,s1]; c1=nc; e1=ne; s1=ns; path.push(m);
          if(dfs(depth+1,FACE_OF(m))) return true;
          path.pop(); c1=o[0]; e1=o[1]; s1=o[2];
          if(nodes>=budget || nodes-startNodes>=cap) return false;
        }
        return false;
      }
      if(dfs(0,-1)) return found;
      if(nodes>=budget || nodes-startNodes>=cap) return null;
    }
    return null;
  }
  function stateAfter(moves){
    let c=coordsOf(s);
    for(const m of moves){
      const nc=new Array(8), nco=new Array(8), ne=new Array(12), neo=new Array(12);
      for(let i=0;i<8;i++){ nc[i]=c.cp[moveCp[m][i]]; nco[i]=(c.co[moveCp[m][i]]+moveCo[m][i])%3; }
      for(let i=0;i<12;i++){ ne[i]=c.ep[moveEp[m][i]]; neo[i]=(c.eo[moveEp[m][i]]+moveEo[m][i])%2; }
      c={cp:nc,co:nco,ep:ne,eo:neo};
    }
    return c;
  }
  function enumCollect(bound, enumCap, keep){
    const list=[]; // {p1, h2v, cp, ep, sp}
    let twC=tw, flC=fl, slC=sl; const path=[];
    const startNodes=nodes;
    function dfs(depth, prevFace){
      if(nodes>=budget || nodes-startNodes>=enumCap) return;
      nodes++;
      const h=h1(twC,flC,slC);
      if(depth+h>bound) return;
      if(h===0){
        if(depth===bound){
          const p1=path.slice();
          const c2=stateAfter(p1);
          const cp2=permIndex(c2.cp), ep2=permIndex(c2.ep.slice(0,8)), sp2=permIndex(c2.ep.slice(8).map(x=>x-8));
          const h2v=h2(cp2,ep2,sp2);
          list.push({p1, h2v, cp:cp2, ep:ep2, sp:sp2, key:bound+h2v});
          list.sort((a,b)=>a.key-b.key || a.h2v-b.h2v);
          if(list.length>keep) list.length=keep;
        }
        return;
      }
      const cands=[];
      for(let m=0;m<18;m++){
        const f=FACE_OF(m);
        if(f===prevFace) continue;
        if(prevFace>=0 && f===OPP[prevFace] && f<prevFace) continue;
        const nt=T.twistMove[twC*18+m], nf=T.flipMove[flC*18+m], ns=T.sliceMove[slC*18+m];
        cands.push([h1(nt,nf,ns),m,nt,nf,ns]);
      }
      cands.sort((a,b)=>a[0]-b[0]);
      for(const [,m,nt,nf,ns] of cands){
        const o=[twC,flC,slC]; twC=nt; flC=nf; slC=ns; path.push(m);
        dfs(depth+1,FACE_OF(m)); path.pop();
        twC=o[0]; flC=o[1]; slC=o[2];
        if(nodes>=budget || nodes-startNodes>=enumCap) return;
      }
    }
    dfs(0,-1);
    return list;
  }
  const h0=h1(tw,fl,sl);
  let best=null, bestD1=0;
  for(let d1=h0; d1<=12 && nodes<budget; d1++){
    const enumCap = d1<=11 ? 3000000 : 2000000;
    const cands=enumCollect(d1, enumCap, 40);
    for(const cand of cands){
      if(nodes>=budget) break;
      if(best && best.length<=20) break;
      if(best && d1+cand.h2v>=best.length) continue; // cannot improve
      const maxLen= best ? best.length-1-d1 : 23-d1;
      const p2=phase2(cand.cp,cand.ep,cand.sp,maxLen, 300000);
      if(p2){
        const total=simplify([...cand.p1,...p2]);
        if(!best || total.length<best.length){ best=total; bestD1=d1; }
      }
    }
    if(best && best.length<=20) break;
  }
  return {moves:best, nodes, d1:bestD1};
}


// --- entry point ---
// One run over the whole set: read /input/<id>/cube.txt, write /output/<id>/solution.txt.
// All search budgets are node counts, never the clock, so two executions write the same bytes.
// If a cube is not solved within its node budget, write an empty (valid-format) solution
// for that cube rather than nothing, so the entry still answers every instance.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const NODE_BUDGET_PER_CUBE = 8000000;

const T = buildTables();
const T2 = buildTables2(T);
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const r = solveCube5(T, T2, facelets, NODE_BUDGET_PER_CUBE);
  const text = r.moves ? r.moves.map(moveName).join(' ') + '\n' : '\n';
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), text);
}
