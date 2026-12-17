# Estado de segurança e homologação - Campeonato Profissional V4

Atualizado em 17/12/2026. Registro técnico das verificações realizadas no repositório, no deploy Cloudflare e no projeto Supabase conectado. Este documento não é certificação externa nem substitui teste de produção independente.

## Estado do código, CI e deploy

- A correção de segurança foi integrada à branch `main` pelo PR #1.
- Commit da correção de segurança: `0190c0071ba5681d7fd8471f1679bc261dca8f50`.
- A atualização deste relatório foi integrada pelo PR #3.
- Commit atual da branch `main`: `3b852d43e9969600eb1257a50f4f79c2f53fb68c`.
- A execução GitHub Actions `49947702216` para o commit atual terminou com `success`. Todas as etapas passaram: sintaxe JavaScript, regressão de escaping HTML/XSS, testes de navegador Playwright, validação estática dos cabeçalhos, configuração de assets do Wrangler, dry-run do bundle e varredura de padrões de segredos server-side nos arquivos públicos.
- O check run oficial `Workers Builds: campeonato-profissional-v4` da integração Cloudflare, associado ao mesmo commit `3b852d43e9969600eb1257a50f4f79c2f53fb68c`, terminou com `completed / success` em 17/12/2026 às 01:08 UTC.
- O check run Cloudflare retornou o Worker `campeonato-profissional-v4` e a versão `6082f5e1-e0f4-4ab7-8eb9-5adc8df090e4`. Isso confirma que a integração Cloudflare concluiu o build/deploy para o commit atual; não é apenas o dry-run do Wrangler.
- A validação estática de `_headers` passou. A entrega efetiva dos cabeçalhos HTTP no domínio público ainda não foi inspecionada diretamente.

## Controles e banco verificados

- O projeto Supabase `yiprhfetaimulzqvoukq` está `ACTIVE_HEALTHY`, na região `sa-east-1`, com PostgreSQL `17.11.0.003`.
- A tabela `public.campeonato` existe, tem RLS habilitado e FORCE ROW LEVEL SECURITY.
- A tabela contém a linha `id = 1`, usada pela aplicação. Consulta SQL direta confirmou um registro com dados JSON existentes: quatro times, um jogador e um registro de histórico.
- A política de leitura permite SELECT para `anon` e `authenticated`.
- A política de UPDATE permite somente usuários autenticados cujo e-mail no JWT corresponda à conta administrativa configurada na política. A condição aparece tanto em `USING` quanto em `WITH CHECK`.
- Os grants consultados concedem SELECT a `anon`; SELECT e UPDATE a `authenticated`. Não foi encontrado INSERT ou DELETE concedido a esses papéis.
- Foram identificadas cinco migrações registradas anteriormente para hardening da tabela e da política RLS.
- A chave utilizada no frontend é uma chave publishable (`sb_publishable_...`), não uma chave `service_role` ou secret. A varredura automatizada de segredos server-side nos arquivos públicos passou.
- A interface compara o e-mail da sessão com a conta administrativa antes de exibir controles de edição. Essa comparação é apenas UX; a autorização efetiva permanece no PostgreSQL/RLS.
- O Supabase Security Advisor e `get_issues` reportam uma pendência de segurança: `auth_leaked_password_protection` desabilitado.

## Pendências de homologação

1. **Cabeçalhos HTTP em produção:** confirmar por uma requisição HTTP direta que o domínio publicado entrega `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` e `Content-Security-Policy`. A definição no arquivo e o teste estático passaram, mas isso não prova a resposta HTTP efetivamente entregue.
2. **Regressão funcional autenticada:** ainda requer teste no domínio publicado com uma sessão administrativa real: login, leitura, cadastro/edição, atualização de resultados, arquivamento, importação, exportação e logout. Também testar que uma conta comum/visitante não consegue alterar dados. Nenhuma senha foi solicitada ou utilizada nesta auditoria.
3. **Fluxos de autenticação:** confirmar no ambiente publicado confirmação de e-mail, recuperação de senha e comportamento de sessão/expiração.
4. **Configuração de senha:** a proteção contra senhas vazadas está desabilitada. A documentação oficial informa que esse recurso exige o plano Pro ou superior; o plano Free não inclui. Nenhum upgrade ou custo foi autorizado ou realizado. O estado dos requisitos mínimos de comprimento/complexidade e MFA não foi confirmado nesta auditoria.
5. **Acessibilidade e experiência em dispositivos reais:** o workflow cobre regressões de segurança no navegador, não uma auditoria completa WCAG 2.2 AA nem testes manuais em diferentes tamanhos de tela e navegadores.

## Limites e integridade do processo

- Nesta rodada, o banco foi consultado somente com operações SELECT. Nenhuma tabela, linha, política, conta, configuração ou migração foi alterada.
- Nenhuma migração ou SQL de escrita foi executado.
- O deploy Cloudflare para o commit atual foi confirmado pelo check run oficial de Workers Builds; a leitura direta dos cabeçalhos HTTP não foi possível nesta sessão.
- Os testes automatizados aprovados cobrem os cenários explicitamente descritos no workflow; não equivalem a uma auditoria de penetração independente nem a homologação funcional autenticada.
- Não declarar o sistema 100% homologado enquanto as pendências acima não tiverem evidência de conclusão.
