/* ============================================================
   ABNTECH GESTÃO — relatorios.js
   Gráficos com Chart.js
   ============================================================ */
let chartFaturamento=null, chartOsStatus=null;

function renderRelatorios(){
  const view=document.getElementById('view-relatorios');
  if(!view.classList.contains('active')) return; // só recalcula quando a tela está visível
  renderChartFaturamento();
  renderChartOsStatus();
  renderTopProducts();
}

function renderChartFaturamento(){
  const days=[];
  for(let i=13;i>=0;i--){
    const d=new Date(); d.setDate(d.getDate()-i);
    days.push(d.toISOString().slice(0,10));
  }
  const values=days.map(day=>{
    const vendas=db.sales.filter(s=>s.date===day).reduce((a,s)=>a+s.total,0);
    const os=db.os.filter(o=>o.date===day && o.status==='done').reduce((a,o)=>a+o.value,0);
    return +(vendas+os).toFixed(2);
  });
  const labels=days.map(d=>{ const dt=new Date(d+'T00:00:00'); return dt.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}); });

  const ctx=document.getElementById('chartFaturamento');
  if(!ctx) return;
  if(chartFaturamento) chartFaturamento.destroy();
  chartFaturamento=new Chart(ctx,{
    type:'line',
    data:{ labels, datasets:[{ label:'Faturamento', data:values, borderColor:'#FF7A1A', backgroundColor:'rgba(255,122,26,.12)', fill:true, tension:.3, pointRadius:3 }] },
    options:{ responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:c=>brl(c.parsed.y) } } },
      scales:{ y:{ ticks:{ callback:v=>brl(v) } } }
    }
  });
}

function renderChartOsStatus(){
  const counts={wait:0,repair:0,part:0,ready:0,done:0};
  db.os.forEach(o=>counts[o.status]++);
  const ctx=document.getElementById('chartOsStatus');
  if(!ctx) return;
  if(chartOsStatus) chartOsStatus.destroy();
  chartOsStatus=new Chart(ctx,{
    type:'doughnut',
    data:{
      labels:Object.keys(counts).map(k=>statusLabel[k]),
      datasets:[{ data:Object.values(counts), backgroundColor:['#7C8590','#FF7A1A','#E5484D','#1FAE6B','#0B0E11'] }]
    },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'bottom', labels:{boxWidth:10,font:{size:11}} } } }
  });
}

function renderTopProducts(){
  const totals={};
  db.sales.forEach(s=> s.items.forEach(it=>{ totals[it.name]=(totals[it.name]||0)+it.qty; }) );
  const top=Object.entries(totals).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const wrap=document.getElementById('topProductsList');
  if(top.length===0){
    wrap.innerHTML='<div style="color:var(--muted);font-size:13px">Nenhuma venda registrada ainda.</div>';
    return;
  }
  const max=top[0][1];
  wrap.innerHTML=top.map((t,i)=>`
    <div class="tp-row">
      <span class="tp-rank">${i+1}.</span>
      <span class="tp-name">${escapeHtml(t[0])}</span>
      <span class="tp-bar"><span style="width:${(t[1]/max*100).toFixed(0)}%"></span></span>
      <span class="tp-val">${t[1]} un.</span>
    </div>`).join('');
}