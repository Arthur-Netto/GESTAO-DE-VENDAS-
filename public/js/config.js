/* ============================================================
   ABNTECH GESTÃO — config.js
   Dados da empresa + backup do banco de dados do servidor
   ============================================================ */
function loadConfigForm(){
  const nomeEl=document.getElementById('cfgNome');
  if(!nomeEl) return;
  nomeEl.value=db.config.nome||'';
  document.getElementById('cfgWhats').value=db.config.whats||'';
  document.getElementById('cfgEndereco').value=db.config.endereco||'';
}

document.getElementById('btnSalvarConfig').addEventListener('click', async ()=>{
  const payload={
    nome:document.getElementById('cfgNome').value.trim()||'ABNTECH Assistência Técnica',
    whats:document.getElementById('cfgWhats').value.trim(),
    endereco:document.getElementById('cfgEndereco').value.trim()
  };
  try{
    await apiRequest('PUT','/config', payload);
    db.config=payload;
    showToast('Dados da empresa salvos.');
  }catch(err){ showToast(err.message); }
});

function downloadFile(filename, content, mime){
  const blob=new Blob([content],{type:mime});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download=filename; document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
}

document.getElementById('btnExportJSON').addEventListener('click', async ()=>{
  try{
    const dump = await apiRequest('GET','/backup/export');
    downloadFile('abntech-backup-'+todayISO()+'.json', JSON.stringify(dump,null,2), 'application/json');
    showToast('Backup exportado. Guarde este arquivo em local seguro (contém senhas criptografadas).');
  }catch(err){ showToast(err.message); }
});

document.getElementById('importJSON').addEventListener('change', e=>{
  const file=e.target.files[0]; if(!file) return;
  if(!confirm('Importar este backup vai SUBSTITUIR todos os dados atuais do servidor. Continuar?')){ e.target.value=''; return; }
  const reader=new FileReader();
  reader.onload=async ev=>{
    try{
      const dump=JSON.parse(ev.target.result);
      await apiRequest('POST','/backup/import', dump);
      showToast('Backup importado com sucesso. Faça login novamente.');
      setToken(null);
      setTimeout(()=>location.reload(), 1200);
    }catch(err){
      showToast('Arquivo inválido: '+err.message);
    }
  };
  reader.readAsText(file);
  e.target.value='';
});

function toCSV(rows, headers){
  const esc=v=>`"${String(v??'').replace(/"/g,'""')}"`;
  return [headers.join(','), ...rows.map(r=>headers.map(h=>esc(r[h])).join(','))].join('\r\n');
}

document.getElementById('btnExportVendasCSV').addEventListener('click',()=>{
  const rows=[];
  db.sales.forEach(s=> s.items.forEach(it=>{
    rows.push({data:s.date, cliente:s.client||'Balcão', item:it.name, qtd:it.qty, valor_unit:it.unitValue, total_item:it.total, pagamento:s.payment, total_venda:s.total});
  }));
  const csv=toCSV(rows, ['data','cliente','item','qtd','valor_unit','total_item','pagamento','total_venda']);
  downloadFile('vendas-'+todayISO()+'.csv', csv, 'text/csv');
});

document.getElementById('btnExportEstoqueCSV').addEventListener('click',()=>{
  const csv=toCSV(db.stock, ['name','category','qty','min','cost','price']);
  downloadFile('estoque-'+todayISO()+'.csv', csv, 'text/csv');
});

document.getElementById('btnResetAll').addEventListener('click', async ()=>{
  if(!confirm('Isso vai apagar TODOS os dados do servidor (banco de dados). Deseja continuar?')) return;
  if(!confirm('Tem certeza mesmo? Essa ação não pode ser desfeita.')) return;
  try{
    await apiRequest('POST','/backup/reset');
    setToken(null);
    showToast('Todos os dados foram apagados.');
    setTimeout(()=>location.reload(), 1000);
  }catch(err){ showToast(err.message); }
});
