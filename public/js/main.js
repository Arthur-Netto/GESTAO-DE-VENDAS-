/* ============================================================
   ABNTECH GESTÃO — main.js
   Ponto de entrada da aplicação
   ============================================================ */
(async function init(){
  const token = getToken();
  if(token){
    try{
      const me = await apiRequest('GET','/auth/me');
      await enterApp(me.user);
      return;
    }catch(e){
      setToken(null);
    }
  }
  refreshLoginUI();
})();
