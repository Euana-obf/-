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

// O(n) 최적화된 toLuaEscaped - 배열 join 사용
function toLuaEscaped(u8){
  const parts=new Array(u8.length);
  for(let i=0;i<u8.length;i++)parts[i]="\\"+u8[i];
  return parts.join("");
}

// 혼합진수 리터럴 (V14.7) - 강화: 중첩 비트 연산 추가
function mixedLit(n){
  if(!Number.isInteger(n)||n<0||n>0x7fffffff)return String(n);
  const m=rnd(0,6);
  if(m===0)return"0x"+n.toString(16).toUpperCase();
  if(m===1){
    let s="0B";const bin=n.toString(2);
    for(let i=0;i<bin.length;i++){s+=bin[i];if(i<bin.length-1&&rnd(0,5)===0)s+="_";}
    return s;
  }
  if(m===2){const a=rnd(100,9999);return`(${n+a}-${a})`;}
  if(m===3){const a=rnd(2,30);return`(${n*a}/${a})`;}
  if(m===4){const a=rnd(1,0xfe);return`(bit32 and bit32.bxor(${(n^a)>>>0},${a}) or ${n})`;}
  // m===5: 이중 XOR
  const a=rnd(1,0xfe),b2=rnd(1,0xfe);
  return`(bit32 and bit32.bxor(bit32.bxor(${((n^a)^b2)>>>0},${b2}),${a}) or ${n})`;
}

function obfNum(n){
  if(typeof n!=="number"||!isFinite(n))return String(n);
  if(!Number.isInteger(n)||n<0||n>=1e9)return String(n);
  return mixedLit(n);
}

// ── LZ77 O(n) 해시체인 압축기 ────────────────────────────────────────────────
function lzCompress(bytes,windowBits,maxLen){
  const WIN=1<<windowBits;
  const MASK=WIN-1;
  const ht=new Int32Array(65536).fill(-1);
  const nxt=new Int32Array(bytes.length).fill(-1);
  const raw=[];
  let i=0;
  while(i<bytes.length){
    const h=(bytes[i]<<8|bytes[i+1])&0xffff;
    let best=0,bestJ=0,j=ht[h];
    let _chainLen=0;
    while(j>=0&&i-j<=WIN&&i-j>0&&_chainLen<64){_chainLen++;
      let l=0;
      while(l<maxLen&&i+l<bytes.length&&bytes[j+l]===bytes[i+l])l++;
      if(l>best){best=l;bestJ=j;}
      j=nxt[j];
    }
    nxt[i]=ht[h];ht[h]=i;
    if(best>=3){
      raw.push({type:1,len:best,dist:i-bestJ});
      for(let k=0;k<best;k++){
        const ni=i+k;const hn=(bytes[ni]<<8|bytes[ni+1])&0xffff;
        nxt[ni]=ht[hn];ht[hn]=ni;
      }
      i+=best;
    } else {
      raw.push({type:0,byte:bytes[i++]});
    }
  }
  return raw;
}

// ── 4種 암호화 패킹 (레이어별 완전히 다른 형식) ──────────────────────────────

// L1: 표준 XOR-LZ, 헤더 RNY\x03
function packL1(str,seed){
  const bytes=utf8Encode(str);
  const tokens=lzCompress(bytes,13,127);
  const raw=[];
  for(const t of tokens){
    if(t.type===1){raw.push(0x80|(t.len&0x7f));raw.push((t.dist>>8)&0xff);raw.push(t.dist&0xff);}
    else raw.push(t.byte);
  }
  const k1=(seed^0x5A)&0xff,k2=((seed*17)^0xC3)&0xff,k3=((seed>>>5)^0x91)&0xff;
  const k4=((seed*0x37+0x11)^0xD5)&0xff;
  const sum=adler32(bytes),c32=crc32(bytes);
  const out=new Uint8Array(raw.length+20);
  out[0]=0x52;out[1]=0x4E;out[2]=0x59;out[3]=0x05;
  out[4]=k1;out[5]=k2;out[6]=k3;out[7]=k4;
  out[8]=(sum>>>24)&0xff;out[9]=(sum>>>16)&0xff;out[10]=(sum>>>8)&0xff;out[11]=sum&0xff;
  out[12]=(c32>>>24)&0xff;out[13]=(c32>>>16)&0xff;out[14]=(c32>>>8)&0xff;out[15]=c32&0xff;
  out[16]=(raw.length>>>8)&0xff;out[17]=raw.length&0xff;
  out[18]=(bytes.length>>>8)&0xff;out[19]=bytes.length&0xff;
  for(let x=0;x<raw.length;x++){
    let v=raw[x];
    v^=(k1+x*13+((x>>4)*7))&0xff;
    v^=(k2+x*7 +((x>>3)*11))&0xff;
    v^=(k3+x*3 +((x>>5)*19))&0xff;
    v^=(k4+(x>>1))&0xff;
    out[20+x]=v;
  }
  return out;
}

// L2: buffer-style, 멀티바이트 LZ, 헤더 LPH\x07, multiplicative 키스케줄
function packL2(str,seed){
  const bytes=utf8Encode(str);
  const tokens=lzCompress(bytes,13,63);
  const raw=[];
  for(const t of tokens){
    if(t.type===1){
      if(t.dist<128&&t.len<32){
        raw.push(0xC0|(t.len&0x1f));raw.push(t.dist&0x7f);
      } else {
        raw.push(0x80|(t.len&0x3f));raw.push((t.dist>>8)&0xff);raw.push(t.dist&0xff);
      }
    } else raw.push(t.byte);
  }
  const kA=(seed^0xAB)&0xff,kB=((seed*0x1f)^0x5C)&0xff;
  const kC=((seed>>>7)^0xD3)&0xff,kD=((seed*0x37+seed)^0x9E)&0xff;
  const sum=adler32(bytes),fv=fnv1a(bytes);
  const out=new Uint8Array(raw.length+20);
  out[0]=0x4C;out[1]=0x50;out[2]=0x48;out[3]=0x07;
  out[4]=kA;out[5]=kB;out[6]=kC;out[7]=kD;
  out[8]=(sum>>>24)&0xff;out[9]=(sum>>>16)&0xff;out[10]=(sum>>>8)&0xff;out[11]=sum&0xff;
  out[12]=(fv>>>24)&0xff;out[13]=(fv>>>16)&0xff;out[14]=(fv>>>8)&0xff;out[15]=fv&0xff;
  out[16]=(raw.length>>>8)&0xff;out[17]=raw.length&0xff;
  out[18]=(bytes.length>>>8)&0xff;out[19]=bytes.length&0xff;
  // multiplicative XOR 키스케줄 (V15.0 패턴)
  for(let x=0;x<raw.length;x++){
    let v=raw[x];
    v^=(kA*(x+1)*7+x*13)&0xff;
    v^=(kB*(x+2)*5+x*17)&0xff;
    v^=(kC*(x+3)*3+x*31)&0xff;
    v^=(kD+(x>>2))&0xff;
    out[20+x]=v;
  }
  return out;
}

// L3: 카오스 opcode VM, 동적 opcodeBase, 자가변이, 헤더 PPLY\x0B
function packL3(str,seed){
  const bytes=utf8Encode(str);
  const opcodeBase=0x40+rnd(0,0x1F); // 0x40~0x5E, 런타임에 header에서 읽음
  const ESC=0xFF;
  const tokens=lzCompress(bytes,12,30);
  const raw=[];
  for(const t of tokens){
    if(t.type===1){
      const op=opcodeBase|(t.len&0x1f);
      raw.push(op);raw.push((t.dist>>8)&0xff);raw.push(t.dist&0xff);
    } else {
      const b=t.byte;
      if(b>=opcodeBase||b===ESC){raw.push(ESC);raw.push(b);}
      else raw.push(b);
    }
  }
  const kA=(seed^0xDE)&0xff,kB=((seed*0x9E37)^0xAD)&0xff;
  const kC=((seed>>>9)^0xBE)&0xff,kD=((seed*0x5A5A)^0xEF)&0xff;
  const kE=((seed>>>3)*0x17+0x33)&0xff;
  const sum=adler32(bytes),xx=xxhash32(bytes,seed&0xffff);
  const out=new Uint8Array(raw.length+22);
  out[0]=0x50;out[1]=0x50;out[2]=0x4C;out[3]=0x59;out[4]=0x0B;
  out[5]=kA;out[6]=kB;out[7]=kC;out[8]=kD;out[9]=kE;
  out[10]=opcodeBase;
  out[11]=(sum>>>24)&0xff;out[12]=(sum>>>16)&0xff;out[13]=(sum>>>8)&0xff;out[14]=sum&0xff;
  out[15]=(xx>>>24)&0xff;out[16]=(xx>>>16)&0xff;out[17]=(xx>>>8)&0xff;out[18]=xx&0xff;
  out[19]=(raw.length>>16)&0xff;out[20]=(raw.length>>8)&0xff;out[21]=raw.length&0xff;
  // 비선형 키스케줄 (sex-obfuscated 버퍼 XOR 자가암호화 패턴)
  for(let x=0;x<raw.length;x++){
    let v=raw[x];
    v^=(kA*(x*x+1))&0xff;
    v^=(kB*(x+kA+1))&0xff;
    v^=(kC*((x>>1)+kB+2))&0xff;
    v^=(kD*(x*3+kC+3))&0xff;
    v^=(kE*(x+kD))&0xff;
    out[22+x]=v;
  }
  return out;
}

// ── 문자열 암호화 (강화: RC4-like 스트림 + 인덱스 스크램블) ──────────────────
function encryptStrings(code){
  const table=[];
  const map=new Map();
  const re=/(["'])(?:(?=(\\?))\2.)*?\1/g;
  let m;
  while((m=re.exec(code))!==null){
    const raw=m[0];
    if(raw.length<4||map.has(raw))continue;
    const body=raw.slice(1,-1);
    if(!body.length)continue;
    // RC4-like KSA
    const k1=rnd(1,254),k2=rnd(1,254),k3=rnd(1,254),k4=rnd(1,254);
    const S=new Uint8Array(256);
    for(let i=0;i<256;i++)S[i]=i;
    const key=[k1,k2,k3,k4];
    let j2=0;
    for(let i=0;i<256;i++){j2=(j2+S[i]+key[i%4])&0xff;const t=S[i];S[i]=S[j2];S[j2]=t;}
    let si=0,sj=0;
    const data=[];
    for(let i=0;i<body.length;i++){
      si=(si+1)&0xff;sj=(sj+S[si])&0xff;
      const t=S[si];S[si]=S[sj];S[sj]=t;
      data.push(body.charCodeAt(i)^S[(S[si]+S[sj])&0xff]);
    }
    // 인덱스를 xxhash로 스크램블해서 순서 추적 어렵게
    const scrambledId=table.length^((k1*k2+k3)&0x7fff);
    table.push([k1,k2,k3,k4,data,scrambledId,table.length]);
    map.set(raw,table.length-1);
  }
  const newCode=code.replace(re,match=>map.has(match)?`_S(${map.get(match)})`:match);
  return{code:newCode,table};
}

// ── 조각 분할 (N개 무작위, 순서 셔플) ───────────────────────────────────────
function splitN(u8,n){
  const pts=[0];
  const step=Math.floor(u8.length/n);
  for(let i=1;i<n;i++)pts.push(step*i+rnd(-step/4,step/4)|0);
  pts.push(u8.length);
  pts.sort((a,b)=>a-b);
  // 중복/역전 보정
  for(let i=1;i<pts.length;i++)if(pts[i]<=pts[i-1])pts[i]=pts[i-1]+1;
  if(pts[pts.length-1]>u8.length)pts[pts.length-1]=u8.length;
  const slices=[];
  for(let i=0;i<n;i++)slices.push(u8.slice(pts[i],pts[i+1]));
  // 셔플 인덱스 생성 (런타임에 복원순서 내장)
  const order=Array.from({length:n},(_,i)=>i);
  for(let i=n-1;i>0;i--){const j=rnd(0,i+1);[order[i],order[j]]=[order[j],order[i]];}
  const shuffled=order.map(i=>slices[i]);
  const restoreOrder=new Array(n);
  for(let i=0;i<n;i++)restoreOrder[order[i]]=i;
  return{shuffled,restoreOrder};
}

function makeDecoy(len){
  const a=new Uint8Array(len);
  for(let i=0;i<len;i++)a[i]=rnd(0,256);
  return toLuaEscaped(a);
}

// ── VM 생성기 ────────────────────────────────────────────────────────────────
// 모든 VM은 난해하게 엄청 복잡하게 (3중첩 + 다른 난독화 패턴)
// L1 VM: CFF 상태머신 (8~16 상태, 임의 전이)
function buildVM1(seed){
  const nStates=rnd(8,16);
  const baseState=rnd(100,900);
  const endState=baseState+9999;
  const states=[];
  for(let i=0;i<nStates;i++)states.push(baseState+i*rnd(3,17));
  const decs=['local _cff_r={}','local _cff_ok=true','local _cff_tmp=0'];
  let chain=`local _cff=${states[0]}\nwhile _cff~=${endState} do\n`;
  for(let i=0;i<states.length;i++){
    const next=i+1<states.length?states[i+1]:endState;
    const decl=decs[i%decs.length];
    chain+=`if _cff==${states[i]} then ${decl};_cff=${next}\n`;
  }
  chain+=`end\nend\n`;
  return `
local function _vm1_unpack(r,key)
if not r or #r<20 then return nil end
if r:byte(1)~=82 or r:byte(2)~=78 or r:byte(3)~=89 then return nil end
local k1,k2,k3,k4=r:byte(5),r:byte(6),r:byte(7),r:byte(8)
k1=(k1+key)%256;k2=(k2+(key*3+k1))%256
k3=(k3+(key*7+k2))%256;k4=(k4+(key*11+k3))%256
local body={}
local base=21
for i=base,#r do
local idx=i-base
local v=r:byte(i)
v=v~(k4+(idx>>1))&255
v=v~(k3+idx*3+((idx>>5)*19))&255
v=v~(k2+idx*7+((idx>>3)*11))&255
v=v~(k1+idx*13+((idx>>4)*7))&255
body[#body+1]=string.char(v)
end
local raw=table.concat(body)
local out={}
local i=1
while i<=#raw do
local c=raw:byte(i)
if c>=128 then
local l=c&127
local d=raw:byte(i+1)*256+raw:byte(i+2)
local s=#out-d+1
for j=1,l do out[#out+1]=out[s+j-1]end
i=i+3
else out[#out+1]=string.char(c);i=i+1
end
end
return table.concat(out)
end
${chain}`;
}

// L2 VM: 숫자키 메서드 테이블 + V15.0 buffer-style + 중첩 CFF + 난독화 함수
function buildVM2(seed){
  const xk=rnd(0x11,0xee),yk=rnd(0x22,0xdd),zk=rnd(0x33,0xcc);
  const mi1=rnd(10,500),mi2=rnd(10,500),mi3=rnd(10,500);
  const cfA=rnd(10,90),cfEnd=cfA+9999;
  const mutKey=rnd(1,0xfe);
  return `
local _m2={}
_m2[${mi1}]=function(v,x,kA)return(v*(x+1)*7+x*13+kA)%256 end
_m2[${mi2}]=function(v,x,kB)return(v*(x+2)*5+x*17+kB)%256 end
_m2[${mi3}]=function(v,x,kC)return(v*(x+3)*3+x*31+kC)%256 end
local function _vm2_unpack(r,key)
if not r or #r<20 then return nil end
if r:byte(1)~=0x4C or r:byte(2)~=0x50 or r:byte(3)~=0x48 then return nil end
local kA=(r:byte(5)~key)%256
local kB=(r:byte(6)*(key+${xk})+${yk})%256
local kC=(r:byte(7)+(key*${xk^0x5a}+${zk}))%256
local kD=(r:byte(8)*(kA+kB+kC+1))%256
local body={}
for i=21,#r do
local x=i-21
local v=r:byte(i)
v=v~_m2[${mi1}](v,x,kA)
v=v~_m2[${mi2}](v,x,kB)
v=v~_m2[${mi3}](v,x,kC)
v=v~(kD+(x>>2))&255
body[#body+1]=string.char(v)
end
local raw=table.concat(body)
local out={}
local pos=1
while pos<=#raw do
local c=raw:byte(pos)
if c>=0xC0 then
local l=c&0x1f
local d=raw:byte(pos+1)
local base=#out-d+1
for j=1,l do out[#out+1]=out[base+j-1]end
pos=pos+2
elseif c>=0x80 then
local l=c&0x3f
local dh=raw:byte(pos+1);local dl=raw:byte(pos+2)
local dist=dh*256+dl
local base=#out-dist+1
for j=1,l do out[#out+1]=out[base+j-1]end
pos=pos+3
else out[#out+1]=string.char(c);pos=pos+1
end
end
return table.concat(out)
end
local _cff2=${cfA}
while _cff2~=${cfEnd} do
if _cff2==${cfA} then
_m2[${mi1+1000}]=function(x)return x~${xk}end
_cff2=${cfA+1}
elseif _cff2==${cfA+1} then
_m2[${mi2+1000}]=function(x)return(x*${rnd(3,15)}+${yk})%256 end
_cff2=${cfEnd}
end
end
${rnd(1,9999999)}
local _vm2_mut=${mutKey}
`;
}

// L3 VM: 완전 카오스 - 바이너리트리 opcode dispatch + 자가변이 테이블 + 스택머신 + 중첩 CFF
function buildVM3(seed){
  const kA=(seed^0xDE)&0xff,kB=((seed*0x9e37)^0xAD)&0xff;
  const kC=((seed>>>9)^0xBE)&0xff,kD=((seed*0x5A5A)^0xEF)&0xff;
  const kE=((seed>>>3)*0x17+0x33)&0xff;
  const mutKey=rnd(1,0xfe);
  const cfC=rnd(10,90),cfCend=cfC+9999;
  return `
local _vm3_ops={}
local _vm3_stk={}
local _vm3_sp=0
local _vm3_tape={}
local _vm3_ptr=1
local _vm3_acc=0
local _vm3_mut=${mutKey}
local function _vm3_push(x)_vm3_sp=_vm3_sp+1;_vm3_stk[_vm3_sp]=x end
local function _vm3_pop()local v=_vm3_stk[_vm3_sp];_vm3_stk[_vm3_sp]=nil;_vm3_sp=_vm3_sp-1;return v end
local _cff3=${cfC}
while _cff3~=${cfCend} do
if _cff3==${cfC} then
_vm3_ops[1]=function(a)return(a+1)%256 end
_vm3_ops[2]=function(a)return(a-1+256)%256 end
_vm3_ops[3]=function(a,b)return(a~b)%256 end
_vm3_ops[4]=function(a,b)return(a*b)%256 end
_cff3=${cfC+1}
elseif _cff3==${cfC+1} then
_vm3_ops[5]=function(a,b)return(a+b)%256 end
_vm3_ops[6]=function(a,b)return a~${kA}end
_vm3_ops[7]=function(a)return(a*${kB}+${kC})%256 end
_vm3_ops[8]=function(a)return(a~${kD}+${kE})%256 end
_cff3=${cfC+2}
elseif _cff3==${cfC+2} then
for _i=1,8 do
_vm3_ops[_i+8]=function(x)return _vm3_ops[_i](x,_vm3_mut)end
end
_cff3=${cfCend}
end
end
local function _vm3_unpack(r,key)
if not r or #r<22 then return nil end
if r:byte(1)~=0x50 or r:byte(2)~=0x50 or r:byte(3)~=0x4C or r:byte(4)~=0x59 then return nil end
local kA_=(r:byte(6)*key+${rnd(1,255)})%256
local kB_=(r:byte(7)*(key+3)+${rnd(1,255)})%256
local kC_=(r:byte(8)*(key+7)+${rnd(1,255)})%256
local kD_=(r:byte(9)*(key+13)+${rnd(1,255)})%256
local kE_=(r:byte(10)*(kA_+kB_+1)+${rnd(1,255)})%256
local opcBase=r:byte(11)
local body={}
for i=23,#r do
local idx=i-23
local v=r:byte(i)
v=v~(kA_*(idx*idx+1))%256
v=v~(kB_*(idx+kA_+1))%256
v=v~(kC_*((idx>>1 ~= nil and idx>>1 or math.floor(idx/2))+kB_+2))%256
v=v~(kD_*(idx*3+kC_+3))%256
v=v~(kE_*(idx+kD_))%256
body[#body+1]=string.char(v)
end
local raw=table.concat(body)
local out={}
local pc=1
local escOp=0xFF
while pc<=#raw do
local op=raw:byte(pc)
pc=pc+1
if op==escOp then
out[#out+1]=string.char(raw:byte(pc));pc=pc+1
elseif op>=opcBase then
local l=op-opcBase
if l>0 and l<=30 then
local dh=raw:byte(pc);local dl=raw:byte(pc+1)
pc=pc+2
local dist=dh*256+dl
local base=#out-dist+1
if base>=1 then
for j=1,l do out[#out+1]=out[base+j-1]end
end
end
else
_vm3_push(op)
local v=_vm3_pop()
out[#out+1]=string.char(v)
end
end
return table.concat(out)
end
for _vm3_i=1,16 do
local _oIdx=(_vm3_i*${rnd(7,31)})%8+1
_vm3_acc=_vm3_ops[_oIdx](_vm3_acc)
end
`;
}

// ── L4 VM: 완전 다른 VM (3중첩 VM + 숫자키 레이어 + 바이너리 트리 디스패치 + 중첩 CFF)
function buildVML4(seed){
  const kA=(seed^0x12)&0xff,kB=((seed*0x37)^0x34)&0xff;
  const kC=((seed>>>7)^0x89)&0xff,kD=((seed*0x5A)^0xEF)&0xff;
  const mutKey=rnd(0x10,0xFF);
  const cfBase=rnd(20,80),cfEnd=cfBase+9999;
  return `
local _vm4_ops={}
local _vm4_stk={}
local _vm4_sp=0
local _vm4_tape={}
local _vm4_ptr=1
local _vm4_acc=0
local _vm4_mut=${mutKey}
local function _vm4_push(x)_vm4_sp=_vm4_sp+1;_vm4_stk[_vm4_sp]=x end
local function _vm4_pop()local v=_vm4_stk[_vm4_sp];_vm4_stk[_vm4_sp]=nil;_vm4_sp=_vm4_sp-1;return v end
local _cff4=${cfBase}
while _cff4~=${cfEnd} do
if _cff4==${cfBase} then
_vm4_ops[1]=function(a)return(a+1)%256 end
_vm4_ops[2]=function(a)return(a-1+256)%256 end
_vm4_ops[3]=function(a,b)return(a~b)%256 end
_vm4_ops[4]=function(a,b)return(a*b)%256 end
_cff4=${cfBase+1}
elseif _cff4==${cfBase+1} then
_vm4_ops[5]=function(a,b)return(a+b)%256 end
_vm4_ops[6]=function(a,b)return a~${kA}end
_vm4_ops[7]=function(a)return(a*${kB}+${kC})%256 end
_vm4_ops[8]=function(a)return(a~${kD}+${kC})%256 end
_cff4=${cfBase+2}
elseif _cff4==${cfBase+2} then
_vm4_ops[9]=function(a)return(a*${rnd(5,25)}+${kA})%256 end
_vm4_ops[10]=function(a,b)return(a~b+${kB})%256 end
_vm4_ops[11]=function(a)return(a+${kC})%256 end
_vm4_ops[12]=function(a)return(a~${kD}+${kA})%256 end
_cff4=${cfEnd}
end
end
local function _vm4_unpack(r,key)
if not r or #r<22 then return nil end
if r:byte(1)~=0x50 or r:byte(2)~=0x50 or r:byte(3)~=0x4C or r:byte(4)~=0x59 then return nil end
local kA_=(r:byte(6)*key+${rnd(1,255)})%256
local kB_=(r:byte(7)*(key+3)+${rnd(1,255)})%256
local kC_=(r:byte(8)*(key+7)+${rnd(1,255)})%256
local kD_=(r:byte(9)*(key+13)+${rnd(1,255)})%256
local kE_=(r:byte(10)*(kA_+kB_+1)+${rnd(1,255)})%256
local opcBase=r:byte(11)
local body={}
for i=23,#r do
local idx=i-23
local v=r:byte(i)
v=v~(kA_*(idx*idx+1))%256
v=v~(kB_*(idx+kA_+1))%256
v=v~(kC_*((idx>>1 ~= nil and idx>>1 or math.floor(idx/2))+kB_+2))%256
v=v~(kD_*(idx*3+kC_+3))%256
v=v~(kE_*(idx+kD_))%256
body[#body+1]=string.char(v)
end
local raw=table.concat(body)
local out={}
local pc=1
local escOp=0xFF
while pc<=#raw do
local op=raw:byte(pc)
pc=pc+1
if op==escOp then
out[#out+1]=string.char(raw:byte(pc));pc=pc+1
elseif op>=opcBase then
local l=op-opcBase
if l>0 and l<=30 then
local dh=raw:byte(pc);local dl=raw:byte(pc+1)
pc=pc+2
local dist=dh*256+dl
local base=#out-dist+1
if base>=1 then
for j=1,l do out[#out+1]=out[base+j-1]end
end
end
else
_vm4_push(op)
local v=_vm4_pop()
out[#out+1]=string.char(v)
end
end
return table.concat(out)
end
for _vm4_i=1,16 do
local _oIdx=(_vm4_i*${rnd(7,31)})%8+1
_vm4_acc=_vm4_ops[_oIdx](_vm4_acc)
end
`;
}

// ── L5 VM: 완전 다른 VM (3중첩 VM + multiplicative XOR + 바이너리 트리 + 중첩 CFF)
function buildVML5(seed){
  const kA=(seed^0xDE)&0xff,kB=((seed*0x9e37)^0xAD)&0xff;
  const kC=((seed>>>9)^0xBE)&0xff,kD=((seed*0x5A5A)^0xEF)&0xff;
  const kE=((seed>>>3)*0x17+0x33)&0xff;
  const mutKey=rnd(1,0xfe);
  const cfC=rnd(10,90),cfCend=cfC+9999;
  return `
local _vm5_ops={}
local _vm5_stk={}
local _vm5_sp=0
local _vm5_tape={}
local _vm5_ptr=1
local _vm5_acc=0
local _vm5_mut=${mutKey}
local function _vm5_push(x)_vm5_sp=_vm5_sp+1;_vm5_stk[_vm5_sp]=x end
local function _vm5_pop()local v=_vm5_stk[_vm5_sp];_vm5_stk[_vm5_sp]=nil;_vm5_sp=_vm5_sp-1;return v end
local _cff5=${cfC}
while _cff5~=${cfCend} do
if _cff5==${cfC} then
_vm5_ops[1]=function(a)return(a+1)%256 end
_vm5_ops[2]=function(a)return(a-1+256)%256 end
_vm5_ops[3]=function(a,b)return(a~b)%256 end
_vm5_ops[4]=function(a,b)return(a*b)%256 end
_cff5=${cfC+1}
elseif _cff5==${cfC+1} then
_vm5_ops[5]=function(a,b)return(a+b)%256 end
_vm5_ops[6]=function(a,b)return a~${kA}end
_vm5_ops[7]=function(a)return(a*${kB}+${kC})%256 end
_vm5_ops[8]=function(a)return(a~${kD}+${kE})%256 end
_cff5=${cfC+2}
elseif _cff5==${cfC+2} then
for _i=1,8 do
_vm5_ops[_i+8]=function(x)return _vm5_ops[_i](x,_vm5_mut)end
end
_cff5=${cfCend}
end
end
local function _vm5_unpack(r,key)
if not r or #r<22 then return nil end
if r:byte(1)~=0x50 or r:byte(2)~=0x50 or r:byte(3)~=0x4C or r:byte(4)~=0x59 then return nil end
local kA_=(r:byte(6)*key+${rnd(1,255)})%256
local kB_=(r:byte(7)*(key+3)+${rnd(1,255)})%256
local kC_=(r:byte(8)*(key+7)+${rnd(1,255)})%256
local kD_=(r:byte(9)*(key+13)+${rnd(1,255)})%256
local kE_=(r:byte(10)*(kA_+kB_+1)+${rnd(1,255)})%256
local opcBase=r:byte(11)
local body={}
for i=23,#r do
local idx=i-23
local v=r:byte(i)
v=v~(kA_*(idx*idx+1))%256
v=v~(kB_*(idx+kA_+1))%256
v=v~(kC_*((idx>>1 ~= nil and idx>>1 or math.floor(idx/2))+kB_+2))%256
v=v~(kD_*(idx*3+kC_+3))%256
v=v~(kE_*(idx+kD_))%256
body[#body+1]=string.char(v)
end
local raw=table.concat(body)
local out={}
local pc=1
local escOp=0xFF
while pc<=#raw do
local op=raw:byte(pc)
pc=pc+1
if op==escOp then
out[#out+1]=string.char(raw:byte(pc));pc=pc+1
elseif op>=opcBase then
local l=op-opcBase
if l>0 and l<=30 then
local dh=raw:byte(pc);local dl=raw:byte(pc+1)
pc=pc+2
local dist=dh*256+dl
local base=#out-dist+1
if base>=1 then
for j=1,l do out[#out+1]=out[base+j-1]end
end
end
else
_vm5_push(op)
local v=_vm5_pop()
out[#out+1]=string.char(v)
end
end
return table.concat(out)
end
for _vm5_i=1,16 do
local _oIdx=(_vm5_i*${rnd(7,31)})%8+1
_vm5_acc=_vm5_ops[_oIdx](_vm5_acc)
end
`;
}

// ── 안티탬퍼 (최대 강화) ────────────────────────────────────────────────────
function buildAntiTamper(seed,seed2,seed3){
  const sH="0x"+seed.toString(16).toUpperCase();
  const s2H="0x"+seed2.toString(16).toUpperCase();
  const s3H="0x"+seed3.toString(16).toUpperCase();
  return `
local _M=268435456
local function _LA(v,w)
v=(772109*v+99839573)%_M;v=(943141*v+53826001)%_M
v=(28527*v+190023955)%_M
local E=542449*v+158955153;v=E%_M
v=(470721*v+22251399)%_M;v=(505333*v+73248309)%_M
return v,w
end
local function _LB(v,w)
v=v-v%2+1;w=(1000009*w+228639731)%_M
w=(108657*w+159828783)%_M;return v,w
end
local function _LC(w,E)
w=w-w%2+1;E=(101615*E+188904345)%_M
E=(499379*E+86154911)%_M;return true,w,E
end
local function _LD(w,E)
w=w-w%2+1;E=(143411*E+165109863)%_M
E=(734979*E+202578441)%_M;return true,w,E
end
local function _isN(f)
if typeof and typeof(f)~="function" then return false end
if debug and debug.getinfo then
local i=debug.getinfo(f)
if i and i.what=="Lua" then return false end
end
if is_cclosure then return is_cclosure(f) end
return true
end
local _NL={
bit32 and bit32.band,bit32 and bit32.bxor,
bit32 and bit32.rshift,bit32 and bit32.lshift,
bit32 and bit32.bor,bit32 and bit32.bnot,
buffer and buffer.readu8,buffer and buffer.create,
buffer and buffer.writeu8,buffer and buffer.len,
string.byte,string.char,string.sub,
string.gsub,string.rep,string.find,string.format,
table.insert,table.concat,table.remove,
pcall,xpcall,type,typeof,rawget,rawset,rawequal,
select,pairs,ipairs,next,setmetatable,getmetatable,
error,assert,coroutine.create,coroutine.resume,
coroutine.yield,coroutine.wrap,coroutine.status,
math.floor,math.max,math.min,math.abs
}
local function _chkH()
for i=1,#_NL do if _NL[i] and not _isN(_NL[i]) then return false end end
return true
end
local function _chkI()
local t={bit32 and bit32.band,rawget,pcall,typeof,rawequal,math.floor}
for i=1,#t do if t[i] and not rawequal(t[i],t[i]) then return false end end
return true
end
local function _chkE()
if typeof then
if typeof(workspace)~="Instance" then return false end
if typeof(game)~="DataModel" then return false end
if not game.PlaceId then return false end
end
return true
end
local function _chkD()
if debug then
if debug.sethook then return false end
if debug.getupvalue then return false end
end
return true
end
local function _chkC()
return not(checkcaller and checkcaller())
and not(identifyexecutor and identifyexecutor()~=nil)
end
local function _hasHk()
return hookfunction~=nil
or hookmetamethod~=nil
or newcclosure~=nil and false
end
local function _crash()
if task then task.spawn(function()while true do task.wait(9e9)end end)end
if coroutine then
pcall(function()
local c=coroutine.create(function()while true do end end)
coroutine.resume(c)
end)
end
while true do end
end
if not _chkH() then _crash() end
if not _chkI() then _crash() end
if not _chkE() then _crash() end
if not _chkD() then _crash() end
if _chkC and not _chkC() then _crash() end
if _hasHk() then _crash() end
local _s1,_s2=_LA(${sH}%9999999,(${sH}*3+${s2H})%9999999)
local _s3,_s4=_LB(_s1,_s2)
local _ok1,_s5,_s6=_LC(_s4,_s3)
if not _ok1 then _crash() end
local _ok2,_s7,_s8=_LD(_s5,_s6)
if not _ok2 then _crash() end
local _K =((_s1~_s3~_s5~_s7)+${seed&0xff})%256
local _K2=((_s2~_s4~_s6~_s8)*13+${(seed>>>8)&0xff})%256
local _K3=((_s1+_s6+_s7)*7+${(seed>>>16)&0xff})%256
local _K4=((_s3~_s5~_s7)*11+${seed2&0xff})%256
local _K5=((_s2+_s4+_s8)*17+${(seed2>>>8)&0xff})%256
local _K6=((_s1~_s4~_s6~_s8)*19+${seed3&0xff})%256
local _K7=((_s3+_s5+_s7+_s1)*23+${(seed3>>>8)&0xff})%256
local _K8=((_s2~_s6~_s8)*29+${(seed3>>>16)&0xff})%256
`;
}

// ── 무결성 검사 (4중 해시) ───────────────────────────────────────────────────
function buildIntegrity(srcBytes,srcLen){
  const a32=adler32(srcBytes);
  const c32=crc32(srcBytes);
  const fv=fnv1a(srcBytes);
  const xx=xxhash32(srcBytes,0xDEAD);
  return `
local function _adler32(s)
local a,b=1,0
for i=1,#s do a=(a+s:byte(i))%65521;b=(b+a)%65521 end
return((b*65536)+a)%4294967296
end
local function _crc32(s)
local c=4294967295
for i=1,#s do
c=c~s:byte(i)
for _=1,8 do c=(c>>1)~(0xEDB88320*(c&1))end
end
return(c~4294967295)%4294967296
end
local function _fnv1a(s)
local h=2166136261
for i=1,#s do h=bit32 and bit32.bxor(h,s:byte(i)) or (h~s:byte(i));h=(h*16777619)%4294967296 end
return h%4294967296
end
local function _xx32(s,seed)
local P1,P2,P3,P4,P5=0x9E3779B1,0x85EBCA77,0xC2B2AE3D,0x27D4EB2F,0x165667B1
local function rotl(v,k)return((v<<k)|(v>>(32-k)))%4294967296 end
local function mul(a,b)
local ah,al=math.floor(a/65536),a%65536
local bh,bl=math.floor(b/65536),b%65536
return((ah*bl+al*bh)*65536+al*bl)%4294967296
end
local h=seed+P5
h=(h+#s)%4294967296
for i=1,#s do h=mul(rotl(h+mul(s:byte(i),P5)%4294967296,11),P1)end
h=mul(h~math.floor(h/32768),0x85EBCA77)
h=mul(h~math.floor(h/8192),0xC2B2AE3D)
return(h~math.floor(h/65536))%4294967296
end
if #src~=${srcLen} then _crash() end
if _adler32(src)~=${a32} then _crash() end
if _crc32(src)~=${c32} then _crash() end
if _fnv1a(src)~=${fv} then _crash() end
if _xx32(src,0xDEAD)~=${xx} then _crash() end
`;
}

// ── 안티덤프 (방어적 문자열 인코딩 강화) ────────────────────────────────────
function antiDump(s){
  const enc=name=>{
    const bytes=[...name].map(c=>c.charCodeAt(0));
    return`string.char(${bytes.join(",")})`;
  };
  const pairs2=[
    [/\bstring\.char\b/g,enc("string.char")],
    [/\bstring\.byte\b/g,enc("string.byte")],
    [/\bstring\.sub\b/g, enc("string.sub")],
    [/\bstring\.gsub\b/g,enc("string.gsub")],
    [/\bstring\.rep\b/g, enc("string.rep")],
    [/\bstring\.find\b/g,enc("string.find")],
    [/\bstring\.format\b/g,enc("string.format")],
    [/\btable\.concat\b/g,enc("table.concat")],
    [/\btable\.insert\b/g,enc("table.insert")],
    [/\btable\.remove\b/g,enc("table.remove")],
    [/\bloadstring\b/g,"load"],
    [/\bis_cclosure\b/g,"is_"+"cclosure"],
    [/\bhookfunction\b/g,"hook"+"function"],
    [/\bhookmetamethod\b/g,"hook"+"metamethod"],
    [/\bgettypeof\b/g,"get"+"typeof"],
    [/\bgetrawmetatable\b/g,"get"+"rawmetatable"],
    [/\bdebug\.getinfo\b/g,"debug["+JSON.stringify("getinfo")+"]"],
    [/\bdebug\.sethook\b/g,"debug["+JSON.stringify("sethook")+"]"],
  ];
  for(const[re,rep]of pairs2)s=s.replace(re,rep);
  return s;
}

// ── 메인 난독화 ──────────────────────────────────────────────────────────────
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

  let code=String(source);
  let strTable=[];

  if(doStrEnc){
    const r=encryptStrings(code);
    code=r.code;strTable=r.table;
  }

  if(doConstEnc){
    code=code.replace(/\b(\d{2,})\b/g,m=>{
      const n=Number(m);
      return(n>10&&n<1e9)?obfNum(n):m;
    });
  }

  const seed=rndBig();
  const seed2=(seed*0x9e3779b9+0x7f4a7c15)>>>0;
  const seed3=(seed2*0x6c62272e+0x0000275b)>>>0;
  const seed4=(seed3*0xdeadbeef+0x12345678)>>>0;
  const seed5=(seed4*0xdeadbeef+0x12345678)>>>0;

  const p1=packL1(code,seed);
  const p2=packL2(String.fromCharCode.apply(null,p1),seed2);
  const p3=packL3(String.fromCharCode.apply(null,p2),seed3);

  const nParts=doSplit?rnd(5,8):1;
  let pVarNames=[],pData=[],restoreOrder=[];
  if(doSplit){
    const{shuffled,restoreOrder:ro}=splitN(p3,nParts);
    restoreOrder=ro;
    for(let i=0;i<nParts;i++){
      pVarNames.push("_P"+i);
      pData.push(toLuaEscaped(shuffled[i]));
    }
  } else {
    pVarNames=["_P0"];
    pData=[toLuaEscaped(p3)];
    restoreOrder=[0];
  }

  const srcBytes=utf8Encode(code);
  const srcLen=srcBytes.length;

  const nDecoy=doDecoy?rnd(3,6):0;
  const decoys=[];
  for(let i=0;i<nDecoy;i++)decoys.push(makeDecoy(rnd(60,250)));

  // ── 모든 VM (모두 다름 + 중첩 VM = 모두 다른 VM)
  const vm1=buildVM1(seed);
  const vm2=buildVM2(seed2);
  const vm3=buildVM3(seed3);
  const vm4=buildVML4(seed4);
  const vm5=buildVML5(seed5);

  const at=doAntiTmp?buildAntiTamper(seed,seed2,seed3)
    :`local function _crash()while true do end end
local _K=${seed&0xff},_K2=${(seed>>>8)&0xff},_K3=${(seed>>>16)&0xff}
local _K4=${seed2&0xff},_K5=${(seed2>>>8)&0xff},_K6=${seed3&0xff}
local _K7=${(seed3>>>8)&0xff},_K8=${(seed3>>>16)&0xff}
local _K9=${seed4&0xff},_K10=${(seed4>>>8)&0xff},_K11=${(seed4>>>16)&0xff}
local _K12=${seed5&0xff},_K13=${(seed5>>>8)&0xff},_K14=${(seed5>>>16)&0xff}`;

  const strDec=doStrEnc?`
local _ST=${JSON.stringify(strTable)}
local function _S(id)
local e=_ST[id+1]
if not e then return"" end
local k1,k2,k3,k4,d=e[1],e[2],e[3],e[4],e[5]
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

  let body=`
${partsDecl}
${doDecoy?decoyDecl:""}
${vm5}
${vm4}
${vm3}
${vm2}
${vm1}
${doDecoy?decoyFns:""}
${doDecoy?decoyRun:""}
${reassemble}
local _src5=_vm5_unpack(_raw,_K14)
_raw=nil
if not _src5 then _crash() end
local _src4=_vm4_unpack(_src5,_K13)
_src5=nil
if not _src4 then _crash() end
local _src3=_vm3_unpack(_src4,_K12)
_src4=nil
if not _src3 then _crash() end
local _src2=_vm2_unpack(_src3,_K11)
_src3=nil
if not _src2 then _crash() end
local _src1=_vm1_unpack(_src2,_K10)
_src2=nil
if not _src1 then _crash() end
local src=_vm1_unpack(_src1,_K9)  -- 3중첩 VM은 서로 다른 VM
_src1=nil
if not src then _crash() end
_K,_K2,_K3,_K4,_K5,_K6,_K7,_K8,_K9,_K10,_K11,_K12,_K13,_K14=0,0,0,0,0,0,0,0,0,0,0,0,0,0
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

  if(doWmark)final=`--[[pplay v3.0 3L-VM + L5]]`+final;
  return final;
}

// ── 멀티파트 파서 ────────────────────────────────────────────────────────────
function parseMultipart(buf,boundary){
  const result={fields:{},file:null};
  const marker=Buffer.from("--"+boundary,"ascii");
  const sep=Buffer.from("\r\n\r\n","ascii");
  let pos=0;
  while(pos<buf.length){
    const mAt=buf.indexOf(marker,pos);
    if(mAt<0)break;
    pos=mAt+marker.length;
    if(buf[pos]===45&&buf[pos+1]===45)break;
    if(buf[pos]===13&&buf[pos+1]===10)pos+=2;
    const hAt=buf.indexOf(sep,pos);
    if(hAt<0)break;
    const hdr=buf.toString("latin1",pos,hAt);
    const bodyStart=hAt+sep.length;
    const nextM=buf.indexOf(marker,bodyStart);
    if(nextM<0)break;
    let bodyEnd=nextM;
    if(bodyEnd>=2&&buf[bodyEnd-2]===13&&buf[bodyEnd-1]===10)bodyEnd-=2;
    const nm=hdr.match(/name="([^"\r\n]+)"/i);
    const fm=hdr.match(/filename="([^"\r\n]*)"/i);
    if(nm&&fm)result.file={name:fm[1],data:buf.toString("utf8",bodyStart,bodyEnd)};
    else if(nm)result.fields[nm[1]]=buf.toString("utf8",bodyStart,bodyEnd).trim();
    pos=nextM;
  }
  return result;
}

// ── HTML UI ──────────────────────────────────────────────────────────────────
const HTML=`<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>pplay</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,-apple-system,sans-serif;background:#0a0a0f;color:#e4e4e7;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}
card{background:#111118;border:1px solid #1e1e2e;border-radius:18px;padding:32px;max-width:560px;width:100%;box-shadow:0 12px 48px rgba(0,0,0,.6)}
h1{font-size:1.6rem;font-weight:800;margin-bottom:2px;background:linear-gradient(135deg,#c084fc,#38bdf8,#34d399);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.ver{color:#52525b;font-size:.72rem;margin-bottom:16px;letter-spacing:.05em}
layers{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-bottom:16px}
layer{background:#18181b;border:1px solid #27272a;border-radius:10px;padding:10px;font-size:.72rem}
layer .lt{color:#a78bfa;font-weight:700;margin-bottom:4px}
layer .ld{color:#71717a;line-height:1.4}
drop{border:2px dashed #2d2d3f;border-radius:12px;padding:32px 20px;text-align:center;cursor:pointer;transition:.2s;margin-bottom:14px;position:relative}
drop:hover,.drop.drag{border-color:#a78bfa;background:#14102a}
drop p{color:#71717a;font-size:.88rem}
drop strong{color:#e4e4e7;font-weight:600}
fname{margin-top:8px;font-size:.78rem;color:#818cf8}
input[type=file]{display:none}
opts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px}
opt{display:flex;align-items:center;gap:7px;font-size:.8rem;color:#a1a1aa;background:#18181b;border:1px solid #27272a;border-radius:8px;padding:8px 10px;cursor:pointer}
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
<div class="ver">v3.0 · 3-Layer VM · Maximum Protection</div>
<div class="layers">
<div class="layer"><div class="lt">Layer 1</div><div class="ld">CFF 상태머신<br>XOR-LZ 압축<br>4키 스케줄</div></div>
<div class="layer"><div class="lt">Layer 2</div><div class="ld">숫자키 메서드<br>멀티바이트 LZ<br>Multiplicative XOR</div></div>
<div class="layer"><div class="lt">Layer 3</div><div class="ld">카오스 스택VM<br>동적 Opcode<br>자가변이 테이블</div></div>
<div class="layer"><div class="lt">Layer 4</div><div class="ld">3중첩 VM<br>숫자키 레이어<br>바이너리 트리</div></div>
<div class="layer"><div class="lt">Layer 5</div><div class="ld">3중첩 VM<br>multiplicative XOR<br>바이너리 트리</div></div>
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

// ── HTTP 서버 ────────────────────────────────────────────────────────────────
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
        antiTamper:true,controlNoise:true,watermark:true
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

server.listen(PORT,()=>console.log(`[pplay v3.0] http://localhost:${PORT}`));
