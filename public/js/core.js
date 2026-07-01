/* ============================================================
   ABNTECH GESTÃO — core.js
   Cache em memória dos dados carregados do servidor (banco de
   dados real) + helpers gerais de formatação.
   ============================================================ */
let db = {
  users:[], clients:[], os:[], sales:[], stock:[], caixa:[],
  config:{ nome:'ABNTECH Assistência Técnica', whats:'', endereco:'' }
};

/* ---------- helpers gerais ---------- */
function brl(v){ return (v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function todayISO(){ return new Date().toISOString().slice(0,10); }
function formatDate(iso){
  if(!iso) return '—';
  const d=new Date(iso+'T00:00:00');
  return d.toLocaleDateString('pt-BR');
}
function showToast(msg){
  const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show');
  clearTimeout(t._timer); t._timer=setTimeout(()=>t.classList.remove('show'),2600);
}
function escapeHtml(s){
  return String(s||'').replace(/[&<>"']/g, m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

/* ---------- carrega tudo do servidor para a cache local `db` ---------- */
async function loadAllData(){
  const [clients, os, sales, stock, caixa, config, users] = await Promise.all([
    apiRequest('GET','/clients'),
    apiRequest('GET','/os'),
    apiRequest('GET','/sales'),
    apiRequest('GET','/stock'),
    apiRequest('GET','/caixa'),
    apiRequest('GET','/config'),
    apiRequest('GET','/users'),
  ]);
  db.clients=clients; db.os=os; db.sales=sales; db.stock=stock;
  db.caixa=caixa; db.config=config; db.users=users;
}

/* ---------- disparado após qualquer alteração, para redesenhar as telas ---------- */
function renderAll(){
  renderDashboard();
  renderOS();
  renderVendas();
  renderCaixa();
  renderEstoque();
  renderClientes();
  renderUsuarios();
  renderRelatorios();
  refreshSharedLists();
  if(typeof loadConfigForm==='function') loadConfigForm();
}

function refreshSharedLists(){
  const clientesList=document.getElementById('clientesList');
  const clientesListVenda=document.getElementById('clientesListVenda');
  if(clientesList) clientesList.innerHTML=db.clients.map(c=>`<option value="${escapeHtml(c.name)}">`).join('');
  if(clientesListVenda) clientesListVenda.innerHTML=db.clients.map(c=>`<option value="${escapeHtml(c.name)}">`).join('');
  const estoqueList=document.getElementById('estoqueList');
  if(estoqueList) estoqueList.innerHTML=db.stock.map(s=>`<option value="${escapeHtml(s.name)}" data-price="${s.price}">`).join('');
  const catFilter=document.getElementById('estoqueFilterCategoria');
  if(catFilter){
    const cats=[...new Set(db.stock.map(s=>s.category))];
    const current=catFilter.value;
    catFilter.innerHTML='<option value="">Todas categorias</option>'+cats.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    catFilter.value=current;
  }
}
