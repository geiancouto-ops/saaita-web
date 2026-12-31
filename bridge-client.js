// Static browser RPC adapter. No secrets or student records are persisted here.
(function(){
  'use strict';
  const ROOTS=Object.freeze(['https://geiancouto-ops.github.io','https://saaita.seducitarema.net']);
  const GAS='https://script.google.com/macros/s/AKfycbxKwgUzup5nU0GsbpKlwXDuRJmUPKQwz5D_rzfMaeCLNnkcOt07wCWxGszwMfWKlzqS-w/exec';
  const GAS_ORIGIN='https://n-tde2swpzwkwse3t6rwzhfinlthm4kc5hzjrh42i-0lu-script.googleusercontent.com';
  const METHODS=Object.freeze(['saaSolicitarCodigo','saaEntrar','saaSessao','saaSair','saaPainel','saaCadListar','saaCadSalvar','saaCadTurmasDestino','saaAvalListar','saaAvalItens','saaAvalSalvar','saaCartLista','saaCartModelo','saaCartHomologar','saaCartCriarAplicacao','saaCartAplicacao','saaCartEmitir','saaCartResolver','saaLeituraLista','saaLeituraAplicacao','saaLeituraSalvarManual','saaOmrReceberArquivo','saaOmrSalvarPaginas','saaOmrAmostra','saaTabularGerar','saaTabularSincronizar','saaTabularAuto','saaTabularLista','saaTabularRede','saaTabularRedeGerar','saaOmrMapas','saaRelatorioResultados','saaPadroesListar','saaPadroesSalvar']);
  if(!ROOTS.includes(location.origin) || self!==top) return;
  const channel=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  const protocol='SAAITA_RPC_V1';
  const pending=new Map();
  let peer=null, frame=null, timer=null, waiters=[], failed=false, sessionEpoch=0;
  const failure=()=>new Error('Não foi possível conectar ao SAAITA. Tente novamente.');
  const setStatus=(s,state='')=>{const status=document.getElementById('api-status');if(status){status.classList.toggle('is-connecting',state==='connecting');status.textContent=s;}};
  function finishReady(error){
    clearTimeout(timer);timer=null;
    const queue=waiters;waiters=[];
    for(const waiter of queue) error?waiter.reject(error):waiter.resolve();
  }
  function showConnect(){
    const area=document.getElementById('api-status');
    if(!area||document.getElementById('api-connect'))return;
    const btn=document.createElement('button');btn.type='button';btn.id='api-connect';btn.textContent='Tentar novamente';
    btn.style.cssText='font-size:12px;margin:8px 0;padding:10px;min-height:34px;display:block;width:100%';
    btn.onclick=()=>{if(peer)return;failed=false;if(frame)frame.remove();frame=null;btn.remove();connect().catch(()=>{});};
    area.after(btn);
  }
  function connect(){
    if(peer)return Promise.resolve();
    if(failed)return Promise.reject(failure());
    return new Promise((resolve,reject)=>{
      waiters.push({resolve,reject});
      if(frame)return;
      const url=new URL(GAS);url.searchParams.set('bridge','1');url.searchParams.set('channel',channel);url.searchParams.set('origin',location.origin);
      frame=document.createElement('iframe');frame.title='Conexão segura com SAAITA';frame.style.cssText='position:fixed;width:1px;height:1px;overflow:hidden;border:0;bottom:0;left:0;opacity:0;pointer-events:none';frame.referrerPolicy='strict-origin-when-cross-origin';
      if('credentialless' in frame)frame.credentialless=true;frame.src=url.href;document.body.append(frame);
      setStatus('Preparando acesso…','connecting');
      timer=setTimeout(()=>{failed=true;setStatus('Não foi possível conectar. Verifique sua internet e tente novamente.');finishReady(failure());showConnect();},20000);
    });
  }
  window.addEventListener('message',e=>{
    if(e.origin!==GAS_ORIGIN || !e.source || e.data===null || typeof e.data!=='object')return;
    const d=e.data;if(d.protocol!==protocol || d.channel!==channel)return;
    if(d.type==='READY' && !peer && frame && !failed) {
      // Verify the sender is among the descendant frames of this bridge.
      let valid=false;
      const visit=(w,depth)=>{if(!w||depth>4)return;if(w===e.source){valid=true;return;}try{for(let i=0;i<w.length&&i<20;i++)visit(w.frames[i],depth+1);}catch(_){} };
      if(frame)visit(frame.contentWindow,0);if(!valid)return;
      peer=e.source;peer.postMessage({protocol,channel,type:'ACK'},GAS_ORIGIN);
      setStatus('');const btn=document.getElementById('api-connect');if(btn)btn.remove();finishReady();return;
    }
    if(e.source!==peer || d.type!=='RESULT' || typeof d.id!=='string')return;
    const item=pending.get(d.id);if(!item)return;
    pending.delete(d.id);clearTimeout(item.timer);
    d.ok===true ? item.ok(d.value) : item.fail(new Error('Não foi possível concluir a operação.'));
  });
  function rpc(method,args,ok,fail){
    const epoch=sessionEpoch, onFailure=e=>{if(epoch===sessionEpoch)fail(e);};
    connect().then(()=>{
      if(epoch!==sessionEpoch)return;
      const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
      let t=setTimeout(()=>{pending.delete(id);fail(failure());},method==='saaPadroesListar'?14000:method==='saaTabularRedeGerar'?360000:150000);
      pending.set(id,{ok,fail,timer:t});
      try{peer.postMessage({protocol,channel,id,type:'CALL',method,args},GAS_ORIGIN);}
      catch(_){pending.delete(id);clearTimeout(t);fail(failure());}
    },onFailure);
  }
  function run(ok=()=>{},fail=()=>{}){
    const r=Object.create(null);
    Object.defineProperty(r,'withSuccessHandler',{value:fn=>run(typeof fn==='function'?fn:()=>{},fail)});
    Object.defineProperty(r,'withFailureHandler',{value:fn=>run(ok,typeof fn==='function'?fn:()=>{})});
    for(const name of METHODS)Object.defineProperty(r,name,{value:(...args)=>rpc(name,args,ok,fail)});
    return Object.freeze(r);
  }
  // Reset the browser session immediately. Never replay or cancel a server-side
  // mutation already sent; just discard old session callbacks locally.
  window.SaaBridgeInvalidate=()=>{
    sessionEpoch++;
    for(const item of pending.values())clearTimeout(item.timer);
    pending.clear();
  };
  // Recreate the inactive iframe after printing or on a safe, user-requested retry.
  // Never interrupt a pending write or resend a mutation automatically.
  window.SaaBridgeRefresh=()=>{
    if(pending.size||waiters.length&&!failed)return connect();
    clearTimeout(timer);timer=null;peer=null;failed=false;
    if(frame)frame.remove();frame=null;
    const btn=document.getElementById('api-connect');if(btn)btn.remove();
    return connect();
  };
  window.google=Object.freeze({script:Object.freeze({run:run()})});
  // Warm the connection in parallel with interface startup; never send data before a call.
  document.addEventListener('DOMContentLoaded',()=>{connect().catch(()=>{});},{once:true});
})();
