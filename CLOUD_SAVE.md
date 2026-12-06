# Save na nuvem com Google Drive

O jogo pode guardar o progresso no Google Drive do próprio jogador, sem backend.
O save continua funcionando em `localStorage`; a nuvem é opcional e sincroniza
quando o jogador conecta a conta.

- Arquivo criado no Drive: `sabor-e-cia-save.json`
- Pasta: `appDataFolder` (área privada do app; não aparece no Drive normal)
- Escopos: `drive.appdata`, `openid`, `email`, `profile`
- Nenhum segredo fica no repositório: o **OAuth Client ID** é público.

## 1. Criar o OAuth Client ID

1. Abra o [Google Cloud Console](https://console.cloud.google.com/) e crie (ou
   selecione) um projeto.
2. Em **APIs e serviços → Biblioteca**, ative a **Google Drive API**.
3. Em **APIs e serviços → Tela de consentimento OAuth**:
   - Tipo de usuário: **Externo** (para qualquer conta Google).
   - Preencha nome do app, e-mail de suporte e e-mail do desenvolvedor.
   - Em **Escopos**, adicione `https://www.googleapis.com/auth/drive.appdata`.
   - Em **Usuários de teste**, adicione as contas que vão testar enquanto o app
     estiver em modo de teste.
4. Em **APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth**:
   - Tipo de aplicativo: **Aplicativo da Web**.
   - **Origens JavaScript autorizadas** (adicione todas que você usa):
     - `https://go.ondev.store`
     - `http://localhost:3002`
     - `http://localhost:8099`
     - `http://127.0.0.1:8099`
   - Não é necessário preencher "URIs de redirecionamento" para este fluxo.
5. Copie o **Client ID** (algo como `1234567890-abc.apps.googleusercontent.com`).

## 2. Configurar no jogo

Abra `js/config.js` e preencha:

```js
const GOOGLE_CLIENT_ID = 'SEU_CLIENT_ID.apps.googleusercontent.com';
```

Alternativa sem editar o arquivo: defina antes de carregar `js/game.js`:

```html
<script>window.SABOR_CLOUD_CLIENT_ID = 'SEU_CLIENT_ID.apps.googleusercontent.com';</script>
```

Depois disso, abra o jogo → **Definições (⚙️) → Salvar na nuvem → Conectar Google**.

## 3. Como a sincronização se comporta

- **Primeira conexão**: o jogo compara `savedAt` do save local com o da nuvem.
  - Só existe um dos dois → ele é usado.
  - A nuvem é mais nova → aparece a escolha "Usar o save da nuvem" ou
    "Manter o save local".
  - O local é mais novo/igual → o local é enviado.
- **Depois de conectado**: o autosave local também envia para o Drive com um
  pequeno atraso (debounce de ~6 s). Dá para desligar em "Salvar
  automaticamente".
- **Botões manuais**: "Enviar agora" e "Baixar da nuvem".
- **Apagar progresso**: também apaga o arquivo da nuvem quando conectado. Se
  estiver offline, a exclusão é feita na próxima conexão.
- **Desconectar**: só encerra a sessão; o save local permanece.

## Limitações importantes

- O login usa o fluxo de token do Google Identity Services. O token fica **em
  memória** e dura cerca de 1 hora; ao recarregar a página, o jogador precisa
  clicar em **Conectar Google** de novo. Não há refresh token no navegador sem
  backend.
- O jogo precisa ser aberto **diretamente** (não dentro de um iframe de
  preview), porque o popup de login do Google pode ser bloqueado em iframes.
- A origem exata da página precisa estar nas **Origens JavaScript autorizadas**.
  `http://localhost` e `http://127.0.0.1` são origens diferentes.
- Enquanto o app estiver em **modo de teste** no Google Cloud, só os usuários
  de teste conseguem entrar. Para abrir ao público, publique o app; o escopo
  `drive.appdata` é sensível e pode passar por verificação do Google.
- Se o Client ID estiver vazio, o painel mostra "Nuvem não configurada" e o
  jogo continua 100% local.

## Onde está o código

- `js/cloud.js`: login, chamadas ao Drive, conflito e autosave.
- `js/game.js`: painel de definições, aplicação do save baixado e gancho no
  `writeSave()`.
- `js/config.js`: `GOOGLE_CLIENT_ID`.
- `index.html`: interface do painel "Salvar na nuvem".
