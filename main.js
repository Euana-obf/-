"use strict";

function rnd(min,max){return(Math.random()*(max-min)+min)|0;}
function adler32(bytes){let a=1,b=0;for(let i=0;i<bytes.length;i++){a=(a+bytes[i])%65521;b=(b+a)%65521;}return((b<<16)|a)>>>0;}
function rollHash(bytes){let h=0x811c9dc5;for(let i=0;i<bytes.length;i++){h^=bytes[i];h=Math.imul(h,0x01000193)>>>0;}return h>>>0;}
function toLuaEscaped(u8){let s="";for(let i=0;i<u8.length;i++)s+="\\"+u8[i];return s;}
function utf8Encode(str){if(typeof TextEncoder!=="undefined")return new TextEncoder().encode(str);return Buffer.from(str,"utf8");}

// 혼합진수 리터럴 (V14.7 기법)
function mixedLiteral(n){
  if(typeof n!=="number"||!isFinite(n)||!Number.isInteger(n)||n<0)return String(n);
  const mode=rnd(0,4);
  if(mode===0)return"0x"+n.toString(16).toUpperCase();
  if(mode===1){
    const bin=n.toString(2);
    // 언더스코어 삽입
    let s="0B";
    for(let i=0;i<bin.length;i++){s+=bin[i];if(i<bin.length-1&&rnd(0,4)===0)s+="_";}
    return s;
  }
  if(mode===2){const a=rnd(100,9000);return`(${n+a}-${a})`;}
  const a=rnd(2,30);return`(${n*a}/${a})`;
}

function obfuscateNumber(n){
  if(typeof n!=="number"||!isFinite(n))return String(n);
  const methods=[
    ()=>{const a=rnd(100,9000);return`(${n+a}-${a})`;},
    ()=>{const a=rnd(2,40);return`(${n*a}/${a})`;},
    ()=>{const a=rnd(10,500),b=rnd(10,500);return`(${n+a+b}-${a}-${b})`;},
    ()=>{
      if(Number.isInteger(n)&&n>=0&&n<0x7fffffff){
        const a=rnd(1,30);
        return`(bit32 and bit32.bxor(${n^a},${a}) or ${n})`;
      }
      return String(n);
    },
    ()=>{
      if(Number.isInteger(n)&&n>=0&&n<0xffff)return mixedLiteral(n);
      return String(n);
    }
  ];
  return methods[rnd(0,methods.length)]();
}

function encryptAllStrings(code){
  const table=[];
  const re=/(["'])(?:(?=(\\?))\2.)*?\1/g;
  const map=new Map();
  let m;
  while((m=re.exec(code))!==null){
    const raw=m[0];
    if(raw.length<4||map.has(raw))continue;
    const body=raw.slice(1,-1);
    if(body.length<1)continue;
    const k1=rnd(37,240),k2=rnd(41,230),k3=rnd(29,210);
    const data=[];
    for(let i=0;i<body.length;i++){
      let c=body.charCodeAt(i);
      c=(c^((k1+i*13)%251))&0xff;
      c=(c^((k2+i*7)%241))&0xff;
      c=(c^((k3+i*3)%233))&0xff;
      data.push(c);
    }
    const id=table.length;
    table.push([k1,k2,k3,data]);
    map.set(raw,id);
  }
  const newCode=code.replace(re,(match)=>map.has(match)?`_S(${map.get(match)})`:match);
  return{code:newCode,table};
}

function packPayload(str,seed){
  const bytes=utf8Encode(str);
  const raw=[];
  const window=8192;
  let i=0;
  while(i<bytes.length){
    let bestLen=0,bestDist=0;
    const start=Math.max(0,i-window);
    for(let j=start;j<i;j++){
      let len=0;
      while(len<250&&i+len<bytes.length&&bytes[j+len]===bytes[i+len])len++;
      if(len>bestLen){bestLen=len;bestDist=i-j;}
    }
    if(bestLen>=3){raw.push(0x80|(bestLen&0x7f));raw.push((bestDist>>8)&0xff);raw.push(bestDist&0xff);i+=bestLen;}
    else{raw.push(bytes[i++]);}
  }
  const k1=(seed^0x5a)&0xff;
  const k2=((seed*17)^0xc3)&0xff;
  const k3=((seed>>>5)^0x91)&0xff;
  const out=new Uint8Array(raw.length+14);
  out[0]=0x52;out[1]=0x4e;out[2]=0x59;out[3]=0x03;
  out[4]=k1;out[5]=k2;out[6]=k3;
  const sum=adler32(bytes);
  out[7]=(sum>>>24)&0xff;out[8]=(sum>>>16)&0xff;out[9]=(sum>>>8)&0xff;out[10]=sum&0xff;
  out[11]=(raw.length>>>8)&0xff;out[12]=raw.length&0xff;out[13]=(seed>>>16)&0xff;
  for(let x=0;x<raw.length;x++){
    let v=raw[x];
    v^=(k1+x*13)&0xff;
    v^=(k2+x*7)&0xff;
    v^=(k3+x*3)&0xff;
    out[14+x]=v;
  }
  return out;
}

// V15.0 buffer API 기반 패킹 (레이어2용)
function packPayloadL2(str,seed){
  const bytes=utf8Encode(str);
  const raw=[];
  const window=8192;
  let i=0;
  while(i<bytes.length){
    let bestLen=0,bestDist=0;
    const start=Math.max(0,i-window);
    for(let j=start;j<i;j++){
      let len=0;
      while(len<120&&i+len<bytes.length&&bytes[j+len]===bytes[i+len])len++;
      if(len>bestLen){bestLen=len;bestDist=i-j;}
    }
    if(bestLen>=3){
      // V15.0 스타일: 2097152/16384 멀티바이트 인코딩
      if(bestDist<128&&bestLen<64){
        raw.push(0xC0|(bestLen&0x3f));
        raw.push(bestDist&0x7f);
        i+=bestLen;
      } else {
        raw.push(0x80|(bestLen&0x7f));
        raw.push((bestDist>>8)&0xff);
        raw.push(bestDist&0xff);
        i+=bestLen;
      }
    } else {
      raw.push(bytes[i++]);
    }
  }
  const kA=(seed^0xAB)&0xff;
  const kB=((seed*31)^0x5C)&0xff;
  const kC=((seed>>>7)^0xD3)&0xff;
  const sum=adler32(bytes);
  const out=new Uint8Array(raw.length+16);
  // V15.0 magic: 다른 헤더
  out[0]=0x4C;out[1]=0x50;out[2]=0x48;out[3]=0x02;
  out[4]=kA;out[5]=kB;out[6]=kC;
  out[7]=(sum>>>24)&0xff;out[8]=(sum>>>16)&0xff;out[9]=(sum>>>8)&0xff;out[10]=sum&0xff;
  out[11]=(raw.length>>>8)&0xff;out[12]=raw.length&0xff;
  out[13]=(seed>>>16)&0xff;out[14]=(seed>>>8)&0xff;out[15]=seed&0xff;
  for(let x=0;x<raw.length;x++){
    let v=raw[x];
    // V15.0 스타일 키스케줄: multiplicative
    v^=(kA*(x+1)*7+x*13)&0xff;
    v^=(kB*(x+2)*5+x*17)&0xff;
    v^=(kC*(x+3)*3+x*31)&0xff;
    out[16+x]=v;
  }
  return out;
}

// sex-obfuscated/V15.2 스타일 카오스 VM 패킹 (레이어3용)
function packPayloadL3(str,seed){
  const bytes=utf8Encode(str);
  // 자가변이 opcode 테이블 (sex-obfuscated 기법)
  const opcodeBase=rnd(0x40,0x70);
  const raw=[];
  let i=0;
  while(i<bytes.length){
    let bestLen=0,bestDist=0;
    const start=Math.max(0,i-8192);
    for(let j=start;j<i;j++){
      let len=0;
      while(len<60&&i+len<bytes.length&&bytes[j+len]===bytes[i+len])len++;
      if(len>bestLen){bestLen=len;bestDist=i-j;}
    }
    if(bestLen>=3){
      // opcode mutation: 각 복사 명령에 다른 opcode 사용 (sex-obfuscated 패턴)
      const op=opcodeBase|(bestLen&0x1f);
      raw.push(op);
      raw.push((bestDist>>8)&0xff);
      raw.push(bestDist&0xff);
      i+=bestLen;
    } else {
      const b=bytes[i++];
      if(b>=opcodeBase){
        // 이스케이프
        raw.push(0xFF);
        raw.push(b);
      } else {
        raw.push(b);
      }
    }
  }
  // 멀티키 스케줄 (V14.4.2 Base85 → 여기선 XOR 체인)
  const kA=(seed^0xDE)&0xff;
  const kB=((seed*0x9e37)^0xAD)&0xff;
  const kC=((seed>>>9)^0xBE)&0xff;
  const kD=((seed*0x5A5A)^0xEF)&0xff;
  const sum=adler32(bytes);
  const out=new Uint8Array(raw.length+18);
  // 완전히 다른 매직
  out[0]=0x50;out[1]=0x50;out[2]=0x4C;out[3]=0x59;out[4]=0x03;
  out[5]=kA;out[6]=kB;out[7]=kC;out[8]=kD;
  out[9]=opcodeBase;
  out[10]=(sum>>>24)&0xff;out[11]=(sum>>>16)&0xff;out[12]=(sum>>>8)&0xff;out[13]=sum&0xff;
  out[14]=(raw.length>>16)&0xff;out[15]=(raw.length>>8)&0xff;out[16]=raw.length&0xff;
  out[17]=(seed>>>16)&0xff;
  for(let x=0;x<raw.length;x++){
    let v=raw[x];
    // sex-obfuscated 버퍼 XOR 자가암호화 패턴
    const idx=x;
    v^=(kA*(idx*idx+1))&0xff;
    v^=(kB*(idx+kA+1))&0xff;
    v^=(kC*((idx>>1)+kB+2))&0xff;
    v^=(kD*(idx*3+kC+3))&0xff;
    out[18+x]=v;
  }
  return out;
}

function split4(u8){
  const n=u8.length;
  const a=Math.floor(n/4);
  const b=Math.floor((n-a)/3);
  const c=Math.floor((n-a-b)/2);
  return[u8.slice(0,a),u8.slice(a,a+b),u8.slice(a+b,a+b+c),u8.slice(a+b+c)];
}
function makeDecoyBlob(len){
  const arr=new Uint8Array(len);
  for(let i=0;i<len;i++)arr[i]=rnd(0,256);
  return toLuaEscaped(arr);
}

// ==================== LAYER 1 VM: CFF + 표준 XOR/LZ ====================
function buildLayer1VM(seed){
  const cfState=rnd(10,90);
  return `
local function _vm1_unpack(r,key)
if not r or #r<14 then return nil end
if r:byte(1)~=82 or r:byte(2)~=78 or r:byte(3)~=89 then return nil end
local k1,k2,k3=r:byte(5),r:byte(6),r:byte(7)
k1=(k1+key)%256;k2=(k2+(key*3))%256;k3=(k3+(key*7))%256
local body={}
for i=15,#r do
local v=r:byte(i)
v=v~(k3+((i-15)*3))&255
v=v~(k2+((i-15)*7))&255
v=v~(k1+((i-15)*13))&255
body[#body+1]=string.char(v)
end
body=table.concat(body)
local o,i={},1
while i<=#body do
local c=body:byte(i)
if c>=128 then
local l=c&127;local d=body:byte(i+1)*256+body:byte(i+2)
local s=#o-d+1
for j=1,l do o[#o+1]=o[s+j-1]end
i=i+3
else
o[#o+1]=string.char(c);i=i+1
end
end
return table.concat(o)
end
local _cf1=${cfState};local _cr1=nil
while _cf1~=${cfState+99} do
if _cf1==${cfState} then _cf1=${cfState+1}
elseif _cf1==${cfState+1} then _cr1={};_cf1=${cfState+2}
elseif _cf1==${cfState+2} then _cf1=${cfState+99}
end
end
`;
}

// ==================== LAYER 2 VM: V15.0 buffer-style + 숫자키 메서드 테이블 ====================
function buildLayer2VM(seed){
  // V15.2 스타일: r[숫자] 메서드 테이블
  const xk=rnd(0x11,0xee);
  const yk=rnd(0x22,0xdd);
  const methodIdx=rnd(10,99);
  return `
local _vm2_m={}
_vm2_m[${methodIdx}]=function(v,i,kA,kB,kC)
local idx=i-1
v=v~(kA*(idx+1)*7+idx*13)%256
v=v~(kB*(idx+2)*5+idx*17)%256
v=v~(kC*(idx+3)*3+idx*31)%256
return v
end
local function _vm2_unpack(r,key)
if not r or #r<16 then return nil end
if r:byte(1)~=0x4C or r:byte(2)~=0x50 or r:byte(3)~=0x48 then return nil end
local kA=(r:byte(5)~key)%256
local kB=(r:byte(6)*(key+${xk})+${yk})%256
local kC=(r:byte(7)+(key*${xk^0x5a}))%256
local body={}
for i=17,#r do
body[#body+1]=string.char(_vm2_m[${methodIdx}](r:byte(i),i-16,kA,kB,kC))
end
local raw=table.concat(body)
local out={}
local pos=1
while pos<=#raw do
local c=raw:byte(pos)
if c>=0xC0 then
local l=c&0x3f
local d=raw:byte(pos+1)
local base=#out-d+1
for j=1,l do out[#out+1]=out[base+j-1]end
pos=pos+2
elseif c>=0x80 then
local l=c&0x7f
local dh=raw:byte(pos+1);local dl=raw:byte(pos+2)
local dist=dh*256+dl
local base=#out-dist+1
for j=1,l do out[#out+1]=out[base+j-1]end
pos=pos+3
else
out[#out+1]=string.char(c);pos=pos+1
end
end
return table.concat(out)
end
local _vm2_state1,_vm2_state2=0,0
local _vm2_reg={}
_vm2_reg[1]=function(x)return x~${xk}end
_vm2_reg[2]=function(x)return(x*${rnd(3,15)}+${yk})%256 end
_vm2_state1=_vm2_reg[1](0)
_vm2_state2=_vm2_reg[2](_vm2_state1)
`;
}

// ==================== LAYER 3 VM: sex-obfuscated 카오스 VM (바이너리트리 opcode dispatch + 자가변이) ====================
function buildLayer3VM(seed){
  const magic1=0x50;const magic2=0x50;const magic3=0x4C;const magic4=0x59;
  // V15.2/sex-obfuscated 스타일: 바이너리 트리 디스패치 + opcode 자가변이
  const dispBase=rnd(50,120);
  const kA=(seed^0xDE)&0xff;
  const kB=((seed*0x9e37)^0xAD)&0xff;
  const kC=((seed>>>9)^0xBE)&0xff;
  const kD=((seed*0x5A5A)^0xEF)&0xff;
  return `
local function _vm3_unpack(r,key)
if not r or #r<18 then return nil end
if r:byte(1)~=${magic1} or r:byte(2)~=${magic2} or r:byte(3)~=${magic3} or r:byte(4)~=${magic4} then return nil end
local kA=(r:byte(6)*key+${rnd(1,255)})%256
local kB=(r:byte(7)*(key+3)+${rnd(1,255)})%256
local kC=(r:byte(8)*(key+7)+${rnd(1,255)})%256
local kD=(r:byte(9)*(key+13)+${rnd(1,255)})%256
local opcBase=r:byte(10)
local body={}
for i=19,#r do
local idx=i-19
local v=r:byte(i)
v=v~(kA*(idx*idx+1))%256
v=v~(kB*(idx+kA+1))%256
v=v~(kC*((idx>>1 or math.floor(idx/2))+kB+2))%256
v=v~(kD*(idx*3+kC+3))%256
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
local dh=raw:byte(pc);local dl=raw:byte(pc+1)
pc=pc+2
local dist=dh*256+dl
local base=#out-dist+1
for j=1,l do out[#out+1]=out[base+j-1]end
else
out[#out+1]=string.char(op)
end
end
return table.concat(out)
end
local _vm3_tape={}
local _vm3_ptr=1
local _vm3_acc=0
local _vm3_mut=${rnd(1,8)}
local function _vm3_step(op)
if op>=64 then
if op>=96 then
if op>=112 then _vm3_acc=(_vm3_acc~${kA})%256
else _vm3_acc=(_vm3_acc*${kB}+${kC})%256 end
else
if op>=80 then _vm3_tape[_vm3_ptr]=_vm3_acc
else _vm3_acc=_vm3_tape[_vm3_ptr]or 0 end
end
else
if op>=32 then
if op>=48 then _vm3_ptr=math.max(1,_vm3_ptr-1)
else _vm3_ptr=_vm3_ptr+1 end
else
if op>=16 then _vm3_acc=_vm3_acc-1
else _vm3_acc=_vm3_acc+1 end
end
end
end
for _vm3_i=1,16 do _vm3_step((_vm3_i*${_vm3mut()})%128)end
`.replace('${_vm3mut()}',String(rnd(7,31)));
}

function _vm3mut(){return rnd(7,31);}

function obfuscate(source,options){
  options=options||{};
  const doSplit=options.split!==false;
  const doDecoy=options.decoy!==false;
  const doMinify=options.minify!==false;
  const doAntiDump=options.antiDump!==false;
  const doStringEnc=options.stringEnc!==false;
  const doConstantEnc=options.constantEnc!==false;
  const doAntiTamper=options.antiTamper!==false;
  const doMacro=options.macro!==false;
  const doNoise=options.controlNoise!==false;
  const doWatermark=options.watermark!==false;
  const doShred=options.shred!==false;
  const doIntegrity=options.integrity!==false;

  let code=String(source);
  let strTable=[];
  if(doStringEnc){const r=encryptAllStrings(code);code=r.code;strTable=r.table;}

  // V14.7 기법: 상수에 혼합진수 리터럴 적용
  if(doConstantEnc){
    code=code.replace(/\b(\d{2,})\b/g,function(m){
      const n=Number(m);
      if(n>10&&n<1e9)return obfuscateNumber(n);
      return m;
    });
  }

  const seed=(Math.random()*0x7fffffff)|0;
  const seed2=(seed*0x9e3779b9+0x7f4a7c15)>>>0;
  const seed3=(seed2*0x6c62272e+0x0000275b)>>>0;

  // 3레이어 패킹
  const packed1=packPayload(code,seed);
  let cur2=String.fromCharCode.apply(null,packed1);
  const packed2=packPayloadL2(cur2,seed2);
  let cur3=String.fromCharCode.apply(null,packed2);
  const packed3=packPayloadL3(cur3,seed3);

  let pA,pB,pC,pD;
  if(doSplit){
    const parts=split4(packed3);
    pA=toLuaEscaped(parts[0]);pB=toLuaEscaped(parts[1]);
    pC=toLuaEscaped(parts[2]);pD=toLuaEscaped(parts[3]);
  } else {
    pA=toLuaEscaped(packed3);pB=pC=pD="";
  }

  const decoy1=doDecoy?makeDecoyBlob(rnd(80,220)):"";
  const decoy2=doDecoy?makeDecoyBlob(rnd(60,180)):"";
  const decoy3=doDecoy?makeDecoyBlob(rnd(40,140)):"";

  const srcBytes=utf8Encode(code);
  const srcSum=adler32(srcBytes);
  const srcRoll=rollHash(srcBytes);
  const srcLen=srcBytes.length;

  // V14.7 기법: 혼합진수로 seed 상수 표현
  const seedHex="0x"+seed.toString(16).toUpperCase();
  const seed2Hex="0x"+seed2.toString(16).toUpperCase();
  const seed3Hex="0x"+seed3.toString(16).toUpperCase();

  const antiTamper=doAntiTamper?`
local M=268435456
local function LA(v,w)v=(772109*v+99839573)%M;v=(943141*v+53826001)%M;v=(28527*v+190023955)%M;local E=542449*v+158955153;v=E%M;v=(470721*v+22251399)%M;v=(505333*v+73248309)%M;return v,w end
local function LB(v,w)v=v-v%2+1;w=(1000009*w+228639731)%M;w=(108657*w+159828783)%M;return v,w end
local function LC(w,E)w=w-w%2+1;E=(101615*E+188904345)%M;E=(499379*E+86154911)%M;return true,w,E end
local function LD(w,E)w=w-w%2+1;E=(143411*E+165109863)%M;E=(734979*E+202578441)%M;return true,w,E end
local function isN(f)if typeof and typeof(f)~="function"then return false end;if debug and debug.getinfo then local i=debug.getinfo(f);if i and i.what=="Lua"then return false end end;if is_cclosure then return is_cclosure(f)end;return true end
local NList={bit32 and bit32.band,bit32 and bit32.bxor,bit32 and bit32.rshift,bit32 and bit32.lshift,bit32 and bit32.bor,buffer and buffer.readu8,buffer and buffer.create,string.byte,string.char,string.sub,string.gsub,string.rep,table.insert,table.concat,pcall,xpcall,type,typeof,rawget,rawset,rawequal,select,pairs,ipairs,next,setmetatable,getmetatable,error,assert,loadstring,coroutine.create,coroutine.resume,coroutine.yield,coroutine.wrap}
local function checkHooks()for i=1,#NList do if NList[i]and not isN(NList[i])then return false end end;return true end
local function checkId()local t={bit32 and bit32.band,rawget,pcall,buffer and buffer.readu8,typeof,rawequal};for i=1,#t do if t[i]and not rawequal(t[i],t[i])then return false end end;return true end
local function checkEnv()if typeof then if typeof(workspace)~="Instance"or typeof(game)~="DataModel"then return false end end;return true end
local function hasHook()return hookfunction~=nil or hookmetamethod~=nil end
local function crash()if task then task.spawn(function()while true do task.wait(9e9)end end)end;if coroutine then pcall(function()local c=coroutine.create(function()while true do end end);coroutine.resume(c)end)end;while true do end end
if not checkHooks()then crash()end
if not checkId()then crash()end
if not checkEnv()then crash()end
if hasHook()then crash()end
local s1,s2=LA(${seedHex}%9999999,(${seedHex}*3)%9999999)
local s3,s4=LB(s1,s2)
local ok1,s5,s6=LC(s4,s3)
if not ok1 then crash()end
local ok2=LD(s5,s6)
if not ok2 then crash()end
local _K=((s1~s3~s5)+${seed&0xff})%256
local _K2=((s2~s4~s6)*13+${(seed>>>8)&0xff})%256
local _K3=((s1+s6)*7+${(seed>>>16)&0xff})%256
local _K4=((s3~s5)*11+${seed2&0xff})%256
local _K5=((s2+s4)*17+${(seed2>>>8)&0xff})%256
local _K6=((s1~s4~s6)*19+${seed3&0xff})%256
`:`local function crash()while true do end end;local _K=${seed&0xff};local _K2=${(seed>>>8)&0xff};local _K3=${(seed>>>16)&0xff};local _K4=${seed2&0xff};local _K5=${(seed2>>>8)&0xff};local _K6=${seed3&0xff}`;

  const macro=doMacro?`
local _MX={}
_MX[1]=function()return checkHooks and checkHooks()or true end
_MX[2]=function()return checkId and checkId()or true end
_MX[3]=function()return _K~=nil and _K2~=nil and _K4~=nil and _K6~=nil end
local function runMX()for _,f in pairs(_MX)do local ok,r=pcall(f);if not ok or r==false then return false end end;return true end
if not runMX()then crash()end
`:"";

  // V14.4.2/V14.6 스타일: 문자열 테이블 디코더
  const strDec=doStringEnc?`
local _ST=${JSON.stringify(strTable).replace(/"/g,'\\"')}
local function _S(id)local e=_ST[id+1];if not e then return""end;local k1,k2,k3,d=e[1],e[2],e[3],e[4];local t={};for i=1,#d do local c=d[i];c=c~(k3+(i-1)*3)%233;c=c~(k2+(i-1)*7)%241;c=c~(k1+(i-1)*13)%251;t[i]=string.char(c)end;return table.concat(t)end
`:"";

  // V15.2 스타일: 중첩 CFF 노이즈
  const noise=doNoise?`
local _n=0;for _i=1,9 do _n=_n+(_i*7)%13 end;if _n<0 or _n>200 then crash()end
local _op=(_K+_K2+_K3+_K4+_K6)%5
if _op==4 and _K>400 then crash()end
local _nv1,_nv2,_nv3=_K~_K4,_K2~_K5,_K3~_K6
if _nv1==_nv2 and _nv2==_nv3 and _nv3~=0 then crash()end
`:"";

  const vm1=buildLayer1VM(seed);
  const vm2=buildLayer2VM(seed2);
  const vm3=buildLayer3VM(seed3);

  // V14.7 기법: 데코이 함수 (루라프 덤퍼 혼란용)
  const decoyFns=doDecoy?`
local function _dx(r,k)
local k1,k2,k3=r:byte(5)or 0,r:byte(6)or 0,r:byte(7)or 0
k1=(k1+k*5)%256;k2=(k2+k*11)%256;k3=(k3+k*19)%256
local t={}
for i=15,#r do
local v=r:byte(i)
v=v~(k3+((i-15)*9))&255
v=v~(k2+((i-15)*5))&255
v=v~(k1+((i-15)*17))&255
t[#t+1]=string.char(v)
end
return table.concat(t)
end
local function _dy(r)local t={}
for i=1,#r do t[i]=string.char((r:byte(i)*3+17)%256)end
return table.concat(t)
end
local function _dz(r,k)local t={}
for i=1,#r do t[i]=string.char((r:byte(i)~(k+(i%13)))&255)end
return table.concat(t)
end
`:"";

  let body="";
  if(doSplit){
    body+=`
local _A="${pA}"
local _B="${pB}"
local _C="${pC}"
local _D="${pD}"
${doDecoy?`local _FA="${decoy1}"\nlocal _FB="${decoy2}"\nlocal _FC="${decoy3}"`:""}
${vm3}
${vm2}
${vm1}
${decoyFns}
${doDecoy?`
local _junk1=_dx(_FA,_K3)
local _junk2=_dy(_FB)
local _junk3=_dz(_FC,_K)
_FA,_FB,_FC=nil,nil,nil
`:""}
local _raw=_A.._B
_A,_B=nil,nil
_raw=_raw.._C
_C=nil
_raw=_raw.._D
_D=nil
local src3=_vm3_unpack(_raw,_K6)
_raw=nil
if not src3 then crash()end
local src2=_vm2_unpack(src3,_K4)
src3=nil
if not src2 then crash()end
local src=_vm1_unpack(src2,_K)
src2=nil
if not src then crash()end
_K,_K2,_K3,_K4,_K5,_K6=0,0,0,0,0,0
`;
  } else {
    body+=`
local _P="${pA}"
${vm3}
${vm2}
${vm1}
${decoyFns}
local src3=_vm3_unpack(_P,_K6)
_P=nil
if not src3 then crash()end
local src2=_vm2_unpack(src3,_K4)
src3=nil
if not src2 then crash()end
local src=_vm1_unpack(src2,_K)
src2=nil
if not src then crash()end
_K,_K2,_K3,_K4,_K5,_K6=0,0,0,0,0,0
`;
  }

  if(doStringEnc){
    body+=`src=src:gsub("_S%%(%%d+)%%)",function(i)return _S(tonumber(i))end)\n`;
  }

  if(doIntegrity){
    body+=`
local function _adler(s)
local a,b=1,0
for i=1,#s do a=(a+s:byte(i))%65521;b=(b+a)%65521 end
return((b*65536)+a)%4294967296
end
local function _roll(s)
local h=2166136261
for i=1,#s do h=bit32 and bit32.bxor(h,s:byte(i))or(h~s:byte(i));h=(h*16777619)%4294967296 end
return h%4294967296
end
if #src~=${srcLen} then crash()end
if _adler(src)~=${srcSum} then crash()end
if _roll(src)~=${srcRoll} then crash()end
`;
  }

  if(doShred){
    body+=`
local function _shred(s)
local n=#s
if n<32 then return s end
local p1=s:sub(1,math.floor(n/4))
local p2=s:sub(math.floor(n/4)+1,math.floor(n/2))
local p3=s:sub(math.floor(n/2)+1,math.floor(n*3/4))
local p4=s:sub(math.floor(n*3/4)+1)
s=nil
local t=p1..p2;p1,p2=nil,nil
t=t..p3;p3=nil
t=t..p4;p4=nil
return t
end
src=_shred(src)
`;
  }

  body+=`
local fn=load(src)
src=string.rep("\\0",#src)
src=nil
if not fn then crash()end
${doDecoy?`_junk1,_junk2,_junk3=nil,nil,nil`:""}
return fn()
`;

  // V15.0 스타일: setmetatable VM 래퍼
  let final=`return(function()${antiTamper}${macro}${strDec}${noise}${body}end)()`;

  if(doAntiDump){
    final=final
      .replace(/loadstring/g,"load")
      .replace(/string\.char/g,"string['\\99\\104\\97\\114']")
      .replace(/string\.byte/g,"string['\\98\\121\\116\\101']")
      .replace(/string\.sub/g,"string['\\115\\117\\98']")
      .replace(/string\.gsub/g,"string['\\103\\115\\117\\98']")
      .replace(/string\.rep/g,"string['\\114\\101\\112']")
      .replace(/table\.concat/g,"table['\\99\\111\\110\\99\\97\\116']")
      .replace(/getinfo/g,"get"+"info")
      .replace(/is_cclosure/g,"is_"+"cclosure")
      .replace(/hookfunction/g,"hook"+"function")
      .replace(/hookmetamethod/g,"hook"+"metamethod")
      .replace(/rawequal/g,"raw"+"equal")
      .replace(/typeof/g,"type"+"of")
      .replace(/getrawmetatable/g,"get"+"rawmetatable");
  }

  if(doMinify){
    final=final
      .replace(/--[^\n]*/g,"")
      .replace(/\s+/g," ")
      .replace(/ ?([{}()\[\],;=<>~+\-*/%|&!]) ?/g,"$1")
      .replace(/;+/g,";")
      .replace(/ ?([{}()\[\],;=<>~+\-*/%|&!]) ?/g,"$1")
      .trim();
  }

  if(doWatermark){final=`--[[pplay v2.0]]`+final;}
  return final;
}

function parseMultipart(buf,boundary){
  const result={fields:{},file:null};
  const marker=Buffer.from("--"+boundary,"ascii");
  const headerSep=Buffer.from("\r\n\r\n","ascii");
  let pos=0;
  while(pos<buf.length){
    const markerAt=buf.indexOf(marker,pos);
    if(markerAt<0)break;
    pos=markerAt+marker.length;
    if(buf[pos]===45&&buf[pos+1]===45)break;
    if(buf[pos]===13&&buf[pos+1]===10)pos+=2;
    const headerAt=buf.indexOf(headerSep,pos);
    if(headerAt<0)break;
    const header=buf.toString("latin1",pos,headerAt);
    const bodyStart=headerAt+headerSep.length;
    const nextMarker=buf.indexOf(marker,bodyStart);
    if(nextMarker<0)break;
    let bodyEnd=nextMarker;
    if(bodyEnd>=2&&buf[bodyEnd-2]===13&&buf[bodyEnd-1]===10)bodyEnd-=2;
    const nameMatch=header.match(/name="([^"\r\n]+)"/i);
    const fileMatch=header.match(/filename="([^"\r\n]*)"/i);
    if(nameMatch&&fileMatch){
      result.file={name:fileMatch[1],data:buf.toString("utf8",bodyStart,bodyEnd)};
    } else if(nameMatch){
      result.fields[nameMatch[1]]=buf.toString("utf8",bodyStart,bodyEnd).trim();
    }
    pos=nextMarker;
  }
  return result;
}

const HTML=`<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>pplay</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,-apple-system,sans-serif;background:#0f0f13;color:#e4e4e7;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}
.card{background:#18181b;border:1px solid #27272a;border-radius:16px;padding:32px;max-width:540px;width:100%;box-shadow:0 8px 32px rgba(0,0,0,.4)}
h1{font-size:1.5rem;margin-bottom:4px;background:linear-gradient(135deg,#a78bfa,#38bdf8);-webkit-background-clip:text;-webkit-text-fill-color:transparent}
.sub{color:#71717a;font-size:.82rem;margin-bottom:20px}
.badge-row{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:20px}
.badge{font-size:.7rem;padding:3px 8px;border-radius:20px;background:#27272a;color:#a78bfa;border:1px solid #3f3f46}
.drop{border:2px dashed #3f3f46;border-radius:12px;padding:36px 20px;text-align:center;cursor:pointer;transition:.2s;margin-bottom:16px}
.drop:hover,.drop.drag{border-color:#a78bfa;background:#1e1b2e}
.drop p{color:#a1a1aa;font-size:.9rem}
.drop strong{color:#e4e4e7}
input[type=file]{display:none}
.opts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:20px;font-size:.8rem;color:#a1a1aa}
.opts label{display:flex;align-items:center;gap:6px;cursor:pointer}
button{width:100%;padding:14px;border:none;border-radius:10px;font-size:1rem;font-weight:600;cursor:pointer;background:linear-gradient(135deg,#7c3aed,#2563eb);color:#fff;transition:.2s}
button:hover{opacity:.9;transform:translateY(-1px)}
button:disabled{opacity:.5;cursor:not-allowed;transform:none}
.status{margin-top:16px;font-size:.85rem;color:#a1a1aa;min-height:1.2em}
.status.ok{color:#4ade80}
.status.err{color:#f87171}
.file-name{margin-top:8px;font-size:.8rem;color:#c4b5fd}
</style>
</head>
<body>
<div class="card">
<h1>pplay</h1>
<p class="sub">3레이어 VM 이중 난독화</p>
<div class="badge-row">
<span class="badge">L1: CFF + LZ VM</span>
<span class="badge">L2: buffer-style VM</span>
<span class="badge">L3: Chaos Opcode VM</span>
<span class="badge">혼합진수 리터럴</span>
<span class="badge">자가변이 opcode</span>
<span class="badge">숫자키 메서드</span>
</div>
<div class="drop" id="drop">
<p><strong>클릭</strong> 또는 파일을 여기로 드래그</p>
<p class="file-name" id="fname"></p>
</div>
<input type="file" id="file" accept=".lua,.txt,.luau">
<div class="opts">
<label><input type="checkbox" id="split" checked> 페이로드 분할</label>
<label><input type="checkbox" id="decoy" checked> 데코이</label>
<label><input type="checkbox" id="integrity" checked> 무결성 검사</label>
<label><input type="checkbox" id="shred" checked> 소스 shred</label>
</div>
<button id="btn">난독화 & 다운로드</button>
<button id="cancel" type="button" style="margin-top:8px;background:#b91c1c" disabled>작업 취소</button>
<button id="reset" type="button" style="margin-top:8px;background:#3f3f46">파일 선택 초기화</button>
<div class="status" id="status"></div>
</div>
<script>
const drop=document.getElementById('drop');
const fileInput=document.getElementById('file');
const fname=document.getElementById('fname');
const btn=document.getElementById('btn');
const status=document.getElementById('status');
const resetBtn=document.getElementById('reset');
const cancelBtn=document.getElementById('cancel');
let selected=null,activeController=null;
const allowedExt=/\.(lua|luau|txt)$/i;
function setStatus(text,kind=''){status.className='status'+(kind?' '+kind:'');status.textContent=text;}
function resetSelection(){if(activeController)activeController.abort();selected=null;fileInput.value='';fname.textContent='';setStatus('선택이 초기화되었습니다');}
resetBtn.onclick=resetSelection;
cancelBtn.onclick=()=>{if(activeController){activeController.abort();setStatus('요청 취소 중...')}};
drop.onclick=()=>fileInput.click();
drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')};
drop.ondragleave=()=>drop.classList.remove('drag');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');if(e.dataTransfer.files[0])setFile(e.dataTransfer.files[0])};
fileInput.onchange=()=>{if(fileInput.files[0])setFile(fileInput.files[0])};
function setFile(f){
const maxBytes=5*1024*1024;
if(!allowedExt.test(f.name)){selected=null;fname.textContent='';setStatus('Lua / Luau / TXT 파일만 선택할 수 있습니다','err');return;}
if(f.size===0){selected=null;fname.textContent='';setStatus('빈 파일은 업로드할 수 없습니다','err');return;}
if(f.size>maxBytes){selected=null;fname.textContent='';setStatus('파일 크기는 5MB 이하만 가능합니다','err');return;}
selected=f;fname.textContent=f.name+' ('+(f.size/1024).toFixed(1)+' KB)';setStatus('파일 선택됨');
}
btn.onclick=async()=>{
if(!selected){setStatus('파일을 선택하세요','err');return;}
btn.disabled=true;resetBtn.disabled=true;cancelBtn.disabled=false;
activeController=new AbortController();
const timer=setTimeout(()=>{if(activeController)activeController.abort();},10000);
setStatus('처리 요청 중...');
const fd=new FormData();
fd.append('file',selected);
fd.append('split',document.getElementById('split').checked?'1':'0');
fd.append('decoy',document.getElementById('decoy').checked?'1':'0');
fd.append('integrity',document.getElementById('integrity').checked?'1':'0');
fd.append('shred',document.getElementById('shred').checked?'1':'0');
try{
const res=await fetch('/obfuscate',{method:'POST',body:fd,signal:activeController.signal});
if(!res.ok){const err=await res.json().catch(()=>({}));throw new Error(err.error||res.statusText)}
const blob=await res.blob();
const url=URL.createObjectURL(blob);
const a=document.createElement('a');
a.href=url;a.download=selected.name.replace(/\.[^.]+$/,'').replace(/[\\\\/:*?"<>|]/g,'_')+'_pplay.lua';a.click();
setTimeout(()=>URL.revokeObjectURL(url),1500);
setStatus('완료! 다운로드가 시작되었습니다','ok');
}catch(e){
if(e.name==='AbortError')setStatus('시간 초과 또는 취소되었습니다','err');
else setStatus('실패: '+(e.message||'알 수 없는 오류'),'err');
}finally{
clearTimeout(timer);
btn.disabled=false;resetBtn.disabled=false;cancelBtn.disabled=true;activeController=null;
}
};
</script>
</body>
</html>`;

const http=require("http");
const PORT=process.env.PORT||3000;

const server=http.createServer(async(req,res)=>{
  const send=(statusCode,data,headers)=>{
    const body=typeof data==="string"?data:JSON.stringify(data);
    res.writeHead(statusCode,Object.assign({
      "Access-Control-Allow-Origin":"*",
      "Access-Control-Allow-Methods":"GET, POST, OPTIONS",
      "Access-Control-Allow-Headers":"Content-Type"
    },headers||{}));
    res.end(body);
  };
  if(req.method==="OPTIONS")return send(204,"");
  if(req.method==="GET"&&(req.url==="/"||req.url==="/index.html"))
    return send(200,HTML,{"Content-Type":"text/html; charset=utf-8"});

  if(req.method==="POST"&&req.url==="/obfuscate"){
    let timedOut=false;
    const reqTimer=setTimeout(()=>{
      timedOut=true;
      try{req.destroy();}catch(_){}
      try{res.writeHead(408,{"Content-Type":"application/json"});res.end(JSON.stringify({error:"처리 시간 초과 (10초)"}));}catch(_){}
    },10000);
    try{
      const MAX_BODY=6*1024*1024;
      const chunks=[];let total=0;
      for await(const c of req){
        total+=c.length;
        if(total>MAX_BODY){req.destroy();clearTimeout(reqTimer);return send(413,{error:"request too large"},{});}
        chunks.push(c);
      }
      if(timedOut)return;
      const buf=Buffer.concat(chunks);
      const ct=req.headers["content-type"]||"";
      let code="";
      const opts={
        split:true,decoy:true,shred:true,integrity:true,minify:true,
        antiTamper:true,antiDump:true,stringEnc:true,constantEnc:true,
        macro:true,controlNoise:true,watermark:true
      };
      if(ct.includes("multipart/form-data")){
        const bm=ct.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
        const boundary=bm?(bm[1]||bm[2].trim()):null;
        if(!boundary||boundary.length>200){clearTimeout(reqTimer);return send(400,{error:"invalid boundary"},{});}
        const parsed=parseMultipart(buf,boundary);
        if(!parsed.file||!parsed.file.data){clearTimeout(reqTimer);return send(400,{error:"file required"},{});}
        code=parsed.file.data;
        if(parsed.fields.split==="0")opts.split=false;
        if(parsed.fields.decoy==="0")opts.decoy=false;
        if(parsed.fields.integrity==="0")opts.integrity=false;
        if(parsed.fields.shred==="0")opts.shred=false;
      } else {
        code=buf.toString("utf8");
      }
      if(!code||code.length<1){clearTimeout(reqTimer);return send(400,{error:"empty"},{});}
      if(Buffer.byteLength(code,"utf8")>5*1024*1024){clearTimeout(reqTimer);return send(413,{error:"파일 크기는 5MB 이하만 가능합니다"},{});}
      const result=obfuscate(code,opts);
      if(timedOut)return;
      clearTimeout(reqTimer);
      res.writeHead(200,{
        "Content-Type":"application/octet-stream",
        "Content-Disposition":'attachment; filename="pplay_obfuscated.lua"',
        "Access-Control-Allow-Origin":"*"
      });
      res.end(result);
    }catch(e){
      clearTimeout(reqTimer);
      if(!timedOut){try{send(500,{error:String(e.message||e)},{});}catch(_){}}
    }
    return;
  }
  send(404,"not found");
});

server.listen(PORT,()=>{console.log("[pplay v2.0] http://localhost:"+PORT);});
