# Portal R2S Hospedagem

Controle de ocupação, medição quinzenal, limpeza, avarias e insumos
da **R2S Hospedagem, Soluções Logísticas**.

Um portal de gestão no computador e um app para a equipe de campo no
celular, no mesmo endereço e sobre o mesmo banco de dados.

---

## Em que pé está

| Parte | Situação |
|---|---|
| Telas do portal | Prontas e ligadas ao banco |
| App da equipe (operador e limpeza) | Pronto e ligado ao banco |
| Login por e-mail ou por usuário | Prontos |
| Master cria acesso e define senha | Pronto |
| Rede de segurança contra tela branca | Pronta |
| Recuperar senha pelo e-mail | Pronta, de ponta a ponta |
| Cadastros, com todos os campos | Prontos |
| Estrutura do banco, 27 tabelas | Pronta, falta rodar no Supabase |
| Regras de acesso por perfil | Prontas, dentro do banco |
| Instalação no celular | Pronta |
| Tamanho de abertura no computador | 80%, ajustável no menu do perfil |
| Fila para internet ruim | Pronta |
| Android e iOS nas lojas | Preparado, ver `mobile/LEIA-ME.md` |

O portal **começa vazio**, de propósito: o que aparece na tela é o que
foi cadastrado. Não há dado de exemplo em lugar nenhum.

---

## Como está organizado

```
portal-r2s/
├── index.html                 a página que abre
├── manifest.webmanifest       deixa instalar o app no celular
├── sw.js                      faz o app abrir com sinal ruim
├── app/
│   ├── config.js              O ÚNICO ARQUIVO QUE VOCÊ EDITA
│   ├── estilo.css             aparência
│   ├── marca.js               a logomarca, embutida
│   ├── nucleo.js              banco, sessão e fila de envio
│   ├── modelo.js              os campos de cada cadastro
│   ├── ui.js                  botões, janelas e formulários
│   ├── dados.js               leitura e gravação
│   ├── entrada.js             login e criação de acesso
│   ├── cadastros.js           cadastros e montador de apartamento
│   ├── portal-operacao.js     visão, quadro, entrada e saída, limpeza
│   ├── portal-gestao.js       avarias, insumos, medição, registro
│   ├── app-campo.js           o app do celular
│   └── principal.js           navegação e eventos
├── banco/
│   ├── 01-estrutura.sql       27 tabelas, 405 campos
│   ├── 02-acessos.sql         quem pode ver e fazer o quê
│   ├── 03-dados-iniciais.sql  checklist e catálogo de insumos
│   ├── 04-equipe.sql          acesso e senha da equipe de campo
│   └── 05-fuso.sql            contas de dia no horário de Brasília
├── icones/                    ícones do app
└── mobile/                    empacotamento para Android e iOS
```

---

## Passo 1 — Colocar no ar

O repositório já está no GitHub. Em **Settings › Pages**, a origem é
**Deploy from a branch**, ramo `main`, pasta `/ (root)`.

Endereço: `https://gestaor2sapp.github.io/portal-r2s/`

Para usar o domínio próprio, crie um arquivo `CNAME` na raiz com o
endereço (por exemplo `portal.r2shospedagem.com.br`) e aponte o DNS:

| Tipo | Nome | Valor |
|---|---|---|
| CNAME | portal | gestaor2sapp.github.io |

Só crie esse arquivo **depois** de configurar o DNS: antes disso ele
derruba o site.

---

## Passo 2 — Ligar o banco de dados

O GitHub Pages serve arquivos e não guarda dado nenhum. Quem guarda, e
quem faz o celular da faxineira e o computador do escritório
conversarem, é o Supabase.

O `app/config.js` **já está preenchido** com o projeto
`ptaggwkeuwelglkyrnjy`. Falta criar as tabelas dentro dele:

1. Abra o projeto em `supabase.com` e vá no **SQL Editor**.
2. Rode, nesta ordem, um de cada vez, esperando terminar:
   - `banco/01-estrutura.sql`
   - `banco/02-acessos.sql`
   - `banco/03-dados-iniciais.sql`
   - `banco/04-equipe.sql`
   - `banco/05-fuso.sql`

Se um dia o projeto do Supabase mudar, o que se troca são as duas
primeiras linhas de `app/config.js`: a *Project URL* e a *anon public*,
as duas em **Settings › API**.

> A chave anônima pode ficar no código: ela só funciona dentro das
> regras de acesso que o `02-acessos.sql` criou. O que **nunca** pode
> aparecer aqui é a chave de serviço (*service_role*).

> O aviso do Supabase sobre "Automatically expose new tables" não é
> problema aqui: o `02-acessos.sql` liga o controle de acesso em todas
> as tabelas, uma por uma. Tabela exposta sem regra é que seria.

---

## Passo 2b — Dois ajustes no Supabase

Em **Authentication › URL Configuration**:

- **Site URL**: `https://gestaor2sapp.github.io/portal-r2s/`

É para onde voltam os links que o Supabase manda por e-mail. O padrão
de fábrica é `http://localhost:3000`, que não existe — sem trocar
isso, "Esqueci minha senha" manda o e-mail mas o link não leva a lugar
nenhum.

Em **Authentication › Sign In / Providers › Email**:

- **Confirm email**: desligado

O perfil de quem se cadastra já nasce trancado, esperando o master
liberar em Cadastros. A confirmação por e-mail não acrescenta
segurança nenhuma a isso, e atrapalha: o serviço de e-mail que vem de
graça com o Supabase manda poucas mensagens por hora e costuma cair no
spam. Com uma equipe inteira criando acesso no mesmo dia, trava.

> Se preferir manter a confirmação ligada, funciona: a pessoa recebe o
> e-mail, clica no link, volta ao portal e segue para a tela de espera.
> Só conte com a demora e com o spam.

---

## Passo 2c — Rodar o quarto e o quinto arquivos do banco

No **SQL Editor**, rode também:

- `banco/04-equipe.sql` — a função que deixa o master definir a
  senha de alguém da equipe, e a que confere se um usuário já
  existe antes de criar
- `banco/05-fuso.sql` — as contas de dia no horário de Brasília

Os dois podem rodar de novo quantas vezes quiser.

---

## Passo 3 — O primeiro acesso

1. Abra o portal e clique em **Criar meu acesso**. Cadastre o e-mail do
   Leonardo com uma senha. O perfil nasce trancado, de propósito.
2. Volte ao **SQL Editor** do Supabase e rode **uma vez**:

```sql
select tornar_master('leonardo@r2shospedagem.com.br');
```

3. Recarregue o portal. Ele entra como master.

Daí em diante, cada pessoa da equipe cria o próprio acesso na mesma
tela, e o master libera em **Cadastros › Equipe e acessos**, onde
define o papel, a unidade e o horário do app.

A função `tornar_master` se recusa a rodar depois que já existe um
master, para ninguém se promover sozinho.

---

## Passo 3b — O acesso da equipe, sem e-mail

A faxineira não precisa ter e-mail, nem digitar arroba, nem esperar
mensagem nenhuma. Em **Cadastros › Equipe e acessos › Criar acesso**,
o master preenche:

- nome completo
- **usuário** — curto e sem acento, como `maria.gracas`
- **senha inicial** — o portal sugere uma fácil de ditar no telefone
- papel, unidade e se tem trava de horário

No fim aparece uma tela com o usuário, a senha e o endereço do
portal. **É a única vez que a senha aparece.** Anote ou use o botão
Copiar, e entregue para a pessoa.

Ela entra digitando só `maria.gracas` e a senha, no mesmo campo onde
o Leonardo digita o e-mail dele. Quem tem e-mail usa e-mail, quem não
tem usa usuário: é o mesmo campo.

### Quando alguém esquecer a senha

Na lista da equipe, o cadeado ao lado da pessoa abre **Definir a
senha**. O master escolhe outra e entrega. Não passa por e-mail, não
depende de ninguém.

> Por que não o "Esqueci minha senha"? Porque ele manda um link por
> e-mail, e quem entra por usuário não tem caixa de entrada. Para o
> Leonardo e o pessoal do escritório, que têm e-mail de verdade, o
> "Esqueci minha senha" funciona normalmente.

> Um master não mexe na senha de outro master. Essa regra está no
> banco, não na tela.

---

## Passo 4 — Os cadastros, nesta ordem

A tela de cadastros mostra os passos. A ordem importa porque cada um
alimenta o seguinte:

1. **Empresas** — quem contrata e recebe o boletim
2. **Centros de custo** — a obra dentro de cada empresa
3. **Contratos** — tarifa e regras da diária (só o master vê)
4. **Unidades** — o alojamento; use **Montar apartamento** para criar
   apartamento, quartos e leitos de uma vez
5. **Insumos** — produtos de limpeza, descartáveis e EPI
6. **Checklist da limpeza** — o roteiro que aparece no celular
7. **Equipe e acessos** — papel, unidade e horário de cada pessoa

---

## Passo 5 — Instalar no celular da equipe

1. Abrir o endereço no Chrome (Android) ou Safari (iPhone).
2. Menu do navegador › **Adicionar à tela inicial**.
3. Vira ícone, abre em tela cheia, sem barra de navegador.

Funciona com sinal ruim: o app abre guardado no aparelho e o que for
registrado entra numa fila que sobe quando a conexão volta.

Para gerar aplicativos de loja, veja `mobile/LEIA-ME.md`.

---

## Um sistema, duas caras

Não são dois portais. É **um só**, com um endereço, um banco e um
login. O que muda é a cara que ele mostra, e ela depende de duas
coisas: **quem é a pessoa** e **em que aparelho ela está**.

| Papel | No computador | No celular |
|---|---|---|
| Master | Portal | Portal, com o menu em barra |
| Administrativo | Portal | Portal, com o menu em barra |
| Operador de campo | App da equipe | App da equipe |
| Equipe de limpeza | App da equipe | App da equipe |
| Manutenção | Portal, só avarias | Portal, só avarias |

**A equipe de campo nunca vê o portal.** Nem no computador. Ela abre
o app e pronto: lista de limpezas, insumos, avarias e perfil. Menos
coisa na tela é menos coisa para errar.

**A gestão nunca fica presa ao portal.** Quem é master ou
administrativo tem, no canto de baixo do menu, o botão **Ver o app da
equipe**:

- **No computador**, o app abre dentro do desenho de um celular, com
  um seletor para ver o do operador ou o da limpeza. É prévia de
  verdade: o que você fizer ali vale no banco. Serve para conferir o
  que a equipe vê e para mostrar ao cliente numa reunião.
- **No celular**, o app abre inteiro, em tela cheia, com um botão
  flutuante para voltar ao portal.

Ou seja: quem é do administrativo e está na rua com o celular pode
usar as duas caras, alternando quando quiser. Quem é da limpeza tem
uma só, e é a que ela precisa.

---

## O tamanho da tela

O navegador não deixa a página mexer no zoom dele, então o portal se
desenha menor por conta própria. Abre em **80%**, que é o padrão
definido em `app/config.js` (`escalaPadrao`), e cada pessoa pode mudar
para 90% ou 100% no menu do próprio perfil, no canto de baixo. A
escolha fica guardada naquele computador.

No celular isso não se aplica: o app sempre abre em tamanho cheio.

**As bordas do celular.** O `index.html` usa `viewport-fit=cover`, e
a barra de status é translúcida: a página ocupa a tela toda e passa
**por baixo** do recorte de cima e da barra de gestos de baixo. Quem
esquece disso tem conteúdo escondido atrás do relógio — foi o que
aconteceu com o menu do portal no celular.

As quatro bordas estão em variáveis no `:root`:

```css
--topo: env(safe-area-inset-top, 0px);
--base: env(safe-area-inset-bottom, 0px);
--esq:  env(safe-area-inset-left, 0px);
--dir:  env(safe-area-inset-right, 0px);
```

Não é enfeite: com `env()` cru não há como testar, porque o navegador
do teste não tem recorte. Com variável, o passeio `teste/bordas.js`
finge um celular com recorte de 47px em cima e 34px embaixo e confere
peça por peça que nada caiu dentro dessas faixas.

Quem respeita hoje: o menu do portal no celular (`.nav`), o conteúdo
(`.wrap`), o cabeçalho do app (`.fhead`), as abas (`.ftabs`), a tela
de entrada (`.porta`), a de bloqueio (`.bloq`) e o botão de voltar ao
portal. **Qualquer tela nova precisa entrar nessa lista** — e no
teste.

Repare numa diferença que importa: a **faixa escura** do menu começa
em zero de propósito, cobrindo a área da barra de status, enquanto os
**botões** dentro dela descem. É isso que faz o relógio do celular
aparecer sobre o fundo escuro, em vez de sobre o conteúdo.

Esse encolhimento é feito com `zoom` no corpo da página, e aí mora uma
armadilha: navegadores diferentes calculam a largura de um elemento
com zoom de maneiras diferentes — uns descontam a escala sozinhos,
outros não. Era daí que vinha aquela faixa cinza à direita em alguns
computadores, e não de um limite de largura no CSS.

Em vez de apostar num comportamento, o portal **mede**: depois de
desenhar, `Escala.aferir()` compara a largura real do conteúdo com a
da janela e fecha a diferença (as variáveis `--ajustel` e `--ajustea`
no CSS). Se o navegador já tinha acertado, o ajuste fica em 1 e nada
muda. É o que faz o portal preencher a tela em qualquer navegador, com
qualquer zoom e com qualquer escala do Windows.

---

## Quando o domínio próprio entrar

Trocar o endereço do site exige mexer em dois lugares, não um:

1. No GitHub, criar o arquivo `CNAME` na raiz com o domínio, e
   apontar o DNS (ver o Passo 1).
2. No Supabase, em **Authentication › URL Configuration**, trocar o
   **Site URL** para o endereço novo.

Se esquecer o segundo, o portal continua funcionando, mas o link de
"Esqueci minha senha" passa a mandar as pessoas para o endereço
velho.

---

## O horário

O banco guarda todo instante em **UTC**, que é o certo: não muda com
fuso nem com horário de verão. Mas a tela, e principalmente a conta
de diárias, falam **Brasília**.

A diferença importa mais do que parece. Uma entrada às 21:30 de 31 de
outubro, em Macaé, é 01 de novembro às 00:30 em UTC. Se a conta
cortasse o instante em UTC, aquela diária sairia do boletim de
outubro e apareceria no de novembro — e o hóspede dormiu em outubro.

Por isso o fuso está escrito em três lugares, e os três concordam:

- `app/config.js`, no campo `fuso`, para a tela
- `banco/05-fuso.sql`, na função `dia_br()`, para as contas do banco
- `banco/02-acessos.sql`, na trava de horário da equipe

Se um dia a R2S abrir unidade em outro fuso, é nesses três que se
mexe.

---

## As três regras que moram no banco, não na tela

**Valores só para o master.** As tabelas com dinheiro (`contratos`,
`medicoes`, `medicao_itens`) só abrem para quem tem papel `master` ou
a marca *vê valores*. Quem não tem enxerga as visões `vw_contratos`,
`vw_medicoes`, `vw_avarias` e `vw_insumos`, que são as mesmas coisas
sem as colunas de valor. Esconder botão na tela não seria segurança:
quem soubesse montar o endereço veria tudo.

**Horário da limpeza.** Cada perfil de camareira tem `hora_inicio`,
`hora_fim` e `dias_semana`. A função `no_expediente()` do banco recusa
o registro fora da janela, mesmo que alguém mude o relógio do celular,
e grava a tentativa em `registro_atividades`.

**Nada se apaga.** Cadastro desativado some das listas mas continua no
banco, e o registro de atividades não aceita alteração nem exclusão,
nem do master.

---

## Por que o registro grava sem pedir a linha de volta

Vale a pena saber disto antes de mexer em `Dados.registrar`.

Todo insert do portal pede a linha de volta (`Prefer:
return=representation`), que é o normal: a tela precisa do que o banco
gravou. Mas no Postgres um `INSERT ... RETURNING` **aplica a regra de
leitura da tabela**. No registro de atividades só a gestão lê. Então a
camareira inseria, o banco tentava devolver a linha, esbarrava na
própria regra e desfazia a transação inteira — e o registro da equipe
de campo simplesmente não existia.

Por isso `Dados.registrar` grava com `{ semVolta: true }`, que manda
`Prefer: return=minimal`. Sem RETURNING, sem regra de leitura, o
registro entra.

A mesma armadilha vale para qualquer tabela nova em que a equipe
escreva mas não leia. O passeio `teste/registro.js` cobre isso, e o
servidor de mentira (`teste/servidor.js`) imita a regra do Postgres de
propósito, para o teste poder falhar.

Outras duas coisas sobre o registro, pelo mesmo motivo — ele é prova,
e prova que ninguém consegue ler não serve:

**"Entrou no sistema" é por entrada, não por recarga.** A função que
retoma a sessão roda toda vez que a página abre. Apertar F5 não é
entrar no sistema, então `registrarEntrada()` marca a sessão do
navegador e só grava uma vez (`entrada.js`).

**A tela tem filtro e busca.** Por tipo (tudo, bloqueios, pelo app,
pelo portal) e por pessoa ou ação. Sem isso, com a equipe toda e
alguns meses de uso, achar uma linha vira trabalho de garimpo.

---

## Entrar no app, e por que a senha não fica guardada

A sessão já se mantém sozinha: o portal guarda o token no aparelho e
o renova por conta própria (`Sessao.retomar` e `Sessao.renovar`). Na
prática a pessoa só digita de novo se clicar em **Sair**, se ficar
muito tempo sem abrir, ou se limpar os dados do navegador.

Para esses casos existe a caixa **"Lembrar meu usuário neste
aparelho"**, que guarda o nome de usuário — e só ele.

**A senha não é guardada, de propósito.** Celular de alojamento
circula: fica na bancada, é emprestado, cai na mão de outra pessoa.
Se a senha ficasse salva, qualquer um abriria o app e registraria
limpeza no nome de outra. O registro de atividades é o que responde
por uma medição questionada — ele só vale enquanto "entrou como
Maria" significar que foi a Maria. A senha é o que sustenta isso.

Sobre biometria (Face ID, digital): é possível, por passkey. Mas
atenção a dois pontos antes de ligar isso:

- O **RP ID** de uma passkey é o domínio puro. Trocar o domínio
  **invalida todas as passkeys cadastradas** — então só vale fazer
  depois que o domínio definitivo estiver no ar.
- A biometria prova que *alguém destravou aquele aparelho*, não que é
  aquela pessoa. Quem cadastra outro rosto no próprio celular passa a
  entrar como ela. Quem identifica a pessoa no fluxo da limpeza
  continua sendo a selfie com EPI.

---

## Como uma correção chega na pessoa

Vale ler isto antes de subir qualquer coisa.

O portal guarda a própria casca no aparelho (`sw.js`) para abrir com
sinal ruim. Até a versão `r2s-v2` ele servia o código guardado
primeiro e só buscava o novo por trás, para a visita seguinte. Numa
página comum isso é bom. Aqui era defeito sério: uma correção subia
para o ar e a pessoa continuava rodando a versão velha sem saber —
**nem Ctrl+Shift+R resolvia**, porque quem responde é o `sw.js`, não o
navegador. Foi assim que uma rodada inteira de correções ficou
invisível, e o que parecia defeito de layout era o portal de duas
versões atrás.

A partir da `r2s-v3`: o código do portal (html, css, js) vem da
**rede primeiro**, com o aparelho servindo de reserva para quando não
há sinal. As imagens continuam vindo do aparelho. O passeio
`teste/atualiza.js` prova as duas coisas: que a correção chega e que
sem internet o portal ainda abre.

Quando uma versão nova assume com a página aberta, o portal recarrega
sozinho — a não ser que a pessoa esteja no meio de uma limpeza, com
uma janela aberta ou com registro esperando internet. Nesses casos só
avisa, para ninguém perder foto tirada por causa de atualização.

**Ao subir uma correção, mude o `VERSAO` no topo do `sw.js`.** É o que
faz o aparelho jogar fora o que tinha guardado.

---

## Antes de rodar com dado de verdade

- [ ] Fechar com o Leonardo: cobrança por leito ou por quarto
- [ ] Fechar a regra da diária: pernoite, no-show, cama guardada na folga
- [ ] Definir se a empresa contratante acessa o portal
- [ ] Carregar unidades, empresas, centros de custo e tarifas reais
- [ ] Preencher latitude e longitude das unidades, para a conferência
      de chegada da equipe funcionar
- [ ] Definir o prazo de guarda das fotos e escrever a política de dados
- [ ] Rodar uma quinzena em paralelo com a planilha atual
- [ ] Definir quem dá suporte, e em que horário

---

Projeto tocado por Ezequiel Rodrigues para a R2S Hospedagem.
