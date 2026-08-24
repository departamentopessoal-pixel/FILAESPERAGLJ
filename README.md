# Fila de Atendimento — Medicina do Trabalho

Sistema simples de fila de espera com 2 telas para organizar o atendimento
de exames ocupacionais (admissional, periódico, mudança de função,
demissional) por ordem de chegada.

- **`/lancamento`** — link enviado para a equipe de tráfego (1º atendimento
  ao público). A pessoa informa nome e matrícula (opcional) e entra na fila.
  Ao adicionar, aparece um aviso rápido (toast) confirmando a posição na
  fila — a tela não muda, então dá pra cadastrar várias pessoas em sequência.
- **`/atendimento`** — painel da equipe, protegido por uma senha simples
  (não é uma trava profissional, é só pra separar quem lança a fila de quem
  gerencia os exames). Mostra a fila em ordem de chegada e permite
  movimentar cada pessoa entre os exames:
  - **Sala 1:** Anamnese (obrigatório) + Coleta de Sangue (nem todo mundo
    faz)
  - **Sala 2:** Audiometria (nem todo mundo faz) + Avaliação Clínica
    (obrigatório)

  Anamnese e Avaliação Clínica não têm botão "não precisa" — são
  obrigatórios para todos. Coleta de Sangue e Audiometria têm, porque nem
  todo mundo passa por eles. O botão **"Atendimento Concluído"** só fica
  liberado depois que os 4 exames tiverem uma definição (concluído ou não
  precisa, conforme o caso) — isso evita que alguém saia sem passar por um
  exame que precisava fazer.

  O painel atualiza sozinho em tempo real (via Supabase Realtime), então dá
  pra abrir em mais de um computador/celular da equipe ao mesmo tempo, cada
  um cuidando de uma sala.

A raiz do site (`/`) não mostra nada — só redireciona para `/lancamento`,
que é o único link que deve ser passado para a equipe de tráfego.

## 1. Configurar o Supabase

1. Crie um projeto em [supabase.com](https://supabase.com) (se ainda não
   tiver um).
2. Vá em **SQL Editor** e rode o conteúdo do arquivo `supabase/schema.sql`
   deste projeto. Isso cria a tabela `pacientes`, habilita o Realtime e
   configura as permissões de acesso.
   - Se você já criou a tabela usando uma versão anterior deste projeto
     (com `status_sala1` / `status_sala2`), rode em vez disso o
     `supabase/migration-v2-separar-exames.sql`.
3. Vá em **Project Settings > API** e copie:
   - `Project URL`
   - `anon public key`

## 2. Rodar localmente no VS Code

```bash
npm install
cp .env.local.example .env.local
```

Abra o `.env.local` e preencha:
- `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` — do seu
  projeto Supabase.
- `NEXT_PUBLIC_ATENDIMENTO_SENHA` — a senha que a equipe vai digitar para
  acessar `/atendimento` (padrão: `123456`).

```bash
npm run dev
```

Acesse `http://localhost:3000/lancamento` (Tela 1) e
`http://localhost:3000/atendimento` (Tela 2).

## 3. Publicar na Vercel

1. Suba este projeto para um repositório no GitHub.
2. Em [vercel.com](https://vercel.com), clique em **New Project** e importe
   o repositório.
3. Em **Environment Variables**, adicione as três variáveis do
   `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_ATENDIMENTO_SENHA`
4. Clique em **Deploy**.

## Uso no dia a dia

- Envie só o link `SEU-DOMÍNIO/lancamento` para a equipe de tráfego — é a
  única tela que eles precisam.
- Deixe `/atendimento` aberto nos computadores das salas de atendimento
  (com a senha combinada com o time). Cada sala movimenta os exames da sua
  responsabilidade.
- O número ao lado do nome é a posição de chegada — não muda mesmo que a
  pessoa já esteja em atendimento, então a equipe sempre sabe quem chegou
  primeiro.

## Sobre a senha do painel

`NEXT_PUBLIC_ATENDIMENTO_SENHA` é uma trava básica no navegador, não uma
autenticação de verdade — qualquer pessoa com acesso ao código-fonte da
página consegue ver a senha. Ela serve só para impedir que alguém clique
sem querer ou que a equipe de tráfego (que não tem relação com os exames)
acesse a tela por engano. Se no futuro for necessário um controle de acesso
real (login por usuário, por exemplo), isso pode ser adicionado com o
Supabase Auth.

## Estrutura do projeto

```
app/
  page.tsx                    Redireciona "/" para "/lancamento"
  lancamento/page.tsx          Tela 1 — entrada na fila (equipe de tráfego)
  atendimento/page.tsx         Tela 2 — painel da equipe (com senha)
  layout.tsx                   Layout raiz (fontes e metadados)
  globals.css                  Estilos globais / Tailwind
lib/
  supabaseClient.ts            Cliente do Supabase
  types.ts                     Tipos e rótulos dos exames
supabase/
  schema.sql                    Script de criação da tabela no Supabase
  migration-v2-separar-exames.sql  Migração para quem já tinha a versão antiga
```

## Personalizações comuns

- **Nomes das salas/exames:** troque as constantes em `lib/types.ts`
  (`SALA1_LABEL`, `SALA2_LABEL`, `ANAMNESE_LABEL`, etc.).
- **Cores:** a paleta fica em `tailwind.config.ts`, dentro de `clinic`.
