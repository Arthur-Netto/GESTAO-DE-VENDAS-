/* ============================================================
   ABNTECH GESTÃO — estoque.js
   ============================================================ */
document.getElementById('btnNovoItem').addEventListener('click',()=>{
  document.getElementById('estoqueId').value='';
  document.getElementById('estoqueNome').value='';
  document.getElementById('estoqueCategoria').value='Capinhas';
  document.getElementById('estoqueQtd').value=0;
  document.getElementById('estoqueMin').value=2;
  document.getElementById('estoqueCusto').value='';
  document.getElementById('estoquePreco').value='';
  document.getElementById('modalEstoqueTitle').textContent='Novo item de estoque';
  document.getElementById('btnExcluirEstoque').style.display='none';
  openModal('modalEstoque');
});

document.getElementById('btnSalvarEstoque').addEventListener('click', async ()=>{
  const nome=document.getElementById('estoqueNome').value.trim();
  if(!nome){ showToast('Informe o nome do item.'); return; }
  const id=document.getElementById('estoqueId').value;
  const payload={
    name:nome, category:document.getElementById('estoqueCategoria').value,
    qty:parseInt(document.getElementById('estoqueQtd').value)||0,
    min:parseInt(document.getElementById('estoqueMin').value)||0,
    cost:parseFloat(document.getElementById('estoqueCusto').value)||0,
    price:parseFloat(document.getElementById('estoquePreco').value)||0
  };
  try{
    if(id) await apiRequest('PUT','/stock/'+id, payload);
    else await apiRequest('POST','/stock', payload);
    await loadAllData();
    closeModal('modalEstoque'); renderAll();
    showToast('Item salvo.');
  }catch(err){ showToast(err.message); }
});

document.getElementById('btnExcluirEstoque').addEventListener('click', async ()=>{
  const id=document.getElementById('estoqueId').value;
  try{
    await apiRequest('DELETE','/stock/'+id);
    await loadAllData();
    closeModal('modalEstoque'); renderAll();
    showToast('Item excluído.');
  }catch(err){ showToast(err.message); }
});

function editStock(id){
  const s=db.stock.find(x=>x.id===id); if(!s) return;
  document.getElementById('estoqueId').value=s.id;
  document.getElementById('estoqueNome').value=s.name;
  document.getElementById('estoqueCategoria').value=s.category;
  document.getElementById('estoqueQtd').value=s.qty;
  document.getElementById('estoqueMin').value=s.min;
  document.getElementById('estoqueCusto').value=s.cost;
  document.getElementById('estoquePreco').value=s.price;
  document.getElementById('modalEstoqueTitle').textContent='Editar item';
  document.getElementById('btnExcluirEstoque').style.display='inline-flex';
  openModal('modalEstoque');
}

function renderEstoque(){
  const search=(document.getElementById('estoqueSearch').value||'').toLowerCase();
  const cat=document.getElementById('estoqueFilterCategoria').value;
  const soBaixo=document.getElementById('estoqueSoBaixo').checked;
  let list=db.stock.filter(s=>
    (!search || s.name.toLowerCase().includes(search)) &&
    (!cat || s.category===cat) &&
    (!soBaixo || s.qty<=s.min)
  );
  const tbody=document.getElementById('estoqueTable');
  if(list.length===0){
    tbody.innerHTML='<tr class="empty-row"><td colspan="8"><i class="fa-solid fa-box-open"></i><br>Nenhum item no estoque.</td></tr>';
    return;
  }
  tbody.innerHTML=list.map(s=>{
    const margem = s.price>0 ? (((s.price-s.cost)/s.price)*100) : 0;
    return `<tr>
      <td style="cursor:pointer" onclick="editStock('${s.id}')">${escapeHtml(s.name)}</td>
      <td>${escapeHtml(s.category)}</td>
      <td class="${s.qty<=s.min?'low-stock':''}">${s.qty}${s.qty<=s.min?' <i class="fa-solid fa-triangle-exclamation"></i>':''}</td>
      <td>${s.min}</td>
      <td>${brl(s.cost)}</td>
      <td>${brl(s.price)}</td>
      <td>${margem.toFixed(0)}%</td>
      <td><div class="row-actions"><button class="icon-btn" onclick="editStock('${s.id}')"><i class="fa-solid fa-pen"></i></button></div></td>
    </tr>`;
  }).join('');
}
document.getElementById('estoqueSearch').addEventListener('input',renderEstoque);
document.getElementById('estoqueFilterCategoria').addEventListener('change',renderEstoque);
document.getElementById('estoqueSoBaixo').addEventListener('change',renderEstoque);
