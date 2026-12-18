# Doações IPECC

## Instalação

1. Revise e execute docs/sql/doacoes-ipecc.sql no projeto Supabase site-ipecc.
2. Configure as variáveis de ambiente no servidor da Vercel. Nunca use prefixo NEXT_PUBLIC para segredos.
   - DOACOES_SITE_URL=https://www.ipecc.org.br
   - DOACOES_MP_ACCESS_TOKEN: token da conta de recebimento do Mercado Pago.
   - DOACOES_MP_COLLECTOR_ID: identificador numérico do recebedor.
   - DOACOES_MP_WEBHOOK_SECRET: segredo de assinatura dos webhooks da aplicação.
   - DOACOES_RATE_LIMIT_SECRET: segredo aleatório longo e exclusivo.
   - DOACOES_HABILITADAS=false inicialmente.
   - Requer também NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já usados pelo servidor.
3. No painel do Mercado Pago, configure https://www.ipecc.org.br/api/doacoes/webhook para pagamentos, assinaturas e cobranças de assinaturas. Configure na mesma aplicação do token.
4. Teste em ambiente de homologação com credenciais de teste, incluindo doação única, mensal, cancelamento, estorno e reentrega de notificações. Verifique os valores no painel do IPECC e no provedor.
5. Após validação da conta e aprovação institucional, configure DOACOES_HABILITADAS=true e publique novamente.

## Operação

Acesse /admin/paginas e escolha Doações com perfil mestre. Cadastre metas e custos unitários somente quando houver dados comprovados. Campanhas publicadas aparecem em /doe. O painel mostra os 100 registros recentes de pagamentos, recorrências e contatos. O CSV exporta esses pagamentos recentes.

O checkout é hospedado pelo Mercado Pago. Os meios de pagamento dependem da conta e do produto habilitado. A mensalidade usa assinatura sem plano associado. O webhook valida assinatura, consulta a API do provedor e concilia pagamentos por identificador e valor. Retornos do navegador não confirmam pagamentos. A soma considera pagamentos aprovados descontados de reembolsos informados pelo provedor.

Os comprovantes de contribuição são acessíveis ao administrador mestre para impressão em PDF. São informativos e não certificam dedutibilidade fiscal. A conciliação financeira e eventuais recibos fiscais devem ser validados pela contabilidade.

O formulário de materiais e empresas grava contatos privados no painel. O Instituto deve definir política de retenção, atendimento e privacidade antes de abrir a captação. Não há envio automático de e-mail neste módulo.

## Desativação

Defina DOACOES_HABILITADAS=false e publique a configuração para impedir novos checkouts. Mantenha o webhook ativo enquanto houver pagamentos ou assinaturas a conciliar. A desativação não cancela assinaturas existentes no provedor.
