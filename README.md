# CLOX Server Core 0.2 — Teste Multiplayer

Atualize o serviço existente substituindo `server.js` e `package.json`, e adicionando `public/test.html`. Faça commit no GitHub e aguarde o Render concluir o deploy.

## Teste com dois celulares
1. Abra `https://SEU-SERVICO.onrender.com/test` no primeiro celular.
2. Toque em **Criar sala e conectar**.
3. Anote o código da sala.
4. Abra o mesmo endereço `/test` no segundo celular.
5. Digite outro nome, informe o código e toque em **Entrar na sala pelo código**.
6. Envie uma mensagem no primeiro aparelho. Ela deve aparecer no registro do segundo.

## Rotas
- `/` e `/test`: página de teste.
- `/health`: estado do servidor.
- `/api/rooms`: lista de salas.
- `POST /api/rooms`: cria sala.
- `/ws?room=CODIGO&name=NOME`: conexão WebSocket.

## Limitações
Salas e conexões ficam na memória e desaparecem quando o processo reinicia. Ainda faltam autenticação, banco persistente, moderação, proteção contra abuso e simulação autoritativa do jogo. Protótipo para testes pequenos, não pronto para produção. Não compartilhe informações pessoais no chat.
