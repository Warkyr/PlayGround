# Zap — mensagens em tempo real

Um mensageiro completo no estilo WhatsApp: contas reais, pedidos de amizade, conversas
1:1, histórico salvo no servidor e entrega de mensagens ao vivo por SSE. Sem frameworks
de front-end e sem dependências externas — só Node.js.

- **Criar conta e entrar** com nome de usuário e senha (hash scrypt).
- **Adicionar amigos** pelo `@nome de usuário`, com pedido e aceite/recusa.
- **Conversar de verdade**: mensagens gravadas em `data/store.json` e enviadas na hora
  para todas as abas e dispositivos conectados.
- **Presença online, “digitando…”, confirmação de leitura**, busca de contatos,
  notificações, tema escuro e layout responsivo.
- **Apagar mensagens para todos**, perfil editável e sessão persistente.

## Rodar

Precisa apenas de Node.js 18+ (testado com Node 24):

```bash
./start.sh
# ou
PORT=3000 node server.js
```

Abra `http://localhost:3000`, crie uma conta e, em outro navegador (ou janela anônima),
crie outra conta para adicionar como amigo e conversar em tempo real.

Os dados ficam em `data/store.json` (ignorado pelo Git). Para começar do zero, pare o
servidor e apague esse arquivo.

### Contas de demonstração

Este servidor já vem com três contas de teste (senha igual para todas):

| Nome de usuário | Senha |
| --- | --- |
| `ana.clara` | `senha123` |
| `bruno` | `senha123` |
| `carla` | `senha123` |

Elas só existem no `data/store.json` local — em uma instalação nova, crie as suas.
Para conversar sozinho, entre com uma conta na janela normal e com outra na janela
anônima: as mensagens aparecem nas duas em tempo real.

> As senhas são protegidas com hash. As mensagens ficam neste servidor — este projeto
> não implementa criptografia de ponta a ponta.

# PlayGround

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Created using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/Warkyr/PlayGround)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/Warkyr/PlayGround)

- 🎮 [Open the project](https://go.ondev.store/Warkyr/PlayGround).
- ✨ [Remix this project](https://go.ondev.store/Warkyr/PlayGround?remix=1).
- 💻 [Explore the source](https://github.com/Warkyr/PlayGround).
- 🛠️ [Check build runs](https://github.com/Warkyr/PlayGround/actions).
- 🐛 [Report an issue](https://github.com/Warkyr/PlayGround/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/Warkyr).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
<!-- omgithub:readme:end -->
