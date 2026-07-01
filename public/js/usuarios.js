/* ============================================================
   ABNTECH GESTÃO — usuarios.js
   ============================================================ */
document.getElementById('btnNovoUsuario').addEventListener('click',()=>{
  document.getElementById('usuarioNome').value='';
  document.getElementById('usuarioSenha').value='';
  document.getElementById('usuarioFuncao').value='tecnico';
  openModal('modalUsuario');
});

document.getElementById('btnSalvarUsuario').addEventListener('click', async ()=>{
  const nome=document.getElementById('usuarioNome').value.trim();
  const senha=document.getElementById('usuarioSenha').value;
  if(!nome||!senha){ showToast('Preencha nome e senha.'); return; }
  try{
    await apiRequest('POST','/users', { name:nome, pass:senha, role:document.getElementById('usuarioFuncao').value });
    await loadAllData();
    closeModal('modalUsuario'); renderAll();
    showToast('Usuário criado.');
  }catch(err){ showToast(err.message); }
});

async function deleteUser(id){
  try{
    await apiRequest('DELETE','/users/'+id);
    await loadAllData(); renderAll();
  }catch(err){ showToast(err.message); }
}

function renderUsuarios(){
  const tbody=document.getElementById('usuariosTable');
  const roleLabels={admin:'Administrador',tecnico:'Técnico',vendedor:'Vendedor'};
  tbody.innerHTML=db.users.map(u=>`
    <tr><td>${escapeHtml(u.name)}</td><td>${roleLabels[u.role]||u.role}</td>
    <td><div class="row-actions"><button class="icon-btn" onclick="deleteUser('${u.id}')"><i class="fa-solid fa-trash"></i></button></div></td></tr>
  `).join('');
}
