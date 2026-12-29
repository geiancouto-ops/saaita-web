// Static browser RPC adapter. No secrets or student records are persisted here.
(function(){
  'use strict';
  const ROOT='https://geiancouto-ops.github.io';
  const GAS='https://script.google.com/macros/s/AKfycbyzX0QqZWFKsvHW0OyMtbXcS44P2C8xqfU0MJe1Arpk/dev';
  const GAS_ORIGIN='https://n-tde2swpzwkwse3t6rwzhfinlthm4kc5hzjrh42i-0lu-script.googleusercontent.com';
  const METHODS=Object.freeze(['saaSolicitarCodigo','saaEntrar','saaSessao','saaSair','saaPainel','saaCadListar','saaCadSalvar','saaCadTurmasDestino','saaAvalListar','saaAvalItens','saaAvalSalvar','saaCartLista','saaCartModelo','saaCartCriarAplicacao','saaCartAplicacao','saaCartEmitir','saaCartResolver','saaLeituraLista','saaLeituraAplicacao','saaLeituraSalvarManual','saaOmrBiblioteca','saaOmrReceberArquivo','saaOmrSalvarPaginas','saaOmrAmostra','saaTabularGerar','saaTabularSincronizar','saaTabularAuto','saaTabularLista','saaOmrMapas','saaRelatorioResultados']);
  if(location.origin!==ROOT || self!==top) return;
  const channel=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
  const protocol='SAAITA_RPC_V1';
  const pending=new Map();
  let peer=null, frame=null, popup=null, timer=null, waiters=[], failed=false;
  const failure=()=>new Error('Conexão com o servidor indisponível. Atualize a página ou abra a versão original.');
  const setStatus=(s)=>{const status=document.getElementById('api-status');if(status)status.textContent=s;};
  function finishReady(error){
    clearTimeout(timer);timer=null;
    const queue=waiters;waiters=[];
    for(const waiter of queue) error?waiter.reject(error):waiter.resolve();
  }
  function showConnect(){
    const area=document.getElementById('api-status');
    if(!area||document.getElementById('api-connect'))return;
    const btn=document.createElement('button');btn.type='button';btn.id='api-connect';btn.textContent='Conectar ao servidor Google';
    btn.style.cssText='font-size:12px;margin:8px 0;padding:10px;min-height:34px;display:block;width:100%';
    btn.onclick=()=>{if(peer)return;failed=false;if(frame)frame.remove();frame=null;
      const url=new URL(GAS);url.searchParams.set('bridge','1');url.searchParams.set('channel',channel);url.searchParams.set('popup','1');
      popup=window.open(url.href,'saaita-server-'+channel,'popup,width=520,height=400');
      if(!popup){setStatus('Permita a abertura da conexão Google.');return;}
      btn.disabled=true;setStatus('Aguardando a conexão Google. Mantenha a janela aberta.');
      timer=setTimeout(()=>{failed=true;btn.disabled=false;setStatus('A conexão Google não respondeu. Use a versão original.');finishReady(failure());},30000);
      const check=document.getElementById('api-test');
      if(check)waiters.push({resolve:()=>{window.google.script.run.withSuccessHandler(r=>{check.dataset.result=r&&r.ok===false?'rejected':'unexpected';check.textContent=r&&r.ok===false?'Conexão verificada · sessão inválida recusada.':'Resposta inesperada do servidor.'}).withFailureHandler(()=>{}).saaSessao('invalid-test-session');},reject:()=>{}});
    };
    area.after(btn);
  }
  function connect(){
    if(peer)return Promise.resolve();
    if(failed)return Promise.reject(failure());
    return new Promise((resolve,reject)=>{
      waiters.push({resolve,reject});
      if(frame||popup)return;
      const url=new URL(GAS);url.searchParams.set('bridge','1');url.searchParams.set('channel',channel);
      frame=document.createElement('iframe');frame.title='Conexão segura com SAAITA';frame.style.cssText='position:fixed;width:1px;height:1px;overflow:hidden;border:0;bottom:0;left:0;opacity:0;pointer-events:none';frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src=url.href;document.body.append(frame);
      setStatus('Conectando ao servidor…');
      timer=setTimeout(()=>{failed=true;setStatus('Servidor indisponível. Use a versão original ou atualize a página.');finishReady(failure());showConnect();},16000);
    });
  }
  window.addEventListener('message',e=>{
    if(e.data&&e.data.protocol===protocol&&e.data.channel===channel&&e.data.type==='READY'){
      const check=document.getElementById('api-test');if(check)check.dataset.readyOrigin=e.origin;
    }
    if(e.origin!==GAS_ORIGIN || !e.source || e.data===null || typeof e.data!=='object')return;
    const d=e.data;if(d.protocol!==protocol || d.channel!==channel)return;
    if(d.type==='READY' && !peer && (frame||popup) && !failed) {
      // Verify the sender is among the descendant frames of this bridge.
      let valid=false;
      const visit=(w,depth)=>{if(!w||depth>4)return;if(w===e.source){valid=true;return;}try{for(let i=0;i<w.length&&i<20;i++)visit(w.frames[i],depth+1);}catch(_){} };
      if(frame)visit(frame.contentWindow,0);if(popup)visit(popup,0);if(!valid)return;
      peer=e.source;peer.postMessage({protocol,channel,type:'ACK'},GAS_ORIGIN);
      setStatus('');const btn=document.getElementById('api-connect');if(btn)btn.remove();finishReady();return;
    }
    if(e.source!==peer || d.type!=='RESULT' || typeof d.id!=='string')return;
    const item=pending.get(d.id);if(!item)return;
    pending.delete(d.id);clearTimeout(item.timer);
    d.ok===true ? item.ok(d.value) : item.fail(new Error('Não foi possível concluir a operação.'));
  });
  function rpc(method,args,ok,fail){
    connect().then(()=>{
      const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
      let t=setTimeout(()=>{pending.delete(id);fail(failure());},150000);
      pending.set(id,{ok,fail,timer:t});
      try{peer.postMessage({protocol,channel,id,type:'CALL',method,args},GAS_ORIGIN);}
      catch(_){pending.delete(id);clearTimeout(t);fail(failure());}
    },fail);
  }
  function run(ok=()=>{},fail=()=>{}){
    const r=Object.create(null);
    Object.defineProperty(r,'withSuccessHandler',{value:fn=>run(typeof fn==='function'?fn:()=>{},fail)});
    Object.defineProperty(r,'withFailureHandler',{value:fn=>run(ok,typeof fn==='function'?fn:()=>{})});
    for(const name of METHODS)Object.defineProperty(r,name,{value:(...args)=>rpc(name,args,ok,fail)});
    return Object.freeze(r);
  }
  window.google=Object.freeze({script:Object.freeze({run:run()})});
  // Warm the connection in parallel with interface startup; never send data before a call.
  document.addEventListener('DOMContentLoaded',()=>{connect().catch(()=>{});},{once:true});
})();
// Pilot only: verify the backend rejects an invalid, non-user session.
document.addEventListener('DOMContentLoaded',()=>{
  const check=document.getElementById('api-test');
  if(!check||!window.google)return;
  window.google.script.run.withSuccessHandler(r=>{
    check.dataset.result=r&&r.ok===false?'rejected':'unexpected';
    check.textContent=r&&r.ok===false?'Conexão verificada · sessão inválida recusada.':'Resposta inesperada do servidor.';
  }).withFailureHandler(()=>{check.dataset.result='unavailable';check.textContent='Conexão de teste indisponível.';}).saaSessao('invalid-test-session');
},{once:true});
