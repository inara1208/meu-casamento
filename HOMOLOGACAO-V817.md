# Meu Casamento V8.17 — primeira homologação

A edição de teste não substitui a V8.16. A base é o commit `72192332f28d4e9d15c69df47ed75265844b1be5`.
O índice, o fluxo de recuperação de senha e os arquivos previamente publicados permanecem inalterados.

## O que mudou

- A V8.16 escrevia o planejamento inteiro em uma linha. Se a versão mudava em outro dispositivo, a gravação retornava sem linha modificada e a interface ficava presa com pendências. A V8.17 compara a última versão conhecida, as alterações locais e a versão atual do servidor. Alterações compatíveis são combinadas; alterações incompatíveis exigem escolha expressa.
- Identidades estáveis distinguem registros; nenhuma migração foi aplicada. O envio continua condicionado à versão no servidor. Se uma requisição falhar, o aplicativo mantém as pendências na aba, tenta novamente e oferece exportação de segurança. A exclusão de foto não deixa uma cópia antiga na capa compartilhada.
- Consultas periódicas enquanto a aba está visível, atualização ao retornar ou reconectar e atualização manual. Atualizações remotas não substituem formulários em preenchimento. O horário indica a última comunicação bem-sucedida.
- Manifesto, ícones e modo independente preparados. Não há service worker nem cache de dados privados; a instalação depende do navegador. O app precisa de rede para abrir e sincronizar.
- A sessão é renovada em memória. Não foram introduzidos tokens, senhas ou novas cópias de dados do casal em armazenamento persistente.

## Testar com dados fictícios, sem tocar no Supabase

Abra **Meu-Casamento-V8.17-Demonstracao.html** em duas abas no mesmo navegador e no mesmo perfil. Entre em uma como `inara@demo.invalid` e na outra como `wigner@demo.invalid`, ambas com senha `casamento-teste`. A demonstração usa armazenamento apenas no navegador, não fala com o Supabase e não sincroniza entre aparelhos.

1. Entre em **Nossa História → Nossa Caminhada**. Inclua uma foto fictícia na primeira aba.
2. Volte para a segunda aba. Aguarde até 7 segundos ou clique em **Perfil → Atualizar do servidor**.
3. Exclua a foto pela segunda aba e confirme. Volte à primeira e aguarde a remoção. Inclua outra e confirme que a primeira não reaparece.
4. Abra o mesmo registro nas duas abas. Para simular concorrência, conclua um formulário antes de concluir o outro. Se os dois mudarem o mesmo campo, escolha a versão no aviso.
5. Para reproduzir a demonstração local a partir do código, rode `python testes-v817/gerar-demonstracao.py` na raiz e abra o HTML gerado.

## Evidência e limitações

`node --test testes-v817/merge.test.cjs`: nove testes do mecanismo de reconciliação.
`node testes-v817/navegador.cjs`: dois contextos Chromium, 390px e 1000px, com API simulada. Cobre inclusão, exclusão, atualização automática, reconexão, edição simultânea do mesmo registro e proteção de formulário. Usa Playwright e Chromium instalados localmente. Defina `CHROMIUM_PATH` se necessário.

A revisão de configuração do Supabase encontrou RLS ativa em todas as tabelas públicas e bucket privado de fotos. As políticas de álbuns/sessões não foram alteradas. Não foram usados registros, fotos, credenciais ou convites reais nos testes. A proteção contra senhas vazadas não está ativa segundo o advisor. Ainda faltam validação com duas contas sintéticas no servidor, recuperação de senha por e-mail, instalação e teste nos aparelhos reais. Não há promessa de recuperação automática de alterações pendentes após fechar a aba; exporte antes de sair ou espere o envio. A exportação contém dados de planejamento e deve ser guardada de forma privada.

Esta é a primeira entrega V8.17, **não** a candidata V9.0. Persistência em nuvem de pastas particulares vazias, comentários de álbum, evolução das demais funções e migração incremental para registros separados ainda precisam de implementação e homologação. Nenhum custo, contratação ou alteração da produção.
