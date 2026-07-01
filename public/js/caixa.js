/* ============================================================
   ABNTECH GESTÃO — caixa.js
   Fluxo de caixa: soma vendas + OS pagas + lançamentos manuais
   ============================================================ */
document.getElementById('btnNovoCaixa').addEventListener('click',()=>{
  document.getElementById('caixaTipo').value='saida';
  document.getElementById('caixaDesc').value='';
  document.getElementById('caixaValor').value='';
  openModal('modalCaixa');
});

document.getElementById('btnSalvarCaixa').addEventListener('click', async ()=>{
  const desc=document.getElementById('caixaDesc').value.trim();
  const valor=parseFloat(document.getElementById('caixaValor').value)||0;
  if(!desc||valor<=0){ showToast('Informe a descrição e o valor.'); return; }
  try{
    await apiRequest('POST','/caixa', { type:document.getElementById('caixaTipo').value, desc, value:valor });
    await loadAllData();
    closeModal('modalCaixa'); renderAll();
    showToast('Lançamento registrado.');
  }catch(err){ showToast(err.message); }
});

async function deleteCaixa(id){
  try{
    await apiRequest('DELETE','/caixa/'+id);
    await loadAllData(); renderAll();
  }catch(err){ showToast(err.message); }
}

/* junta vendas + OS entregues/pagas + lançamentos manuais num único extrato */
function getCaixaMovimentos(filterDate){
  const movs=[];
  db.sales.forEach(s=>{
    if(filterDate && s.date!==filterDate) return;
    movs.push({id:'venda-'+s.id, date:s.date, type:'entrada', desc:'Venda ('+s.items.length+' item(ns))', value:s.total, source:'venda'});
  });
  db.os.forEach(o=>{
    if(o.paymentStatus!=='pago') return;
    if(filterDate && o.date!==filterDate) return;
    movs.push({id:'os-'+o.id, date:o.date, type:'entrada', desc:'OS #'+o.number+' — '+o.client, value:o.value, source:'os'});
  });
  db.caixa.forEach(c=>{
    if(filterDate && c.date!==filterDate) return;
    movs.push({id:c.id, date:c.date, type:c.type, desc:c.desc, value:c.value, source:'manual'});
  });
  return movs.sort((a,b)=> a.date<b.date?1:-1 );
}

function renderCaixa(){
  const filterDate=document.getElementById('caixaFilterData').value;
  const movs=getCaixaMovimentos(filterDate);
  const tbody=document.getElementById('caixaTable');
  if(movs.length===0){
    tbody.innerHTML='<tr class="empty-row"><td colspan="5"><i class="fa-solid fa-vault"></i><br>Nenhum lançamento no período.</td></tr>';
  } else {
    tbody.innerHTML=movs.map(m=>`
      <tr>
        <td>${formatDate(m.date)}</td>
        <td><span class="badge badge-${m.type}">${m.type==='entrada'?'Entrada':'Saída'}</span></td>
        <td>${escapeHtml(m.desc)}</td>
        <td>${m.type==='entrada'?'':'-'}${brl(m.value)}</td>
        <td>${m.source==='manual'?`<div class="row-actions"><button class="icon-btn" onclick="deleteCaixa('${m.id}')"><i class="fa-solid fa-trash"></i></button></div>`:''}</td>
      </tr>`).join('');
  }
  const entradas=movs.filter(m=>m.type==='entrada').reduce((a,m)=>a+m.value,0);
  const saidas=movs.filter(m=>m.type==='saida').reduce((a,m)=>a+m.value,0);
  document.getElementById('caixaEntradas').textContent=brl(entradas);
  document.getElementById('caixaSaidas').textContent=brl(saidas);
  document.getElementById('caixaSaldo').textContent=brl(entradas-saidas);
}
document.getElementById('caixaFilterData').addEventListener('change',renderCaixa);
document.getElementById('caixaLimparFiltro').addEventListener('click',()=>{
  document.getElementById('caixaFilterData').value=''; renderCaixa();
});
