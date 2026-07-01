/* ============================================================
   ABNTECH GESTÃO — vendas.js
   Vendas com carrinho (múltiplos itens por venda)
   ============================================================ */
let cart = []; // { name, qty, unitValue, total }

document.getElementById('btnNovaVenda').addEventListener('click',()=>{
  cart=[];
  document.getElementById('vendaCliente').value='';
  document.getElementById('vendaItemNome').value='';
  document.getElementById('vendaItemQtd').value=1;
  document.getElementById('vendaItemValor').value='';
  document.getElementById('vendaDesconto').value=0;
  document.getElementById('vendaPagamento').value='Dinheiro';
  renderCart();
  openModal('modalVenda');
});

/* autocompleta valor unitário ao digitar um item do estoque */
document.getElementById('vendaItemNome').addEventListener('input',e=>{
  const item=db.stock.find(s=>s.name.toLowerCase()===e.target.value.trim().toLowerCase());
  if(item){ document.getElementById('vendaItemValor').value=item.price; }
});

document.getElementById('btnAddCartItem').addEventListener('click',()=>{
  const name=document.getElementById('vendaItemNome').value.trim();
  const qty=parseInt(document.getElementById('vendaItemQtd').value)||1;
  const unitValue=parseFloat(document.getElementById('vendaItemValor').value)||0;
  if(!name||unitValue<=0){ showToast('Informe o item e o valor unitário.'); return; }
  cart.push({name, qty, unitValue, total:qty*unitValue});
  document.getElementById('vendaItemNome').value='';
  document.getElementById('vendaItemQtd').value=1;
  document.getElementById('vendaItemValor').value='';
  renderCart();
});

function removeCartItem(idx){ cart.splice(idx,1); renderCart(); }

function renderCart(){
  const wrap=document.getElementById('cartList');
  if(cart.length===0){
    wrap.innerHTML='<div class="cart-list-empty">Nenhum item adicionado ainda.</div>';
  } else {
    wrap.innerHTML=cart.map((it,idx)=>`
      <div class="cart-list-row">
        <span>${it.qty}x ${escapeHtml(it.name)} <span style="color:var(--muted)">(${brl(it.unitValue)} un.)</span></span>
        <span style="display:flex;align-items:center;gap:10px">${brl(it.total)}
          <button class="icon-btn" onclick="removeCartItem(${idx})"><i class="fa-solid fa-trash"></i></button>
        </span>
      </div>`).join('');
  }
  const subtotal=cart.reduce((a,it)=>a+it.total,0);
  const desconto=parseFloat(document.getElementById('vendaDesconto').value)||0;
  document.getElementById('cartTotalLabel').textContent=brl(Math.max(0,subtotal-desconto));
}
document.getElementById('vendaDesconto').addEventListener('input',renderCart);

document.getElementById('btnSalvarVenda').addEventListener('click', async ()=>{
  if(cart.length===0){ showToast('Adicione ao menos um item à venda.'); return; }
  const desconto=parseFloat(document.getElementById('vendaDesconto').value)||0;
  const clientName=document.getElementById('vendaCliente').value.trim();
  const payload={
    client:clientName,
    items:cart.map(it=>({name:it.name, qty:it.qty, unitValue:it.unitValue})),
    discount:desconto,
    payment:document.getElementById('vendaPagamento').value
  };
  try{
    await apiRequest('POST','/sales', payload);
    await loadAllData();
    closeModal('modalVenda'); renderAll();
    showToast('Venda registrada.');
  }catch(err){ showToast(err.message); }
});

function renderVendas(){
  const filterDate=document.getElementById('vendaFilterData').value;
  const filterPag=document.getElementById('vendaFilterPagamento').value;
  let list=db.sales.filter(s=> (!filterDate || s.date===filterDate) && (!filterPag || s.payment===filterPag) );
  const tbody=document.getElementById('vendasTable');
  if(list.length===0){
    tbody.innerHTML='<tr class="empty-row"><td colspan="6"><i class="fa-solid fa-receipt"></i><br>Nenhuma venda registrada ainda.</td></tr>';
  } else {
    tbody.innerHTML=list.map(s=>{
      const itemsLabel=s.items.map(it=>`${it.qty}x ${escapeHtml(it.name)}`).join(', ');
      return `<tr>
        <td>${formatDate(s.date)}</td>
        <td title="${itemsLabel}">${itemsLabel.length>40?itemsLabel.slice(0,40)+'…':itemsLabel}</td>
        <td>${escapeHtml(s.client||'Balcão')}</td>
        <td>${s.payment}</td>
        <td>${brl(s.total)}</td>
        <td><div class="row-actions">
          <button class="icon-btn" onclick="printSale('${s.id}')" title="Imprimir"><i class="fa-solid fa-print"></i></button>
          <button class="icon-btn" onclick="deleteSale('${s.id}')" title="Excluir"><i class="fa-solid fa-trash"></i></button>
        </div></td>
      </tr>`;
    }).join('');
  }
  const today=todayISO();
  const todaySales=db.sales.filter(s=>s.date===today);
  const totalHoje=todaySales.reduce((a,s)=>a+s.total,0);
  document.getElementById('vendaTotalHoje').textContent=brl(totalHoje);
  document.getElementById('vendaQtdHoje').textContent=todaySales.length;
  document.getElementById('vendaTicketMedio').textContent=brl(todaySales.length? totalHoje/todaySales.length : 0);
}

async function deleteSale(id){
  try{
    await apiRequest('DELETE','/sales/'+id);
    await loadAllData(); renderAll();
    showToast('Venda removida.');
  }catch(err){ showToast(err.message); }
}

function printSale(id){
  const s=db.sales.find(x=>x.id===id); if(!s) return;
  const cfg=db.config;
  document.getElementById('receiptArea').innerHTML=`
    <div class="receipt-head">
      <h2>${escapeHtml(cfg.nome)}</h2>
      ${cfg.whats?`<div>${escapeHtml(cfg.whats)}</div>`:''}
      <div style="margin-top:8px;font-weight:700">Comprovante de venda</div>
    </div>
    <div class="receipt-line"><span>Data</span><span>${formatDate(s.date)}</span></div>
    <div class="receipt-line"><span>Cliente</span><span>${escapeHtml(s.client||'Balcão')}</span></div>
    ${s.items.map(it=>`<div class="receipt-line"><span>${it.qty}x ${escapeHtml(it.name)}</span><span>${brl(it.total)}</span></div>`).join('')}
    ${s.discount?`<div class="receipt-line"><span>Desconto</span><span>-${brl(s.discount)}</span></div>`:''}
    <div class="receipt-line"><span>Pagamento</span><span>${s.payment}</span></div>
    <div class="receipt-total">Total: ${brl(s.total)}</div>
  `;
  window.print();
}
document.getElementById('vendaFilterData').addEventListener('change',renderVendas);
document.getElementById('vendaFilterPagamento').addEventListener('change',renderVendas);
document.getElementById('vendaLimparFiltro').addEventListener('click',()=>{
  document.getElementById('vendaFilterData').value='';
  document.getElementById('vendaFilterPagamento').value='';
  renderVendas();
});
