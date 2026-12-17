# Estado de segurança - Campeonato Profissional V4

Atualizado em 16/12/2026. Registro das verificações na branch
`security/fix-campeonato-xss-2026-12` e no projeto Supabase conectado. Não é certificação externa.

## Evidências verificadas

- A tabela `public.campeonato` existe e tem RLS habilitado e FORCE ROW LEVEL SECURITY.
- A política de leitura permite SELECT para `anon` e `authenticated`.
- A política de UPDATE permite somente usuários autenticados cujo e-mail no JWT
  corresponda à conta administrativa configurada na política do banco.
- Os grants consultados concedem SELECT a `anon`; SELECT e UPDATE a
  `authenticated`. Não foi encontrado INSERT ou DELETE concedido a esses papéis.
- Existem cinco migrações registradas para hardening da tabela e da política RLS.
- O projeto Supabase estava ACTIVE_HEALTHY durante a consulta.
- Os checks CI consultados para a branch de segurança registraram sucesso.

## Correção adicional nesta branch

A interface anteriormente tratava qualquer sessão Supabase autenticada como
administradora. A política RLS já impedia que outras contas gravassem no banco,
mas a interface podia exibir controles de edição indevidamente.

A branch passa a comparar o e-mail da sessão com a conta administrativa da
política RLS antes de liberar os controles. Essa comparação é apenas UX:
a autorização efetiva continua no PostgreSQL/RLS.

## Pendências antes da aprovação final

1. Ativar Supabase Auth > Settings > Password Security > Leaked Password Protection.
   O advisor de segurança reportou essa proteção como desabilitada.
2. Validar no domínio Cloudflare de produção a entrega efetiva dos cabeçalhos
   definidos em `_headers`.
3. Executar regressão funcional no domínio publicado: login administrativo,
   login de conta comum, leitura pública, gravação autorizada e negada,
   importação e exportação.
4. Confirmar que o deploy de produção contém exatamente o commit aprovado.
5. Revisar recuperação de senha e confirmação de e-mail no painel Supabase.

## Limites

- Nenhuma tabela, política, conta ou configuração de produção foi alterada.
- Nenhuma migração ou SQL de escrita foi executado.
- Não foi feito merge nem deploy de produção.
- Os testes CI não substituem homologação no domínio publicado.
