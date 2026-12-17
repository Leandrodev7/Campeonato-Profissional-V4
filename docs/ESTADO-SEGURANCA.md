# Estado de segurança - Campeonato Profissional V4

Atualizado em 16/12/2026. Registro técnico das verificações realizadas no repositório e no projeto Supabase conectado. Este documento não é certificação externa nem substitui teste de produção.

## Estado do código e integração

- A correção de segurança foi integrada à branch `main` pelo PR #1.
- Commit integrado: `0190c0071ba5681d7fd8471f1679bc261dca8f50`.
- A execução GitHub Actions de evento `push` para esse commit terminou com sucesso.
- O job `static-security-checks` concluiu todas as etapas: sintaxe JavaScript, regressão de escaping HTML/XSS, testes de navegador Playwright, validação estática dos cabeçalhos, configuração de assets do Wrangler, dry-run do bundle e varredura de padrões de segredos server-side nos arquivos públicos.
- O dry-run valida o pacote de publicação, mas não publica o Worker.

## Controles e banco verificados

- A tabela `public.campeonato` existe e tem RLS habilitado e FORCE ROW LEVEL SECURITY.
- A política de leitura permite SELECT para `anon` e `authenticated`.
- A política de UPDATE permite somente usuários autenticados cujo e-mail no JWT corresponda à conta administrativa configurada na política do banco.
- Os grants consultados concedem SELECT a `anon`; SELECT e UPDATE a `authenticated`. Não foi encontrado INSERT ou DELETE concedido a esses papéis.
- Foram identificadas cinco migrações registradas para hardening da tabela e da política RLS.
- O projeto Supabase estava `ACTIVE_HEALTHY` durante a consulta.
- A interface compara o e-mail da sessão com a conta administrativa antes de exibir controles de edição. Essa comparação é apenas UX; a autorização efetiva permanece no PostgreSQL/RLS.

## Pendências de homologação

1. **Deploy de produção:** ainda não foi obtida evidência verificável de que o domínio oficial Cloudflare esteja servindo exatamente o commit `0190c0071ba5681d7fd8471f1679bc261dca8f50`. O sucesso do GitHub Actions não é prova de deploy; o Wrangler foi executado em modo dry-run.
2. **Cabeçalhos em produção:** os cabeçalhos estão definidos em `_headers` e sua presença foi validada no repositório, mas ainda não foi possível confirmar sua entrega HTTP no domínio publicado.
3. **Regressão funcional real:** ainda requer homologação no domínio publicado para login administrativo, login de usuário comum, leitura pública, edição autorizada e negada, criação/alteração/arquivamento, importação e exportação.
4. **Fluxos de autenticação:** revisar no ambiente publicado confirmação de e-mail, recuperação de senha e comportamento de sessão.
5. **Configuração de senha:** o Supabase Security Advisor reporta `auth_leaked_password_protection` desabilitado. A documentação oficial informa que a proteção contra senhas vazadas está disponível somente no plano Pro ou superior; o plano Free não inclui esse recurso. Nenhum upgrade ou custo foi autorizado ou realizado. Como mitigação gratuita, revisar no painel os requisitos mínimos de comprimento e complexidade de senha e manter MFA quando aplicável.

## Limites e integridade do processo

- Nenhuma tabela, política, conta ou configuração de produção foi alterada nesta auditoria.
- Nenhuma migração ou SQL de escrita foi executado.
- O commit de segurança foi integrado à `main`; isso não deve ser confundido com deploy confirmado.
- Os testes automatizados aprovados cobrem os cenários explicitamente descritos no workflow; não equivalem a uma auditoria de penetração independente nem a homologação completa.
- Não declarar o sistema 100% homologado enquanto as pendências acima não tiverem evidência de conclusão.
