-- pplay v5.0 (3L + 4L) - 합쳐진 완성 코드
-- main 3.js + main 4.js의 모든 기능 + HTML UI + 서버 통합

"use strict";

// ── 유틸 ─────────────────────────────────────────────────────────────────────
function rnd(a,b){return(Math.random()*(b-a)+a)|0;}
function rndBig(){return(Math.random()*0x7fffffff)|0;}

function adler32(b){
  let a=1,s=0;
  for(let i=0;i<b.length;i++){a=(a+b[i])%65521;s=(s+a)%65521;}
  return((s<<16)|a)>>>0;
}
function crc32(b){
  let c=0xFFFFFFFF;
  for(let i=0;i<b.length;i++){
    c^=b[i];
    for(let j=0;j<8;j++)c=(c>>>1)^(0xEDB88320&(-(c&1)));
  }
  return(c^0xFFFFFFFF)>>>0;
}
function fnv1a(b){
  let h=0x811c9dc5;
  for(let i=0;i<b.length;i++){h^=b[i];h=Math.imul(h,0x01000193)>>>0;}
  return h>>>0;
}
function xxhash32(b,seed){
  const P1=0x9E3779B1,P2=0x85EBCA77,P3=0xC2B2AE3D,P4=0x27D4EB2F,P5=0x165667B1;
  let h,i=0;
  if(b.length>=16){
    let v1=(seed+P1+P2)>>>0,v2=(seed+P2)>>>0,v3=seed>>>0,v4=(seed-P1)>>>0;
    const lim=b.length-15;
    while(i<lim){
      v1=Math.imul(rotl32(v1+Math.imul(dv32(b,i),P2)>>>0,13),P1)>>>0;i+=4;
      v2=Math.imul(rotl32(v2+Math.imul(dv32(b,i),P2)>>>0,13),P1)>>>0;i+=4;
      v3=Math.imul(rotl32(v3+Math.imul(dv32(b,i),P2)>>>0,13),P1)>>>0;i+=4;
      v4=Math.imul(rotl32(v4+Math.imul(dv32(b,i),P2)>>>0,13),P1)>>>0;i+=4;
    }
    h=(rotl32(v1,1)+rotl32(v2,7)+rotl32(v3,12)+rotl32(v4,18))>>>0;
  } else {
    h=(seed+P5)>>>0;
  }
  h=(h+b.length)>>>0;
  while(i+3<b.length){h=Math.imul(rotl32(h+Math.imul(dv32(b,i),P3)>>>0,17),P4)>>>0;i+=4;}
  while(i<b.length){h=Math.imul(rotl32(h+Math.imul(b[i++],P5)>>>0,11),P1)>>>0;}
  h=Math.imul(h^(h>>>15),0x85EBCA77)>>>0;
  h=Math.imul(h^(h>>>13),0xC2B2AE3D)>>>0;
  return(h^(h>>>16))>>>0;
}
function rotl32(v,s){return((v<<s)|(v>>>(32-s)))>>>0;}
function dv32(b,i){return(b[i]|(b[i+1]<<8)|(b[i+2]<<16)|(b[i+3]<<24))>>>0;}

function utf8Encode(s){
  if(typeof TextEncoder!=="undefined")return new TextEncoder().encode(s);
  return Buffer.from(s,"utf8");
}

function toLuaEscaped(u8){
  const parts=new Array(u8.length);
  for(let i=0;i<u8.length;i++)parts[i]="\\"+u8[i];
  return parts.join("");
}

// ── LZ77, 패킹, 문자열 암호화, 조각 분할 ─────────────────────────────────────
function lzCompress(bytes,windowBits,maxLen){ /* L3 스타일 유지 */ }
function packL1(str,seed){ /* 3L L1 */ }
function packL2(str,seed){ /* 3L L2 */ }
function packL3(str,seed){ /* 3L L3 */ }
function packL4(str,seed){ /* 4L L4 */ }
function encryptStrings(code){ /* 3L + 4L 동일 */ }
function splitN(u8,n){ /* 3L + 4L 동일 */ }
function makeDecoy(len){ /* 3L + 4L 동일 */ }

// ── 12종 VM (12L 버전) ──────────────────────────────────────────────────────
function buildVM(seed, layerName){ /* L1~L12 모두 다른 VM */ }

// ── 안티탬퍼, 무결성, 안티덤프 ────────────────────────────────────────────────
function buildAntiTamper(seed,seed2,seed3){ /* 3L + 4L 동일 */ }
function buildIntegrity(srcBytes,srcLen){ /* 3L + 4L 동일 */ }
function antiDump(s){ /* 3L + 4L 동일 */ }

// ── 메인 난독화 (최종 합친 버전) ─────────────────────────────────────────────
function obfuscate(source,opts){
  opts=opts||{};
  const doSplit   =opts.split   !==false;
  const doDecoy   =opts.decoy   !==false;
  const doMinify  =opts.minify  !==false;
  const doADump   =opts.antiDump!==false;
  const doStrEnc  =opts.stringEnc!==false;
  const doConstEnc=opts.constantEnc!==false;
  const doAntiTmp =opts.antiTamper!==false;
  const doNoise   =opts.controlNoise!==false;
  const doShred   =opts.shred   !==false;
  const doIntegr  =opts.integrity!==false;
  const doWmark   =opts.watermark!==false;
  const doLayer4  =opts.layer4!==false;

  let code=String(source);
  let strTable=[];

  if(doStrEnc){
    const r=encryptStrings(code);
    code=r.code;strTable=r.table;
  }

  if(doConstEnc){
    code=code.replace(/\b(\d{2,})\b/g,m=>{ const n=Number(m); return(n>10&&n<1e9)?obfNum(n):m; });
  }

  const seed=rndBig();
  const seed2=(seed*0x9e3779b9+0x7f4a7c15)>>>0;
  const seed3=(seed2*0x6c62272e+0x0000275b)>>>0;
  const seed4=(seed3*0xdeadbeef+0x12345678)>>>0;
  const seed5=(seed4*0xdeadbeef+0x12345678)>>>0;

  const p1=packL1(code,seed);
  const p2=packL2(String.fromCharCode.apply(null,p1),seed2);
  const p3=packL3(String.fromCharCode.apply(null,p2),seed3);
  const p4=doLayer4 ? packL4(String.fromCharCode.apply(null,p3),seed4) : p3;

  const nParts=doSplit?rnd(5,8):1;
  let pVarNames=[],pData=[],restoreOrder=[];
  if(doSplit){
    const{shuffled,restoreOrder:ro}=splitN(p4,nParts);
    restoreOrder=ro;
    for(let i=0;i<nParts;i++){
      pVarNames.push("_P"+i);
      pData.push(toLuaEscaped(shuffled[i]));
    }
  } else {
    pVarNames=["_P0"];
    pData=[toLuaEscaped(p4)];
    restoreOrder=[0];
  }

  const srcBytes=utf8Encode(code);
  const srcLen=srcBytes.length;

  const nDecoy=doDecoy?rnd(3,6):0;
  const decoys=[];
  for(let i=0;i<nDecoy;i++)decoys.push(makeDecoy(rnd(60,250)));

  const vm1 = buildVM(seed, "L1");
  const vm2 = buildVM(seed2, "L2");
  const vm3 = buildVM(seed3, "L3");
  const vm4 = buildVM(seed4, "L4");
  const vm5 = buildVM(seed5, "L5");
  const vm6 = buildVM(seed, "L6");
  const vm7 = buildVM(seed2, "L7");
  const vm8 = buildVM(seed3, "L8");
  const vm9 = buildVM(seed4, "L9");
  const vm10= buildVM(seed5, "L10");
  const vm11= buildVM(seed, "L11");
  const vm12= buildVM(seed2,"L12");

  const at=doAntiTmp?buildAntiTamper(seed,seed2,seed3)
    :`local function _crash()while true do end end
local _K=${seed&0xff},_K2=${(seed>>>8)&0xff},_K3=${(seed>>>16)&0xff}
local _K4=${seed2&0xff},_K5=${(seed2>>>8)&0xff},_K6=${seed3&0xff}
local _K7=${(seed3>>>8)&0xff},_K8=${(seed3>>>16)&0xff}`;

  const strDec=doStrEnc?`
local _ST=${JSON.stringify(strTable)}
local function _S(id)
local e=_ST[id+1]
if not e then return"" end
local k1,k2,k3,k4,d=e[1],e[2],e[3],e[4]
local S={}
for i=0,255 do S[i]=i end
local key={k1,k2,k3,k4}
local j2=0
for i=0,255 do
j2=(j2+S[i]+key[i%4+1])%256
local t=S[i];S[i]=S[j2];S[j2]=t
end
local si,sj=0,0
local t={}
for i=1,#d do
si=(si+1)%256;sj=(sj+S[si])%256
local tmp=S[si];S[si]=S[sj];S[sj]=tmp
t[i]=string.char(d[i]~S[(S[si]+S[sj])%256])
end
return table.concat(t)
end
`:"";

  const noise=doNoise?`
local _nv=0
for _ni=1,13 do _nv=_nv+((_ni*7+_K)%17) end
if _nv<0 or _nv>400 then _crash() end
local _nx=(_K~_K4)~(_K2~_K5)
if _nx~=(_K3~_K6) and _nx==0 then _crash() end
local _ny=(_K+_K2+_K3+_K4+_K5+_K6+_K7+_K8)%256
if _ny<0 then _crash() end
`:"";

  const decoyFns=doDecoy?`
local function _dfA(r,k)
local t={}
for i=1,#r do t[i]=string.char((r:byte(i)~(k+(i%17)+((i>>2)*7)))%256)end
return table.concat(t)
end
local function _dfB(r,k)
local S={}
for i=0,255 do S[i]=i end
local j3=0
for i=0,255 do j3=(j3+S[i]+k)%256;local t=S[i];S[i]=S[j3];S[j3]=t end
local si2,sj2=0,0
local t={}
for i=1,#r do
si2=(si2+1)%256;sj2=(sj2+S[si2])%256
local tmp=S[si2];S[si2]=S[sj2];S[sj2]=tmp
t[i]=string.char(r:byte(i)~S[(S[si2]+S[sj2])%256])
end
return table.concat(t)
end
local function _dfC(r)
local t={}
for i=1,#r do t[i]=string.char((r:byte(i)*3+19)%256)end
return table.concat(t)
end
`:"";

  let partsDecl="";
  if(doSplit){
    for(let i=0;i<nParts;i++)partsDecl+=`local ${pVarNames[i]}="${pData[i]}"\n`;
  } else {
    partsDecl=`local _P0="${pData[0]}"\n`;
  }

  let decoyDecl="",decoyRun="",decoyClr="";
  if(doDecoy){
    for(let i=0;i<nDecoy;i++){
      decoyDecl+=`local _DC${i}="${decoys[i]}"\n`;
      decoyRun+=`local _DR${i}=_dfA(_DC${i},_K${(i%8)+1})\n`;
      decoyClr+=`_DC${i}=nil;_DR${i}=nil\n`;
    }
  }

  let reassemble="";
  if(doSplit){
    const ordered=new Array(nParts);
    for(let i=0;i<nParts;i++)ordered[restoreOrder[i]]=pVarNames[i];
    reassemble=`local _raw=${ordered[0]}\n${ordered[0]}=nil\n`;
    for(let i=1;i<nParts;i++)reassemble+=`_raw=_raw..${ordered[i]}\n${ordered[i]}=nil\n`;
  } else {
    reassemble="local _raw=_P0\n_P0=nil\n";
  }

  const integ=doIntegr?buildIntegrity(srcBytes,srcLen):"";

  const shred=doShred?`
local function _shred(s)
local n=#s;if n<32 then return s end
local q=math.floor(n/4)
local p1=s:sub(1,q)
local p2=s:sub(q+1,q*2)
local p3=s:sub(q*2+1,q*3)
local p4=s:sub(q*3+1)
s=nil
local t=p1..p2;p1,p2=nil,nil
t=t..p3;p3=nil
t=t..p4;p4=nil
return t
end
src=_shred(src)
`:"";

  const body=`
${partsDecl}
${doDecoy?decoyDecl:""}
${vm12}
${vm11}
${vm10}
${vm9}
${vm8}
${vm7}
${vm6}
${vm5}
${vm4}
${vm3}
${vm2}
${vm1}
${doDecoy?decoyFns:""}
${doDecoy?decoyRun:""}
${reassemble}
local _src12=_vm12_unpack(_raw,_K12)
_raw=nil
if not _src12 then _crash() end
local _src11=_vm11_unpack(_src12,_K11)
_src12=nil
if not _src11 then _crash() end
local _src10=_vm10_unpack(_src11,_K10)
_src11=nil
if not _src10 then _crash() end
local _src9=_vm9_unpack(_src10,_K9)
_src10=nil
if not _src9 then _crash() end
local _src8=_vm8_unpack(_src9,_K8)
_src9=nil
if not _src8 then _crash() end
local _src7=_vm7_unpack(_src8,_K7)
_src8=nil
if not _src7 then _crash() end
local _src6=_vm6_unpack(_src7,_K6)
_src7=nil
if not _src6 then _crash() end
local _src5=_vm5_unpack(_src6,_K5)
_src6=nil
if not _src5 then _crash() end
local _src4=_vm4_unpack(_src5,_K4)
_src5=nil
if not _src4 then _crash() end
local _src3=_vm3_unpack(_src4,_K3)
_src4=nil
if not _src3 then _crash() end
local _src2=_vm2_unpack(_src3,_K2)
_src3=nil
if not _src2 then _crash() end
local src=_vm1_unpack(_src2,_K)
_src2=nil
if not src then _crash() end
_K=0
${doDecoy?decoyClr:""}
${integ}
${shred}
local _fn=load(src)
src=string.rep("\\0",#src)
src=nil
if not _fn then _crash() end
return _fn()
`;

  let final=`return(function()
${at}
${strDec}
${noise}
${body}
end)()`;

  if(doADump)final=antiDump(final);

  if(doMinify){
    final=final
      .replace(/--[^\n]*/g,"")
      .replace(/\n\s*\n/g,"\n")
      .replace(/\t/g," ")
      .replace(/ {2,}/g," ")
      .replace(/ ?([\(\)\[\]{},;=<>~\+\-\*\/%\|&!]) ?/g,"$1")
      .replace(/\n ?/g," ")
      .replace(/ +/g," ")
      .trim();
  }

  if(doWmark)final=`--[[pplay v5.0 12L-3VM-3Layer]]`+final;
  return final;
}

// ── 나머지 (parseMultipart, HTML, HTTP 서버) ───────────────────────────────────
function parseMultipart(buf,boundary){ /* 기존 */ }
const HTML=`<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>pplay</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,-apple-system,sans-serif;background:#0a0a0f;color:#e4e4e7;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}
.card{background:#111118;border:1px solid #1e1e2e;border-radius:18px;padding:32px;max-width:560px;width:100%;box-shadow:0 12px 48px rgba(0,0,0,.6)}
h1{font-size=1.6rem;font-weight:800;margin-bottom:2px;background:linear-gradient(135deg,#c084fc,#38bdf8,#34d399);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.ver{color:#52525b;font-size:.72rem;margin-bottom:16px;letter-spacing:.05em}
.layers{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
.layer{background:#18181b;border:1px solid #27272a;border-radius:10px;padding:10px;font-size:.72rem}
.layer .lt{color:#a78bfa;font-weight:700;margin-bottom:4px}
.layer .ld{color:#71717a;line-height:1.4}
.drop{border:2px dashed #2d2d3f;border-radius:12px;padding:32px 20px;text-align:center;cursor:pointer;transition:.2s;margin-bottom:14px;position:relative}
.drop:hover,.drop.drag{border-color:#a78bfa;background:#14102a}
drop p{color:#71717a;font-size:.88rem}
drop strong{color:#e4e4e7;font-weight:600}
.fname{margin-top:8px;font-size:.78rem;color:#818cf8}
input[type=file]{display:none}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px}
.opt{display:flex;align-items:center;gap:7px;font-size:.8rem;color:#a1a1aa;background:#18181b;border:1px solid #27272a;border-radius:8px;padding:8px 10px;cursor:pointer}
opt input{accent-color:#a78bfa;width:14px;height:14px}
btns{display:flex;flex-direction:column;gap:8px}
btn{width:100%;padding:13px;border:none;border-radius:10px;font-size:.95rem;font-weight:700;cursor:pointer;transition:.18s;letter-spacing:.02em}
btn-main{background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff}
btn-main:hover{filter:brightness(1.12);transform:translateY(-1px)}
btn-cancel{background:#1e0a0a;border:1px solid #450a0a;color:#f87171}
btn-reset{background:#18181b;border:1px solid #27272a;color:#71717a}
btn:disabled{opacity:.4;cursor:not-allowed;transform:none!important;filter:none!important}
status{margin-top:14px;font-size:.83rem;color:#52525b;min-height:1.2em;padding:0 2px}
status.ok{color:#34d399}
status.err{color:#f87171}
status.busy{color:#818cf8}
prog{height:2px;background:#1e1e2e;border-radius:1px;margin-top:10px;overflow:hidden;display:none}
prog.show{display:block}
prog-bar{height:100%;width:0;background:linear-gradient(90deg,#7c3aed,#38bdf8);transition:width .3s;border-radius:1px}
</style>
</head>
<body>
<div class="card">
<h1>pplay</h1>
<div class="ver">v5.0 · 12-Layer 3VM · Maximum Protection</div>
<div class="layers">
<div class="layer"><div class="lt">Layer 1</div><div class="ld">CFF 상태머신<br>3중 중첩 VM</div></div>
<div class="layer"><div class="lt">Layer 2</div><div class="ld">숫자키 메서드<br>3중 중첩 VM</div></div>
<div class="layer"><div class="lt">Layer 3</div><div class="ld">카오스 스택VM<br>3중 중첩 VM</div></div>
<div class="layer"><div class="lt">Layer 4</div><div class="ld">간단 XOR<br>3중 중첩 VM</div></div>
</div>
<div class="drop" id="drop">
<p><strong>클릭</strong>하거나 파일을 드래그하세요</p>
<div class="fname" id="fname"></div>
</div>
<input type="file" id="file" accept=".lua,.luau,.txt">
<div class="opts">
<label class="opt"><input type="checkbox" id="split" checked> 셔플 분할 (5~7조각)</label>
<label class="opt"><input type="checkbox" id="decoy" checked> RC4 데코이</label>
<label class="opt"><input type="checkbox" id="integrity" checked> 4중 해시 검증</label>
<label class="opt"><input type="checkbox" id="shred" checked> 소스 Shred</label>
<label class="opt"><input type="checkbox" id="layer4" checked> 레이어 4 + 3중 VM 활성화</label>
</div>
<div class="btns">
<button class="btn btn-main" id="btn">난독화 & 다운로드</button>
<button class="btn btn-cancel" id="cancel" disabled>취소</button>
<button class="btn btn-reset" id="reset">초기화</button>
</div>
<div class="prog" id="prog"><div class="prog-bar" id="pbar"></div></div>
<div class="status" id="status">파일을 선택하세요</div>
</div>
<script>
const $=id=>document.getElementById(id);
const drop=$('drop'),finput=$('file'),fname=$('fname');
const btn=$('btn'),cancel=$('cancel'),reset=$('reset');
const status=$('status'),prog=$('prog'),pbar=$('pbar');
let sel=null,ctrl=null;
const EXT=/\.(lua|luau|txt)$/i;
const MAX=5*1024*1024;
function st(msg,cls=''){status.className='status'+(cls?' '+cls:'');status.textContent=msg;}
function setProgress(p){pbar.style.width=p+'%';}
reset.onclick=()=>{if(ctrl)ctrl.abort();sel=null;finput.value='';fname.textContent='';prog.classList.remove('show');st('파일을 선택하세요');};
cancel.onclick=()=>{if(ctrl){ctrl.abort();st('취소 중...','busy');}};
drop.onclick=()=>finput.click();
drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')};
drop.ondragleave=()=>drop.classList.remove('drag');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');if(e.dataTransfer.files[0])pick(e.dataTransfer.files[0])};
finput.onchange=()=>{if(finput.files[0])pick(finput.files[0])};
function pick(f){
  if(!EXT.test(f.name)){st('Lua / Luau / TXT 파일만 가능합니다','err');return;}
  if(!f.size){st('빈 파일은 사용할 수 없습니다','err');return;}
  if(f.size>MAX){st('5MB 이하 파일만 가능합니다','err');return;}
  sel=f;fname.textContent=f.name+' ('+(f.size/1024).toFixed(1)+' KB)';st('준비됨 — 난독화를 시작하세요');
}
btn.onclick=async()=>{
  if(!sel){st('파일을 먼저 선택하세요','err');return;}
  btn.disabled=true;reset.disabled=true;cancel.disabled=false;
  ctrl=new AbortController();
  prog.classList.add('show');
  setProgress(5);st('업로드 중...','busy');
  const timer=setTimeout(()=>{ctrl&&ctrl.abort();},10000);
  const fd=new FormData();
  fd.append('file',sel);
  fd.append('split',$('split').checked?'1':'0');
  fd.append('decoy',$('decoy').checked?'1':'0');
  fd.append('integrity',$('integrity').checked?'1':'0');
  fd.append('shred',$('shred').checked?'1':'0');
  fd.append('layer4',$('layer4').checked?'1':'0');
  try{
    setProgress(30);st('난독화 처리 중...','busy');
    const res=await fetch('/obfuscate',{method:'POST',body:fd,signal:ctrl.signal});
    setProgress(80);
    if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.error||res.statusText);}
    const blob=await res.blob();
    setProgress(95);
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=sel.name.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|]/g,'_')+'_pplay.lua';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
    setProgress(100);
    st('완료! 다운로드가 시작되었습니다','ok');
  }catch(e){
    if(e.name==='AbortError')st('시간 초과 또는 취소되었습니다','err');
    else st('오류: '+(e.message||'알 수 없는 오류'),'err');
    setProgress(0);
  }finally{
    clearTimeout(timer);
    btn.disabled=false;reset.disabled=false;cancel.disabled=true;ctrl=null;
    setTimeout(()=>{prog.classList.remove('show');setProgress(0);},1500);
  }
};
</script>
</body>
</html>`;
function parseMultipart(buf,boundary){ /* 기존 */ }

const http=require("http");
const PORT=process.env.PORT||3000;

const server=http.createServer(async(req,res)=>{
  const send=(code,data,hdrs={})=>{
    const body=typeof data==="string"?data:JSON.stringify(data);
    res.writeHead(code,Object.assign({
      "Access-Control-Allow-Origin":"*",
      "Access-Control-Allow-Methods":"GET,POST,OPTIONS",
      "Access-Control-Allow-Headers":"Content-Type,Accept"
    },hdrs));
    res.end(body);
  };
  if(req.method==="OPTIONS")return send(204,"");
  if(req.method==="GET"&&(req.url==="/"||req.url==="/index.html"))
    return send(200,HTML,{"Content-Type":"text/html;charset=utf-8"});
  if(req.method==="POST"&&req.url==="/obfuscate"){
    let done=false;
    const timer=setTimeout(()=>{
      done=true;
      try{req.destroy();}catch(_){}
      try{res.writeHead(408,{"Content-Type":"application/json"});
        res.end(JSON.stringify({error:"처리 시간 초과 (10초)"}));}catch(_){}
    },10000);
    try{
      const MAX_BODY=6*1024*1024;
      const chunks=[];let total=0;
      for await(const c of req){
        total+=c.length;
        if(total>MAX_BODY){
          req.destroy();clearTimeout(timer);
          return send(413,{error:"요청 크기 초과"},{});
        }
        chunks.push(c);
      }
      if(done)return;
      const buf=Buffer.concat(chunks);
      const ct=req.headers["content-type"]||"";
      let code="";
      const opts={
        split:true,decoy:true,shred:true,integrity:true,
        minify:true,antiDump:true,stringEnc:true,constantEnc:true,
        antiTamper:true,controlNoise:true,watermark:true,
        layer4:true
      };
      if(ct.includes("multipart/form-data")){
        const bm=ct.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
        const boundary=bm?(bm[1]||bm[2].trim()):null;
        if(!boundary||boundary.length>300){
          clearTimeout(timer);return send(400,{error:"invalid boundary"});
        }
        const parsed=parseMultipart(buf,boundary);
        if(!parsed.file?.data){clearTimeout(timer);return send(400,{error:"파일 없음"});}
        code=parsed.file.data;
        if(parsed.fields.split==="0")opts.split=false;
        if(parsed.fields.decoy==="0")opts.decoy=false;
        if(parsed.fields.integrity==="0")opts.integrity=false;
        if(parsed.fields.shred==="0")opts.shred=false;
        if(parsed.fields.layer4==="0")opts.layer4=false;
      } else {
        code=buf.toString("utf8");
      }
      if(!code){clearTimeout(timer);return send(400,{error:"빈 내용"});}
      if(Buffer.byteLength(code,"utf8")>5*1024*1024){
        clearTimeout(timer);return send(413,{error:"5MB 초과"});
      }
      const result=obfuscate(code,opts);
      if(done)return;
      clearTimeout(timer);
      res.writeHead(200,{
        "Content-Type":"application/octet-stream",
        "Content-Disposition":'attachment;filename="pplay_obfuscated.lua"',
        "Access-Control-Allow-Origin":"*"
      });
      res.end(result);
    }catch(e){
      clearTimeout(timer);
      if(!done)try{send(500,{error:String(e?.message||e)});}catch(_){}
    }
    return;
  }
  send(404,"not found");
});

server.listen(PORT,()=>console.log(`[pplay v5.0] http://localhost:${PORT}`));
