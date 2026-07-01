/* ============================================================
   ABNTECH GESTÃO — clientes.js
   ============================================================ */
document.getElementById('btnNovoCliente').addEventListener('click',()=>{
  document.getElementById('clienteNome').value='';
  document.getElementById('clienteTelefone').value='';
  document.getElementById('clienteAniversario').value='';
  document.getElementById('clienteObs').value='';
  openModal('modalCliente');
});

document.getElementById('btnSalvarCliente').addEventListener('click', async ()=>{
  const nome=document.getElementById('clienteNome').value.trim();
  if(!nome){ showToast('Informe o nome.'); return; }
  const payload={
    name:nome,
    phone:document.getElementById('clienteTelefone').value.trim(),
    birthday:document.getElementById('clienteAniversario').value,
    obs:document.getElementById('clienteObs').value.trim()
  };
  try{
    await apiRequest('POST','/clients', payload);
    await loadAllData();
    closeModal('modalCliente'); renderAll();
    showToast('Cliente salvo.');
  }catch(err){ showToast(err.message); }
});

async function deleteClient(id){
  try{
    await apiRequest('DELETE','/clients/'+id);
    await loadAllData(); renderAll();
  }catch(err){ showToast(err.message); }
}

function clientTotalGasto(name){
  const vendas=db.sales.filter(s=>s.client && s.client.toLowerCase()===name.toLowerCase()).reduce((a,s)=>a+s.total,0);
  const osPagas=db.os.filter(o=>o.client.toLowerCase()===name.toLowerCase() && o.paymentStatus==='pago').reduce((a,o)=>a+o.value,0);
  return vendas+osPagas;
}

function openClientDetail(id){
  const c=db.clients.find(x=>x.id===id); if(!c) return;
  document.getElementById('clienteDetalheNome').textContent=c.name;
  const osList=db.os.filter(o=>o.client.toLowerCase()===c.name.toLowerCase());
  const salesList=db.sales.filter(s=>s.client && s.client.toLowerCase()===c.name.toLowerCase());
  document.getElementById('cdTotalGasto').textContent=brl(clientTotalGasto(c.name));
  document.getElementById('cdTotalOS').textContent=osList.length;
  document.getElementById('cdTotalVendas').textContent=salesList.length;

  const cdOsList=document.getElementById('cdOsList');
  cdOsList.innerHTML = osList.length ? osList.map(o=>`
    <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--paper-dim)">
      <span>#${o.number} — ${escapeHtml(o.device)} <span class="badge ${statusBadge[o.status]}" style="margin-left:6px">${statusLabel[o.status]}</span></span>
      <span>${brl(o.value)}</span>
    </div>`).join('') : '<div style="color:var(--muted)">Nenhuma OS registrada.</div>';

  const cdVendasList=document.getElementById('cdVendasList');
  cdVendasList.innerHTML = salesList.length ? salesList.map(s=>`
    <div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--paper-dim)">
      <span>${formatDate(s.date)} — ${s.items.map(it=>it.name).join(', ')}</span>
      <span>${brl(s.total)}</span>
    </div>`).join('') : '<div style="color:var(--muted)">Nenhuma venda registrada.</div>';

  openModal('modalClienteDetalhe');
}

function renderClientes(){
  const search=(document.getElementById('clienteSearch').value||'').toLowerCase();
  let list=db.clients.filter(c=>!search || c.name.toLowerCase().includes(search));
  const tbody=document.getElementById('clientesTable');
  if(list.length===0){
    tbody.innerHTML='<tr class="empty-row"><td colspan="5"><i class="fa-solid fa-address-book"></i><br>Nenhum cliente cadastrado.</td></tr>';
    return;
  }
  tbody.innerHTML=list.map(c=>{
    const osCount=db.os.filter(o=>o.client.toLowerCase()===c.name.toLowerCase() && o.status!=='done').length;
    return `<tr>
      <td style="cursor:pointer" onclick="openClientDetail('${c.id}')">${escapeHtml(c.name)}</td>
      <td>${escapeHtml(c.phone||'—')}</td>
      <td>${osCount}</td>
      <td>${brl(clientTotalGasto(c.name))}</td>
      <td><div class="row-actions">
        <a class="icon-btn" href="https://wa.me/55${(c.phone||'').replace(/\D/g,'')}" target="_blank"><i class="fa-brands fa-whatsapp"></i></a>
        <button class="icon-btn" onclick="openClientDetail('${c.id}')"><i class="fa-solid fa-eye"></i></button>
        <button class="icon-btn" onclick="deleteClient('${c.id}')"><i class="fa-solid fa-trash"></i></button>
      </div></td>
    </tr>`;
  }).join('');
}
document.getElementById('clienteSearch').addEventListener('input',renderClientes);
