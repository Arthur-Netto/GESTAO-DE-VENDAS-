<<<<<<< HEAD
# ABNTECH Gestão — versão com banco de dados (multi-usuário)

Essa versão troca o armazenamento local do navegador (`localStorage`) por um
**servidor com banco de dados SQLite de verdade**. Isso significa que:

- Os dados ficam guardados em **um único lugar** (o servidor), não em cada navegador.
- **Vários computadores/celulares podem acessar ao mesmo tempo**, todos vendo e
  editando os mesmos dados (OS, vendas, estoque, clientes, caixa).
- Se o navegador travar ou o computador for formatado, os dados continuam
  seguros no servidor.

## Estrutura do projeto

```
abntech-gestao/
├── package.json
├── server/
│   ├── server.js        → servidor Express + toda a API (rotas /api/...)
│   ├── db.js             → conexão com o SQLite e criação das tabelas
│   └── data/              → criado automaticamente (arquivo abntech.db fica aqui)
└── public/                → frontend (o que roda no navegador)
    ├── index.html
    ├── css/style.css
    └── js/
        ├── api.js          → fala com o servidor (fetch)
        ├── core.js          → cache local dos dados + helpers
        ├── auth.js           → login/logout
        ├── nav.js             → navegação entre telas
        ├── dashboard.js
        ├── os.js
        ├── vendas.js
        ├── caixa.js
        ├── estoque.js
        ├── clientes.js
        ├── relatorios.js
        ├── usuarios.js
        ├── config.js
        └── main.js
```

## Passo a passo — rodando o servidor

Você precisa do **Node.js** instalado (versão 18 ou mais recente).
Baixe em: https://nodejs.org

1. Abra um terminal na pasta `abntech-gestao`.
2. Instale as dependências (só precisa fazer isso uma vez):
   ```
   npm install
   ```
3. Inicie o servidor:
   ```
   npm start
   ```
4. Você verá uma mensagem assim:
   ```
   ABNTECH GESTÃO rodando!
   Neste computador:   http://localhost:3000
   Em outras máquinas: http://<IP-deste-computador>:3000
   ```
5. Abra `http://localhost:3000` no navegador do computador que está rodando o
   servidor. Na primeira vez, ele vai pedir para criar o usuário administrador.

O servidor precisa ficar **ligado** (rodando) para o sistema funcionar — é ele
quem guarda o banco de dados e responde às outras máquinas.

## Acessando de outras máquinas (mesma rede / Wi-Fi)

1. Descubra o **IP local** do computador onde o servidor está rodando:
   - Windows: abra o `cmd` e digite `ipconfig` → veja "Endereço IPv4" (algo como `192.168.0.10`).
   - Mac/Linux: abra o terminal e digite `ifconfig` ou `ip a` → veja o IP da rede local.
2. Em qualquer outro computador ou celular **conectado ao mesmo Wi-Fi/rede**,
   abra o navegador e acesse:
   ```
   http://192.168.0.10:3000
   ```
   (troque pelo IP que você encontrou).
3. Pronto — essa máquina vai ver exatamente os mesmos dados (clientes, OS,
   estoque, vendas) que o computador principal.

Se não conectar, verifique se o firewall do Windows/Mac está bloqueando a
porta 3000 (na primeira vez que rodar `npm start`, o Windows costuma
perguntar se permite o acesso — clique em "Permitir").

## Acessando de qualquer lugar (fora da rede local / pela internet)

Para isso, o servidor precisa estar hospedado em algum lugar acessível pela
internet (não só no seu computador). Algumas opções simples:

- **Um serviço de hospedagem** como Render, Railway ou um VPS (ex: um "droplet" da DigitalOcean).
  Nesses casos, atenção: o SQLite grava num arquivo (`server/data/abntech.db`).
  Se a hospedagem usar disco "temporário" (efêmero), os dados podem se perder
  a cada reinício. Procure um plano com **disco persistente**, ou me avise que
  posso adaptar o projeto para usar PostgreSQL (mais indicado para nuvem).
- **Um computador da própria loja ligado 24h**, com o roteador configurado
  para redirecionar a porta 3000 para esse computador (chamado de "port
  forwarding"), e um serviço de IP fixo/DNS dinâmico (ex: No-IP).

Se quiser, posso te ajudar a configurar qualquer uma dessas opções — é só
avisar qual prefere.

## Segurança

- As senhas dos usuários são armazenadas **criptografadas** (bcrypt), nunca em
  texto puro.
- O login gera um "token" que fica salvo no navegador; ele é enviado em toda
  requisição para provar que o usuário está autenticado.
- Se for expor o servidor na internet, o ideal é colocar um certificado
  HTTPS na frente (por exemplo, usando um serviço como Render/Railway, que já
  fornece isso automaticamente, ou um proxy como o Nginx/Caddy).

## Backup

Na tela **Configurações** você pode:
- **Exportar backup (.json)** — baixa uma cópia completa do banco de dados.
- **Importar backup** — restaura um backup exportado anteriormente
  (substitui todos os dados atuais).
- **Exportar vendas/estoque (.csv)** — para abrir em Excel/Planilhas.
- **Apagar todos os dados** — reseta o sistema por completo (uso avulso).

Mesmo com o banco de dados no servidor, é recomendável exportar um backup
`.json` periodicamente e guardá-lo em outro lugar (pendrive, nuvem), como
segurança extra.

## Múltiplos usuários ao mesmo tempo

Como os dados agora moram no servidor, várias pessoas podem estar logadas ao
mesmo tempo (por exemplo, o técnico no balcão e o administrador no
computador dos fundos), e todas veem as mudanças uma das outras assim que
atualizam a tela.
=======
# GESTAO-DE-VENDAS-
gestao de vendas da minha assistencia tecnica de celular 
>>>>>>> 9892d791fee5addeb385b1aec5fdaae76e03f5ca
