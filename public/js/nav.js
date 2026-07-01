/* ============================================================
   ABNTECH GESTÃO — nav.js
   Navegação entre views e helpers genéricos de modal
   ============================================================ */
document.querySelectorAll('.sb-link').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.sb-link').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
    document.getElementById('view-'+btn.dataset.view).classList.add('active');
    renderAll();
  });
});

function openModal(id){ document.getElementById(id).classList.add('active'); }
function closeModal(id){ document.getElementById(id).classList.remove('active'); }
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeModal(b.dataset.close)));
document.querySelectorAll('.modal-overlay').forEach(ov=>{
  ov.addEventListener('click',e=>{ if(e.target===ov) ov.classList.remove('active'); });
});

/* fecha modal aberto com tecla ESC */
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    document.querySelectorAll('.modal-overlay.active').forEach(ov=>ov.classList.remove('active'));
  }
});