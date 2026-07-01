/* ============================================================
   ABNTECH GESTÃO — os.js
   Ordens de serviço (dados vêm/gravam no servidor via API)
   ============================================================ */
function nextOsNumber(){
  const max = db.os.reduce((m,o)=>Math.max(m, parseInt(o.number)||0),0);
  return max+1;
}

document.getElementById('btnNovaOS').addEventListener('click',()=>{
  document.getElementById('osId').value='';
  document.getElementById('osCliente').value='';
  document.getElementById('osTelefone').value='';
  document.getElementById('osAparelho').value='';
  document.getElementById('osProblema').value='';
  document.getElementById('osValor').value='';
  document.getElementById('osTecnico').value='';
  document.getElementById('osPagamento').value='pendente';
  document.getElementById('modalOSTitle').textContent='Nova Ordem de Serviço — #'+nextOsNumber();
  document.getElementById('osStatusWrap').style.display='none';
  document.getElementById('osHistoryWrap').style.display='none';
  document.getElementById('btnExcluirOS').style.display='none';
  document.getElementById('btnImprimirOS').style.display='none';
  openModal('modalOS');
});

document.getElementById('osStatusTrack').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  document.querySelectorAll('#osStatusTrack button').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');
});

document.getElementById('btnSalvarOS').addEventListener('click', async ()=>{
  const cliente=document.getElementById('osCliente').value.trim();
  const aparelho=document.getElementById('osAparelho').value.trim();
  if(!cliente||!aparelho){ showToast('Informe cliente e aparelho.'); return; }
  const id=document.getElementById('osId').value;
  const activeBtn=document.querySelector('#osStatusTrack button.active');

  const payload={
    client:cliente,
    phone:document.getElementById('osTelefone').value.trim(),
    device:aparelho,
    problem:document.getElementById('osProblema').value.trim(),
    value:parseFloat(document.getElementById('osValor').value)||0,
    tech:document.getElementById('osTecnico').value.trim(),
    paymentStatus:document.getElementById('osPagamento').value,
    status: activeBtn ? activeBtn.dataset.status : undefined
  };

  try{
    if(id) await apiRequest('PUT','/os/'+id, payload);
    else await apiRequest('POST','/os', payload);
    await loadAllData();
    closeModal('modalOS'); renderAll();
    showToast('Ordem de serviço salva.');
  }catch(err){ showToast(err.message); }
});

document.getElementById('btnExcluirOS').addEventListener('click', async ()=>{
  const id=document.getElementById('osId').value;
  try{
    await apiRequest('DELETE','/os/'+id);
    await loadAllData();
    closeModal('modalOS'); renderAll();
    showToast('OS excluída.');
  }catch(err){ showToast(err.message); }
});

function openOSDetail(id){
  const o=db.os.find(x=>x.id===id); if(!o) return;
  document.getElementById('osId').value=o.id;
  document.getElementById('osCliente').value=o.client;
  document.getElementById('osTelefone').value=o.phone||'';
  document.getElementById('osAparelho').value=o.device;
  document.getElementById('osProblema').value=o.problem||'';
  document.getElementById('osValor').value=o.value||'';
  document.getElementById('osTecnico').value=o.tech||'';
  document.getElementById('osPagamento').value=o.paymentStatus||'pendente';
  document.getElementById('modalOSTitle').textContent='OS #'+o.number+' — '+o.client;
  document.getElementById('osStatusWrap').style.display='block';
  document.querySelectorAll('#osStatusTrack button').forEach(b=>b.classList.toggle('active',b.dataset.status===o.status));
  document.getElementById('btnExcluirOS').style.display='inline-flex';
  document.getElementById('btnImprimirOS').style.display='inline-flex';
  document.getElementById('btnImprimirOS').onclick=()=>printOS(o.id);

  const hist=document.getElementById('osHistoryList');
  hist.innerHTML=(o.history||[]).slice().reverse().map(h=>`
    <div class="os-history-item"><span class="dot"></span>
      <div><div>${escapeHtml(h.note)}</div><div class="when">${formatDate(h.date)}</div></div>
    </div>`).join('');
  document.getElementById('osHistoryWrap').style.display='block';

  openModal('modalOS');
}

function renderOS(){
  const search=(document.getElementById('osSearch').value||'').toLowerCase();
  const filterStatus=document.getElementById('osFilterStatus').value;
  let list=db.os.filter(o=>{
    const matchSearch = !search || o.client.toLowerCase().includes(search) || o.device.toLowerCase().includes(search) || String(o.number).includes(search);
    const matchStatus = !filterStatus || o.status===filterStatus;
    return matchSearch && matchStatus;
  });
  const tbody=document.getElementById('osTable');
  if(list.length===0){
    tbody.innerHTML='<tr class="empty-row"><td colspan="8"><i class="fa-solid fa-inbox"></i><br>Nenhuma ordem de serviço encontrada.</td></tr>';
    return;
  }
  tbody.innerHTML=list.map(o=>`
    <tr style="cursor:pointer" onclick="openOSDetail('${o.id}')">
      <td>#${o.number}</td>
      <td>${formatDate(o.date)}</td>
      <td>${escapeHtml(o.client)}</td>
      <td>${escapeHtml(o.device)}</td>
      <td><span class="badge ${statusBadge[o.status]}">${statusLabel[o.status]}</span></td>
      <td><span class="badge badge-${o.paymentStatus||'pendente'}">${o.paymentStatus==='pago'?'Pago':'Pendente'}</span></td>
      <td>${brl(o.value)}</td>
      <td onclick="event.stopPropagation()">
        <div class="row-actions">
          <a class="icon-btn" href="https://wa.me/55${(o.phone||'').replace(/\D/g,'')}" target="_blank" title="WhatsApp"><i class="fa-brands fa-whatsapp"></i></a>
        </div>
      </td>
    </tr>`).join('');
}

function printOS(id){
  const o=db.os.find(x=>x.id===id); if(!o) return;
  const cfg=db.config;
  document.getElementById('receiptArea').innerHTML=`
    <div class="receipt-head">
      <h2>${escapeHtml(cfg.nome)}</h2>
      ${cfg.whats?`<div>${escapeHtml(cfg.whats)}</div>`:''}
      ${cfg.endereco?`<div>${escapeHtml(cfg.endereco)}</div>`:''}
      <div style="margin-top:8px;font-weight:700">Ordem de Serviço #${o.number}</div>
    </div>
    <div class="receipt-line"><span>Data</span><span>${formatDate(o.date)}</span></div>
    <div class="receipt-line"><span>Cliente</span><span>${escapeHtml(o.client)}</span></div>
    <div class="receipt-line"><span>Telefone</span><span>${escapeHtml(o.phone||'—')}</span></div>
    <div class="receipt-line"><span>Aparelho</span><span>${escapeHtml(o.device)}</span></div>
    <div class="receipt-line"><span>Problema relatado</span><span>${escapeHtml(o.problem||'—')}</span></div>
    <div class="receipt-line"><span>Técnico</span><span>${escapeHtml(o.tech||'—')}</span></div>
    <div class="receipt-line"><span>Status</span><span>${statusLabel[o.status]}</span></div>
    <div class="receipt-line"><span>Pagamento</span><span>${o.paymentStatus==='pago'?'Pago':'Pendente'}</span></div>
    <div class="receipt-total">Total: ${brl(o.value)}</div>
  `;
  window.print();
}

document.getElementById('osSearch').addEventListener('input',renderOS);
document.getElementById('osFilterStatus').addEventListener('change',renderOS);
