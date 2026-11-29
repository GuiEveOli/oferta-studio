# Ativar login e biblioteca de fundos

O editor abre em `/studio.html`. O Supabase guarda as contas, os vínculos de equipe e os fundos enviados pela biblioteca. A importação das planilhas continua no navegador. Imagens locais, fundos já incluídos em `public/assets` e arquivos exportados pelo usuário continuam seguindo seu fluxo original. Arquivos publicados em `public` são públicos. Para um novo fundo restrito, envie-o pela biblioteca.

## Preparar o ambiente

1. Escolha o projeto Supabase da equipe. Em **SQL Editor**, execute uma vez o arquivo `supabase/migrations/20261123175140_studio.sql` ou aplique a migração pelo seu fluxo normal de migrations. Ela cria o bucket privado `studio-backgrounds`, as tabelas de acesso, a listagem de fundos e as permissões.
2. Em **Authentication → URL Configuration**, use a URL HTTPS do seu estúdio e autorize a URL completa `https://SEU-DOMINIO/studio.html` para redirecionamentos. Para o convite padrão, configure a **Site URL** terminando em `/studio.html`, para que a página receba o link de definição de senha. Os modelos de e-mail de convite e recuperação usam o link padrão `{{ .ConfirmationURL }}`.
3. Habilite o provedor **Email** e desative o cadastro público. Configure a entrega de e-mail da sua organização para o envio de convites e recuperação.
4. Configure estas variáveis **no ambiente que executa a aplicação** e faça um novo deploy da branch. Em desenvolvimento Next.js, use `.env.local` na raiz.

   ```dotenv
   SUPABASE_URL=https://SEU-PROJETO.supabase.co
   SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

   A chave vem de **Project Settings → API Keys**. Use a chave *publishable*. O endpoint `/api/studio/session` fornece essa configuração pública ao navegador. O servidor também usa a mesma configuração para validar o acesso ao proxy de imagens. A aplicação requer hospedagem com as rotas da API ativas.

## Convidar a primeira pessoa

Em **Authentication → Users**, use **Invite user**. Em seguida execute o SQL abaixo com o e-mail convidado. Ele cria a equipe e o vínculo administrativo em uma única transação. Se o e-mail estiver errado ou a conta já tiver equipe, a operação inteira falha.

```sql
do $$
declare
  account_id uuid;
  team uuid;
begin
  select id into strict account_id from auth.users
    where lower(email) = lower('admin@empresa.com.br');
  insert into public.studio_teams(name) values ('Marketing') returning id into team;
  insert into public.studio_members(user_id,team_id,role)
    values (account_id,team,'admin');
end $$;
```

A pessoa abre o convite, define a senha e entra. Para convidar outro editor, repita o convite no painel e vincule a conta à equipe. No exemplo, copie o UUID de equipe da tabela `studio_teams`.

```sql
insert into public.studio_members(user_id,team_id,role,brands)
values (
  (select id from auth.users where lower(email)=lower('editor@empresa.com.br')),
  'UUID-DA-EQUIPE', 'editor', array['superkoch','komprao']
);
```

Use apenas `array['komprao']` ou `array['superkoch']` para limitar o acesso a uma bandeira. O administrador gerencia os vínculos pelo painel do Supabase. Remova a linha em `studio_members` para revogar o acesso da conta aos dados da equipe. Prévias já emitidas usam links temporários de até 10 minutos.

## Usar no editor

- **Biblioteca de fundos** no menu lateral se refere à bandeira e ao workspace ativos. Selecione formato e conjunto antes de **Enviar fundo** para classificá-lo. Selecionar “Todos” no envio cria um fundo compartilhado entre os formatos ou conjuntos desse workspace. O nome e a temática ajudam a encontrar as imagens na busca.
- **Banners Site**. Em **Configuração do fundo → Adicionar/Trocar imagem de fundo**, escolha **Escolher da biblioteca**. A imagem respeita o ajuste de preenchimento e, quando disponível, a máscara da forma.
- **Mídia Paga**. Use **Ajustes → Fundo e painel → Escolher da biblioteca** no formato ativo ou **Configurar os três fundos** para escolher por formato e confirmar com **Aplicar fundos**.
- Administradores e editores podem enviar e aplicar PNG, JPG, WebP e AVIF de até 15 MB. O administrador também pode **Arquivar**. O fundo arquivado sai da busca e preserva seu caminho para os projetos anteriores.
- Um JSON editável com fundo privado guarda a referência ao arquivo da equipe. Para reabri-lo e exportá-lo, entre com uma conta autorizada e conectada. O PNG/JPG/WebP exportado já contém o fundo renderizado.
- **Sair da conta** encerra a sessão desta aba e limpa os dados do editor em memória. Exporte a fila e os projetos editáveis que deseja guardar antes de sair.

## Conferir antes de publicar

Abra a prévia da branch em uma janela privada. Verifique o convite, a recuperação de senha e um upload. Aplique o mesmo fundo a um banner e reabra o JSON salvo. Em Mídia Paga, troque o fundo de um dos três formatos, confirme e exporte. Teste também uma conta sem vínculo e outra de equipe diferente. Sem a configuração do Supabase, a página mostra uma mensagem de configuração pendente.
