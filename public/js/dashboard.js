/* ============================================================
   ABNTECH GESTÃO — dashboard.js
   ============================================================ */
const statusLabel={wait:'Aguard. diagnóstico',repair:'Em reparo',part:'Aguard. peça',ready:'Pronto p/ retirada',done:'Entregue'};
const statusBadge={wait:'badge-wait',repair:'badge-repair',part:'badge-part',ready:'badge-ready',done:'badge-done'};

function saleTotalOf(s){ return s.total; }

function renderDashboard(){
  const today=todayISO();
  const monthPrefix=today.slice(0,7);
  const todaySales=db.sales.filter(s=>s.date===today).reduce((a,s)=>a+saleTotalOf(s),0);
  const todayOS=db.os.filter(o=>o.date===today && o.status==='done').reduce((a,o)=>a+o.value,0);
  const monthSales=db.sales.filter(s=>s.date.startsWith(monthPrefix)).reduce((a,s)=>a+saleTotalOf(s),0);
  const monthOS=db.os.filter(o=>o.date.startsWith(monthPrefix) && o.status==='done').reduce((a,o)=>a+o.value,0);

  document.getElementById('statFaturamentoHoje').textContent=brl(todaySales+todayOS);
  document.getElementById('statFaturamentoMes').textContent=brl(monthSales+monthOS);
  document.getElementById('statOsAbertas').textContent=db.os.filter(o=>o.status!=='done').length;
  document.getElementById('statEstoqueBaixo').textContent=db.stock.filter(s=>s.qty<=s.min).length;

  document.getElementById('todayLabel').textContent='Hoje, '+new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'});

  const breakdown=document.getElementById('statusBreakdown');
  const counts={wait:0,repair:0,part:0,ready:0,done:0};
  db.os.forEach(o=>counts[o.status]++);
  breakdown.innerHTML=Object.keys(counts).map(k=>`<span class="badge ${statusBadge[k]}">${statusLabel[k]}: ${counts[k]}</span>`).join('');

  // aniversariantes do mês
  const bList=document.getElementById('birthdayList');
  const curMonth=new Date().getMonth();
  const aniversariantes=db.clients.filter(c=>c.birthday && new Date(c.birthday+'T00:00:00').getMonth()===curMonth);
  if(aniversariantes.length===0){
    bList.innerHTML='<span style="color:var(--muted)">Nenhum aniversariante cadastrado este mês.</span>';
  } else {
    bList.innerHTML=aniversariantes.map(c=>{
      const d=new Date(c.birthday+'T00:00:00');
      return `<div style="display:flex;justify-content:space-between"><span>${escapeHtml(c.name)}</span><span style="color:var(--muted);font-family:var(--font-mono);font-size:12px">${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}</span></div>`;
    }).join('');
  }

  const recent=db.os.slice(0,6);
  const tbody=document.getElementById('dashOsTable');
  if(recent.length===0){
    tbody.innerHTML='<tr class="empty-row"><td colspan="5"><i class="fa-solid fa-inbox"></i><br>Nenhuma OS cadastrada ainda. Clique em "Nova OS" para começar.</td></tr>';
  } else {
    tbody.innerHTML=recent.map(o=>`
      <tr style="cursor:pointer" onclick="goToOS('${o.id}')">
        <td>#${o.number}</td><td>${escapeHtml(o.client)}</td><td>${escapeHtml(o.device)}</td>
        <td><span class="badge ${statusBadge[o.status]}">${statusLabel[o.status]}</span></td>
        <td>${brl(o.value)}</td>
      </tr>`).join('');
  }
}

function goToOS(id){
  document.querySelectorAll('.sb-link').forEach(b=>b.classList.toggle('active',b.dataset.view==='os'));
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById('view-os').classList.add('active');
  renderAll();
  openOSDetail(id);
}