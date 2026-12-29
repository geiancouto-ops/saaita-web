/* SAAITA OMR — motor local, piloto. Nenhuma leitura é aprovada automaticamente. */
(function(root){'use strict';
function len(im){if(!im||!Number.isInteger(im.width)||!Number.isInteger(im.height)||im.width<500||im.height<500||im.width*im.height>12000000)throw Error('Imagem insuficiente ou muito grande.');return im.width*im.height;}
function gray(im){const n=len(im);if(im.data.length===n)return im.data;if(im.data.length!==4*n)throw Error('Imagem incompatível.');const out=new Uint8Array(n);for(let i=0,k=0;i<n;i++,k+=4){const a=im.data[k+3]/255;out[i]=Math.round((.299*im.data[k]+.587*im.data[k+1]+.114*im.data[k+2])*a+255*(1-a));}return out;}
function median(a){return a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];}
function sample(g,w,h,x,y){if(x<0||y<0||x>=w-1||y>=h-1)return NaN;const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,i=Y*w+X;return g[i]*(1-u)*(1-v)+g[i+1]*u*(1-v)+g[i+w]*(1-u)*v+g[i+w+1]*u*v;}
function findFiducials(g,w,h){const min=Math.min(w,h),sides=[[0,0],[1,0],[0,1],[1,1]],out=[];for(const [right,bottom] of sides){const rw=Math.floor(w*.24),rh=Math.floor(h*.22),x0=right?w-rw:0,y0=bottom?h-rh:0,n=rw*rh,seen=new Uint8Array(n),q=new Int32Array(n),cand=[];for(let j=0;j<n;j++){if(seen[j])continue;seen[j]=1;const yy=Math.floor(j/rw),xx=j-yy*rw;if(g[(y0+yy)*w+x0+xx]>110)continue;let head=0,tail=1,sumX=0,sumY=0,loX=xx,hiX=xx,loY=yy,hiY=yy;q[0]=j;while(head<tail){const k=q[head++],y=Math.floor(k/rw),x=k-y*rw;sumX+=x;sumY+=y;loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);for(const z of [x>0?k-1:-1,x<rw-1?k+1:-1,y>0?k-rw:-1,y<rh-1?k+rw:-1]){if(z<0||seen[z])continue;seen[z]=1;const zy=Math.floor(z/rw),zx=z-zy*rw;if(g[(y0+zy)*w+x0+zx]<=110)q[tail++]=z;}}const bw=hiX-loX+1,bh=hiY-loY+1,a=tail/(bw*bh),cx=x0+sumX/tail,cy=y0+sumY/tail;if(bw<min*.007||bh<min*.007||bw>min*.065||bh>min*.065||bw/bh<.58||bw/bh>1.72||a<.65)continue;const dx=(right?w-cx:cx)/w,dy=(bottom?h-cy:cy)/h;if(dx<.006||dy<.006||dx>.23||dy>.21)continue;const score=(dx+dy)+.1*Math.abs(Math.log(Math.sqrt(bw*bh)/(min*.02)))+.08*(1-a);cand.push({x:cx,y:cy,score,bw,bh});}cand.sort((a,b)=>a.score-b.score);if(!cand.length)throw Error('Marcador de alinhamento não localizado. Refaça o enquadramento.');if(cand.length>1&&cand[1].score-cand[0].score<.010)throw Error('Marcadores ambíguos. Revisão necessária.');out.push(cand[0]);}return out;}
function solve(A,b){const m=A.map((r,i)=>r.concat(b[i]));for(let k=0;k<m.length;k++){let pivot=k;for(let j=k+1;j<m.length;j++)if(Math.abs(m[j][k])>Math.abs(m[pivot][k]))pivot=j;if(Math.abs(m[pivot][k])<1e-10)throw Error('Alinhamento degenerado.');[m[pivot],m[k]]=[m[k],m[pivot]];const d=m[k][k];for(let j=k;j<=m.length;j++)m[k][j]/=d;for(let i=0;i<m.length;i++)if(i!==k){const c=m[i][k];for(let j=k;j<=m.length;j++)m[i][j]-=c*m[k][j];}}return m.map(r=>r[m.length]);}
const FIDS=[[846.665,846.665],[20153.335,846.665],[846.665,28853.335],[20153.335,28853.335]];
function homography(points){const A=[],b=[];FIDS.forEach(([x,y],i)=>{const X=x/21000,Y=y/29700,p=points[i];A.push([X,Y,1,0,0,0,-p.x*X,-p.x*Y]);b.push(p.x);A.push([0,0,0,X,Y,1,-p.y*X,-p.y*Y]);b.push(p.y);});const h=solve(A,b);return (x,y)=>{let X=x/21000,Y=y/29700,d=h[6]*X+h[7]*Y+1;return [(h[0]*X+h[1]*Y+h[2])/d,(h[3]*X+h[4]*Y+h[5])/d];};}
function reservedGrid(){const n=25,r=Array.from({length:n},()=>Array(n).fill(false)),set=(x,y)=>{if(x>=0&&y>=0&&x<n&&y<n)r[y][x]=true;};for(const [cx,cy] of [[3,3],[21,3],[3,21]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)set(cx+dx,cy+dy);for(let i=8;i<n-8;i++){set(i,6);set(6,i);}for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)set(18+x,18+y);for(let i=0;i<=5;i++)set(8,i);set(8,7);set(8,8);set(7,8);for(let i=9;i<15;i++)set(14-i,8);for(let i=0;i<8;i++)set(n-1-i,8);for(let i=8;i<15;i++)set(8,n-15+i);set(8,n-8);return r;}
const QR_RESERVED=reservedGrid();
function decodeMatrix(m,qrMatrix){const n=25,stream=[];let up=true;for(let right=n-1;right>=1;right-=2){if(right===6)right--;for(let vert=0;vert<n;vert++){const y=up?n-1-vert:vert;for(let j=0;j<2;j++){const x=right-j;if(!QR_RESERVED[y][x])stream.push(Number(m[y][x])^((x+y)%2===0?1:0));}}up=!up;}let idx=0;const read=n=>{let v=0;while(n--)v=(v<<1)|stream[idx++];return v;};if(read(4)!==4||read(8)!==32)return null;let token='';for(let i=0;i<32;i++)token+=String.fromCharCode(read(8));if(!/^[a-f0-9]{32}$/.test(token))return null;const expected=qrMatrix(token);let errors=0;for(let y=0;y<25;y++)for(let x=0;x<25;x++)if(m[y][x]!==expected[y][x])errors++;return errors<=3?{token,errors}:null;}

function scanQR(g,w,h,H,qrMatrix){const pitch=92,x=16540,y=5570,m=[];for(let r=0;r<25;r++){const row=[];for(let c=0;c<25;c++){let values=[];for(const dy of [-.19,0,.19])for(const dx of [-.19,0,.19]){const p=H(x+(c+.5+dx)*pitch,y+(r+.5+dy)*pitch);values.push(sample(g,w,h,p[0],p[1]));}if(values.some(v=>!Number.isFinite(v)))return null;row.push(median(values)<145);}m.push(row);}return decodeMatrix(m,qrMatrix);}
// Search only the known QR region. Use locator squares to rank corrections of the local mapping;
// never accept a token unless the full regenerated QR agrees (including ECC).
function scanQRAdaptive(g,w,h,H,qrMatrix){
 const loc=[];for(const [cx,cy] of [[3,3],[21,3],[3,21]])for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++){const d=Math.max(Math.abs(x),Math.abs(y));loc.push([cx+x,cy+y,d!==2]);}
 const candidates=[];
 const axes=[0,-.25,.25,-.5,.5,-.75,.75,-1,1,-1.25,1.25,-1.5,1.5,-2,2];
 for(const sx of [1,.98,1.02,.96,1.04])for(const sy of [1,.98,1.02,.96,1.04])for(const dx of axes)for(const dy of axes){
   const read=(c,r)=>{const p=H(16540+(12.5+(c-12)*sx+dx)*92,5570+(12.5+(r-12)*sy+dy)*92);return sample(g,w,h,p[0],p[1]);};
   let dark=0,light=0,nd=0,nl=0;const vals=[];for(const [c,r,black] of loc){const v=read(c,r);if(!Number.isFinite(v))break;vals.push(v);if(black){dark+=v;nd++;}else{light+=v;nl++;}}
   if(vals.length!==loc.length)continue;const contrast=light/nl-dark/nd;if(contrast<30)continue;const threshold=(light/nl+dark/nd)/2;let mismatch=0;for(let i=0;i<loc.length;i++)if((vals[i]<threshold)!==loc[i][2])mismatch++;
   if(mismatch<=9)candidates.push({sx,sy,dx,dy,threshold,rank:mismatch-contrast/100});
 }
 candidates.sort((a,b)=>a.rank-b.rank);let found=null;
 for(const z of candidates.slice(0,36)){let m=[];for(let r=0;r<25;r++){let row=[];for(let c=0;c<25;c++){const p=H(16540+(12.5+(c-12)*z.sx+z.dx)*92,5570+(12.5+(r-12)*z.sy+z.dy)*92);row.push(sample(g,w,h,p[0],p[1]));}m.push(row);}
   for(const t of [z.threshold,z.threshold-10,z.threshold+10,z.threshold-20,z.threshold+20]){const q=decodeMatrix(m.map(row=>row.map(v=>v<t)),qrMatrix);if(q){if(found&&found.token!==q.token)return null;found=q;}}
   if(found)break;
 }return found;
}
function normalizedGray(g){const hist=new Uint32Array(256);let n=0;for(let i=0;i<g.length;i+=8){hist[g[i]]++;n++;}const percentile=p=>{let sum=0;for(let i=0;i<256;i++){sum+=hist[i];if(sum>=n*p)return i;}return 255;};const lo=percentile(.025),hi=percentile(.88);if(hi-lo<45)return null;const out=new Uint8Array(g.length);for(let i=0;i<g.length;i++)out[i]=Math.max(0,Math.min(255,Math.round(20+(g[i]-lo)*215/(hi-lo))));return out;}
function identify(im,qrMatrix){const w=im.width,h=im.height,g=gray(im),arrangements=[[0,1,2,3],[1,3,0,2],[3,2,1,0],[2,0,3,1]];
 function attempt(g,normalized){let fid;try{fid=findFiducials(g,w,h);}catch(e){return [];}const found=[];for(const a of arrangements){try{const H=homography(a.map(i=>fid[i])),q=scanQR(g,w,h,H,qrMatrix);if(q)found.push({...q,H,adaptive:normalized});}catch(e){}}if(!found.length){for(const a of arrangements){try{const H=homography(a.map(i=>fid[i])),q=scanQRAdaptive(g,w,h,H,qrMatrix);if(q)found.push({...q,H,adaptive:true});}catch(e){}}}return found.map(q=>({...q,g,w,h}));}
 let found=attempt(g,false);if(!found.length){const adjusted=normalizedGray(g);if(adjusted)found=attempt(adjusted,true);}
 if(found.length!==1)throw Error('QR não identificado com segurança. Mantenha as quatro marcas pretas e o QR visíveis, ou envie para conferência.');return found[0];}
function markScore(g,w,h,H,m){let ring=[],inner=[],background=[];for(let iy=-11;iy<=11;iy++)for(let ix=-11;ix<=11;ix++){const dx=ix/10,dy=iy/10,r=Math.hypot(dx,dy);if(r>1.1)continue;const p=H(m.x+dx*m.r,m.y+dy*m.r),v=sample(g,w,h,p[0],p[1]);if(!Number.isFinite(v))throw Error('Cartão cortado.');if(r>=.53&&r<=.82)ring.push(v);else if(r<=.50)inner.push(v);else if(r>.96&&r<=1.1)background.push(v);}if(!ring.length||!inner.length)throw Error('Região de marcação ausente.');const bright=background.slice().sort((a,b)=>a-b)[Math.floor(background.length*.9)]||245;const threshold=Math.max(95,Math.min(175,bright*.69));return {ring:ring.filter(v=>v<threshold).length/ring.length,inner:inner.filter(v=>v<threshold).length/inner.length};}
// Refine the printed circles together, not the student's ink. The common offset
// is bounded to less than half a bubble radius; it cannot jump to an adjacent option.
const ANGLES=Array.from({length:24},(_,i)=>[Math.cos(i*Math.PI/12),Math.sin(i*Math.PI/12)]);
function refineQuestion(g,w,h,H,marks){
 let best={score:-Infinity,dx:0,dy:0};for(const dx of [0,-.12,.12,-.24,.24,-.36,.36,-.48,.48])for(const dy of [0,-.12,.12,-.24,.24,-.36,.36,-.48,.48]){
 let sum=0,count=0;for(const m of marks)for(const [u,v] of ANGLES){
   let val=[];for(const rad of [.90,1.02,1.20]){const p=H(m.x+(dx+u*rad)*m.r,m.y+(dy+v*rad)*m.r);val.push(sample(g,w,h,p[0],p[1]));}
   if(val.some(x=>!Number.isFinite(x)))continue;
   sum+=val[2]-Math.min(val[0],val[1]);count++;
 }
 const score=count?sum/count-2*Math.hypot(dx,dy):-Infinity;
 if(score>best.score)best={score,dx,dy};
 }
 return marks.map(m=>({...m,x:m.x+best.dx*m.r,y:m.y+best.dy*m.r}));
}
function classify(scores){const strong=scores.filter(s=>s.ring>=.46),sus=scores.filter(s=>s.ring>=.14||s.inner>=.80);if(strong.length>1)return {status:'MULTIPLA',marked:strong.map(x=>x.a),confidence:.90};if(strong.length===1&&sus.every(s=>s.a===strong[0].a))return {status:'MARCA',marked:[strong[0].a],confidence:Math.min(.99,.60+strong[0].ring*.39)};if(!sus.length)return {status:'BRANCO',marked:[],confidence:.89};return {status:'INCERTA',marked:sus.map(s=>s.a),confidence:.40};}
function readMarks(identity,map){if(!map||!Array.isArray(map.marks)||map.marks.length!==map.questions*4)throw Error('Mapa inválido.');const grouped=new Map();for(const m of map.marks){if(!grouped.has(m.q))grouped.set(m.q,[]);grouped.get(m.q).push(m);}const result=[];for(const [question,marks] of [...grouped].sort((a,b)=>a[0]-b[0])){if(marks.length!==4||new Set(marks.map(x=>x.a)).size!==4)throw Error('Mapa de alternativas incompleto.');const measure=ms=>ms.map(m=>({...markScore(identity.g,identity.w,identity.h,identity.H,m),a:m.a}));let scores=measure(marks);let read=classify(scores);if(identity.adaptive){const refined=refineQuestion(identity.g,identity.w,identity.h,identity.H,marks);scores=measure(refined);read=classify(scores);}result.push({question,...read,scores});}return result;}
function readInterventions(identity,map){const groups=new Map();for(const m of map.intervention||[]){const k=m.id.split('-'),a=k.pop(),group=k.slice(1).join('-');const score=markScore(identity.g,identity.w,identity.h,identity.H,m);if(!groups.has(group))groups.set(group,[]);groups.get(group).push({...score,a});}return [...groups].map(([group,scores])=>({group,...classify(scores),scores}));}
const api={gray,findFiducials,homography,decodeMatrix,identify,readMarks,readInterventions,markScore,classify};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SaaOMR=api;
})(typeof self!=='undefined'?self:this);
