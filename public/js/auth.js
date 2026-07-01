/* ============================================================
   ABNTECH GESTÃO — auth.js
   Login / criação do primeiro usuário / logout — via API
   ============================================================ */
const loginScreen=document.getElementById('loginScreen');
const appEl=document.getElementById('app');
const loginFields=document.getElementById('loginFields');
const setupFields=document.getElementById('setupFields');
const loginUserSel=document.getElementById('loginUser');
const loginSwitchWrap=document.getElementById('loginSwitchWrap');

function showLoginScreen(){
  appEl.classList.remove('active');
  loginScreen.style.display='flex';
  refreshLoginUI();
}

async function refreshLoginUI(){
  const err=document.getElementById('loginError');
  try{
    const users = await apiRequest('GET','/auth/users');
    err.style.display='none';
    if(users.length===0){
      loginFields.style.display='none';
      setupFields.style.display='block';
      loginSwitchWrap.style.display='none';
    } else {
      loginFields.style.display='block';
      setupFields.style.display='none';
      loginSwitchWrap.style.display='block';
      loginUserSel.innerHTML = users.map(u=>`<option value="${u.id}">${escapeHtml(u.name)}</option>`).join('');
    }
  }catch(e){
    err.textContent='Não foi possível conectar ao servidor. Verifique se ele está ligado.';
    err.style.display='block';
  }
}

document.getElementById('toSetup').addEventListener('click',()=>{
  loginFields.style.display='none'; setupFields.style.display='block';
});

document.getElementById('btnSetup').addEventListener('click', async ()=>{
  const name=document.getElementById('setupName').value.trim();
  const pass=document.getElementById('setupPass').value;
  if(!name||!pass){ showToast('Preencha nome e senha.'); return; }
  try{
    const result = await apiRequest('POST','/auth/setup',{name,pass});
    setToken(result.token);
    await enterApp(result.user);
  }catch(err){ showToast(err.message); }
});

document.getElementById('btnLogin').addEventListener('click', async ()=>{
  const userId=loginUserSel.value;
  const pass=document.getElementById('loginPass').value;
  const err=document.getElementById('loginError');
  try{
    const result = await apiRequest('POST','/auth/login',{userId,pass});
    err.style.display='none';
    setToken(result.token);
    await enterApp(result.user);
  }catch(e){
    err.textContent=e.message||'Senha incorreta.';
    err.style.display='block';
  }
});

document.getElementById('btnLogout').addEventListener('click', async ()=>{
  try{ await apiRequest('POST','/auth/logout'); }catch(e){ /* ignora falha de rede ao sair */ }
  setToken(null);
  document.getElementById('loginPass').value='';
  showLoginScreen();
});

async function enterApp(user){
  loginScreen.style.display='none';
  appEl.classList.add('active');
  if(user){
    document.getElementById('sbUserName').textContent=user.name;
    const roleLabels={admin:'Administrador',tecnico:'Técnico',vendedor:'Vendedor'};
    document.getElementById('sbUserRole').textContent=roleLabels[user.role]||user.role;
  }
  try{
    await loadAllData();
    renderAll();
  }catch(e){
    showToast('Erro ao carregar dados do servidor.');
  }
}
