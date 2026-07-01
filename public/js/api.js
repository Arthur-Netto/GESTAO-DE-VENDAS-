/* ============================================================
   ABNTECH GESTÃO — api.js
   Toda comunicação com o servidor (banco de dados) passa por aqui.
   ============================================================ */
const API_BASE = '/api';
const TOKEN_KEY = 'abntech_token';

function getToken(){ return localStorage.getItem(TOKEN_KEY); }
function setToken(t){ if(t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); }

async function apiRequest(method, path, body){
  const headers = { 'Content-Type':'application/json' };
  const token = getToken();
  if(token) headers['Authorization'] = 'Bearer '+token;

  let res;
  try{
    res = await fetch(API_BASE+path, { method, headers, body: body!==undefined ? JSON.stringify(body) : undefined });
  }catch(networkErr){
    showToast('Não foi possível conectar ao servidor. Verifique sua conexão.');
    throw networkErr;
  }

  let data=null;
  const ct = res.headers.get('content-type')||'';
  if(ct.includes('application/json')) data = await res.json().catch(()=>null);

  if(res.status===401){
    setToken(null);
    if(typeof showLoginScreen==='function') showLoginScreen();
    throw new Error((data&&data.error) || 'Sessão expirada. Faça login novamente.');
  }
  if(!res.ok){
    throw new Error((data&&data.error) || 'Erro na requisição.');
  }
  return data;
}
