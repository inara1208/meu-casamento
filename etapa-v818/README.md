# Meu Casamento V8.18 | Pastas privadas

Esta etapa parte da homologação V8.17. A V8.16, o endereço público atual e o banco de produção não são modificados.

- Uma pasta privada pode ser criada sem foto. O nome fica no banco, isolado por conta e casamento.
- Pastas privadas já guardadas neste navegador são importadas ao abrir **Inspirações → Particulares** com a mesma conta e o mesmo casamento. A cópia antiga não é removida. Nenhum id de conta ou dado é transferido para outro projeto automaticamente.
- A outra conta do casal e a área **Compartilhadas** não exibem a pasta privada. As fotos e os álbuns continuam nas estruturas existentes.
- Falha no envio fica explícita; não é mostrado como salvo. Repetir o mesmo nome não duplica a pasta.
- A migração é aditiva e não grava no JSON compartilhado. Autoriza apenas leitura e criação de pastas pelo titular vinculado.

## Executar a verificação local

Na raiz da cópia da V8.17 mais os arquivos desta etapa:

```sh
python etapa-v818/gerar-homologacao.py --destino /tmp/mc818-isolado
MC818_DIR=/tmp/mc818-isolado node etapa-v818/teste-pastas.cjs
```

Dependências do teste: Playwright com Chromium e @electric-sql/pglite 0.3.14. CHROMIUM_PATH e PGLITE_MODULE são opcionais se as dependências já estiverem acessíveis por padrão. O navegador abre a aplicação, e os endpoints sintéticos usam a migração SQL em um PostgreSQL temporário. Não há login ou entrega de e-mail no Supabase hospedado.

## Colocar em homologação hospedada

1. Usar somente um projeto Supabase dedicado a testes, com estrutura base compatível e contas sintéticas. Confirmar o custo zero antes de criar recursos.
2. Aplicar a migração deste ramo apenas ao projeto isolado.
3. Gerar o pacote de homologação com `--api`, `--publica` (chave publicável, nunca administrativa) e `--retorno` (index.html HTTPS da hospedagem isolada). A compilação bloqueia a URL do Supabase principal.
4. Liberar o retorno de autenticação no projeto de teste, validar convite e login nas duas contas, recuperação de senha pelo servidor e instalação nos aparelhos. Não misturar com dados reais nem publicar como versão final sem aprovação.

Nesta etapa não foi aplicado SQL à produção nem criada infraestrutura paga.
