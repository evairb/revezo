# CONTEXTO_CONTINUIDADE.md

# Revezo --- Contexto completo de continuidade do projeto

**Última consolidação:** 27/11/2026\
**Projeto:** Revezo\
**Finalidade:** preservar as regras de negócio, decisões técnicas,
estado de implementação, pendências e instruções operacionais para que
outro chat possa continuar o desenvolvimento sem reiniciar o projeto nem
substituir decisões aprovadas por suposições.

------------------------------------------------------------------------

## 1. Autoridade dos documentos e critérios de continuidade

O projeto utiliza documentos com responsabilidades distintas:

-   `docs/CONTEXTO_CENTRAL.md`: fonte oficial das regras gerais de
    negócio e decisões funcionais aprovadas.
-   `docs/CONTEXTO_CONTINUIDADE.md` (este documento): consolidação do
    estado funcional e técnico, decisões registradas, andamento e
    próximo ponto de continuidade.
-   `CHANGELOG.md`: histórico das alterações efetivamente implementadas.
    Não registrar como concluído algo que esteja apenas planejado.
-   Outros documentos específicos de módulos, como o contexto de Cultos
    recebido em 27/11/2026: registram regras aprovadas e decisões
    específicas daquele módulo, devendo ser incorporados a este
    contexto.

**Hierarquia em caso de divergência:**

1.  `CONTEXTO_CENTRAL.md` prevalece para regras gerais de negócio.
2.  Regras específicas de módulo aprovadas e registradas prevalecem para
    os detalhes daquele módulo, desde que não contrariem o Contexto
    Central.
3.  Este documento registra o estado conhecido e não autoriza alterar
    regras aprovadas.
4.  O código atual é a referência do que está realmente implementado;
    documentos de continuidade não substituem a inspeção dos arquivos.

Não transformar sugestões técnicas em regras de negócio sem aprovação.
Não preencher lacunas com decisões presumidas. Quando faltar informação,
registrar a pendência e perguntar antes de implementar.

------------------------------------------------------------------------

## 2. Visão geral do Revezo

O Revezo é um sistema web para gerenciamento de igrejas, usuários,
ministérios, integrantes, funções ministeriais, cultos, ocorrências e
escalas de voluntários.

O sistema é multi-igreja: uma pessoa possui uma única conta global e
pode participar de diferentes igrejas, com vínculos e responsabilidades
distintos em cada uma.

O cadastro permanente de um culto é separado de sua ocorrência em uma
data específica. As ocorrências serão utilizadas futuramente pelo módulo
de Escalas.

------------------------------------------------------------------------

## 3. Stack tecnológica e ambiente

### 3.1. Backend

-   Python.
-   Django 6.1.3, conforme registrado no contexto de 11/11/2026.
-   Django REST Framework.
-   Simple JWT.
-   SQLite no desenvolvimento local.
-   PostgreSQL planejado para produção.

### 3.2. Frontend

-   React.
-   TypeScript.
-   Vite.
-   Tailwind CSS v4.
-   React Router.
-   Axios.
-   lucide-react.

### 3.3. Ambiente de desenvolvimento

-   Windows.
-   PowerShell.
-   Visual Studio Code.
-   Desenvolvimento local.
-   Git para controle de versão.

### 3.4. Estrutura geral registrada

``` text
sistema-escalas/
├── backend/
│   ├── config/
│   ├── apps/
│   │   ├── core/
│   │   ├── accounts/
│   │   ├── churches/
│   │   ├── ministries/
│   │   ├── services/
│   │   ├── schedules/
│   │   └── notifications/
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── app/
│       ├── assets/
│       ├── feature/
│       └── shared/
├── infrastructure/
├── docs/
│   ├── CONTEXTO_CENTRAL.md
│   └── CONTEXTO_CONTINUIDADE.md
├── CHANGELOG.md
└── README.md
```

A estrutura real deve ser conferida antes de criar ou modificar
arquivos. A arquitetura poderá evoluir quando houver justificativa
técnica, sem criar estruturas paralelas desnecessárias.

------------------------------------------------------------------------

# PARTE I --- REGRAS DE NEGÓCIO E DOMÍNIOS

## 4. Usuários, contas e autenticação

### 4.1. Conta global

-   Cada pessoa possui uma única conta global no Revezo.
-   A mesma conta pode participar de várias igrejas.
-   Criar uma conta não significa automaticamente participar de uma
    igreja.
-   Um usuário pode possuir diferentes vínculos e responsabilidades em
    igrejas e ministérios diferentes.
-   As permissões institucionais e ministeriais não devem ser
    armazenadas como permissões globais indiscriminadas no usuário.
    Devem decorrer dos vínculos e responsabilidades no respectivo
    escopo.

#### 4.1.1. Obrigatoriedade de conta para integrantes de igrejas

Decisão aprovada em 07/12/2026:

- Toda pessoa cadastrada como integrante de uma igreja deverá possuir uma conta no Revezo.
- Não será permitido cadastrar integrantes de igreja sem vínculo com uma conta de usuário.
- O cadastro deverá permitir vincular uma conta existente ou criar uma nova conta.
- A mesma pessoa deverá possuir uma única conta global, reutilizável em diferentes igrejas.
- Integrantes com vínculo ministerial ativo poderão ser considerados na distribuição de escalas daquele ministério.
- Todo integrante escalado deverá conseguir consultar suas escalas e gerenciar suas indisponibilidades.
- A estrutura atual de vínculos associados ao usuário deverá ser avaliada antes de qualquer alteração de modelagem.
- A regra anterior que permitia integrantes sem conta está expressamente substituída por esta decisão.

Esta decisão altera a regra de negócio, mas não significa que o fluxo técnico de cadastro, convite ou criação de contas já esteja integralmente implementado ou validado.

### 4.2. Autenticação

-   O e-mail é o identificador de autenticação.
-   O modelo de usuário é personalizado e baseado em `AbstractUser`.
-   A autenticação utiliza JWT.
-   Access token com duração registrada de 60 minutos.
-   Refresh token com duração registrada de 7 dias.
-   Rotação de refresh tokens e blacklist após rotação.
-   O refresh token é armazenado em cookie HttpOnly.
-   As operações de autenticação contam com proteção CSRF.
-   O access token é mantido em memória no frontend, conforme a
    implementação registrada.

### 4.3. Endpoints de autenticação registrados

-   `POST /api/auth/csrf/`
-   `POST /api/auth/token/`
-   `POST /api/auth/token/refresh/`
-   `POST /api/auth/token/blacklist/`
-   `GET /api/auth/me/`
-   `POST /api/auth/register/`

O funcionamento manual dos fluxos principais de login, logout, renovação
de sessão e proteção de rotas foi confirmado pelo usuário em etapas
anteriores. A cobertura automatizada específica de cookies, CSRF e
renovação ainda constava como pendência no contexto de 11/11/2026;
confirmar no código e nos testes atuais antes de considerá-la resolvida.

------------------------------------------------------------------------

## 5. Igrejas e vínculos

### 5.1. Administração global

-   O Administrador Master administra o sistema globalmente.
-   A identificação técnica registrada para Administrador Master é
    `is_superuser = True`.
-   Somente o Administrador Master pode cadastrar e gerenciar igrejas.
-   Administrador Master, Administrador de Igreja e Administrador de
    Ministério são responsabilidades distintas e não devem ser
    confundidas.

### 5.2. Igreja e vínculo de usuário

Modelos registrados:

-   `Church`.
-   `ChurchMembership`.

Regras registradas:

-   Uma igreja pode possuir vários usuários vinculados.
-   Um usuário pode participar de várias igrejas.
-   Não pode haver vínculos duplicados do mesmo usuário com a mesma
    igreja.
-   A unicidade também se aplica a vínculos inativos.
-   Um vínculo pode ser desativado e reativado utilizando o mesmo
    registro.
-   Relacionamentos usam proteção contra exclusão física acidental
    (`PROTECT`), conforme o contexto técnico anterior.
-   A API de igrejas e a API de vínculos foram implementadas.
-   As operações de gerenciamento global de igrejas e vínculos são
    restritas ao Administrador Master, conforme os endpoints descritos
    no histórico técnico.

### 5.3. Endpoints registrados

Igrejas:

-   `GET /api/churches/`
-   `POST /api/churches/`
-   `GET /api/churches/{id}/`
-   `PATCH /api/churches/{id}/`
-   `DELETE /api/churches/{id}/`

Vínculos:

-   `GET /api/churches/memberships/`
-   `POST /api/churches/memberships/`
-   `GET /api/churches/memberships/{id}/`
-   `PATCH /api/churches/memberships/{id}/`
-   `DELETE /api/churches/memberships/{id}/`

As rotas acima são as registradas nos documentos anteriores. Confirmar o
código atual antes de alterar contratos ou presumir detalhes adicionais
de comportamento.

------------------------------------------------------------------------

## 6. Papéis administrativos e permissões

Há três níveis distintos:

1.  **Administrador Master:** administração global do sistema.
2.  **Administrador de Igreja:** administração dentro da igreja à qual a
    responsabilidade está vinculada.
3.  **Administrador de Ministério:** administração dentro do ministério
    correspondente, respeitando a igreja e o ministério de seu vínculo.

Regras gerais registradas:

-   Um Administrador de Ministério também pode ser membro de outros
    ministérios.
-   Uma pessoa pode acumular responsabilidades em diferentes igrejas e
    ministérios.
-   O papel de administrador de ministério não concede automaticamente
    administração da igreja.
-   O papel de administrador de igreja não deve ser confundido com o
    papel de Administrador Master.
-   Toda autorização deve ser validada no backend.
-   O escopo de acesso deve ser limitado à igreja e/ou ministério
    autorizado.
-   O frontend pode ocultar ou exibir ações conforme a permissão, mas
    não é responsável pela segurança.

A implementação de Ministérios foi descrita como contendo permissões
específicas para administradores de igreja e de ministério. O código
atual deverá ser inspecionado para confirmar a representação exata dos
papéis e a reutilização das permissões antes de estender o padrão a
Cultos ou Escalas.

------------------------------------------------------------------------

## 7. Ministérios

**Status registrado em 27/11/2026: funcionalidade concluída no backend e
frontend.**

### 7.1. Modelos

Foram implementados:

-   `Ministry`.
-   `MinistryMembership`.
-   `MinistryFunction`.
-   `MinistryMembershipFunction`.

Os relacionamentos e restrições de unicidade foram configurados. Há
validações de vínculo entre integrante, igreja, ministério e função.

### 7.2. Regras funcionais registradas

-   Uma igreja pode possuir ministérios.
-   Cada ministério possui seus próprios integrantes.
-   Cada ministério pode possuir várias funções cadastradas.
-   As funções pertencem exclusivamente ao ministério em que foram
    criadas.
-   Um integrante pode possuir múltiplas funções dentro do mesmo
    ministério.
-   Administradores de ministério podem gerenciar o próprio ministério,
    seus integrantes e suas funções, dentro das permissões
    implementadas.
-   Administradores de igreja podem gerenciar os ministérios da sua
    igreja, conforme as permissões implementadas.
-   Membros comuns não podem administrar o cadastro de funções.
-   Integrantes e funções podem ser desativados logicamente, preservando
    o histórico.
-   Há possibilidade de ativar/reativar integrantes e funções.
-   O nível de acesso do integrante pode ser editado, conforme a
    interface concluída.
-   Um administrador de ministério também pode participar de outros
    ministérios.

Não ampliar essas regras além do que está registrado no Contexto Central
e no código existente.

### 7.3. Backend concluído

-   Models e relacionamentos.
-   Restrições de unicidade.
-   Validações de vínculo.
-   Permissões específicas para administradores de igreja e ministério.
-   Endpoints de gerenciamento de ministérios.
-   Endpoints de gerenciamento de integrantes.
-   Endpoints de gerenciamento de funções.
-   Desativação lógica de integrantes e funções.
-   Atribuição de múltiplas funções por integrante.

### 7.4. Frontend concluído

Estrutura registrada:

``` text
frontend/src/feature/ministries/
├── components/
├── hooks/
├── pages/
├── service.ts
└── types.ts
```

Funcionalidades concluídas:

-   Listagem e gerenciamento de ministérios.
-   Gerenciamento de integrantes por ministério.
-   Abas de integrantes ativos e inativos.
-   Cadastro de integrantes.
-   Edição de nível de acesso e múltiplas funções.
-   Ativação e desativação de integrantes.
-   Cadastro e gerenciamento de funções.
-   Abas de funções ativas e inativas.
-   Exibição das funções atribuídas nos cartões dos integrantes.
-   Ações organizadas verticalmente à direita dos cartões.

O usuário confirmou o build do frontend. A funcionalidade foi
considerada concluída.

------------------------------------------------------------------------

## 8. Cultos

**Status em 27/11/2026: regras de negócio definidas e aprovadas no
documento específico; implementação técnica pendente.**

### 8.1. Objetivo e separação conceitual

A funcionalidade permitirá que cada igreja cadastre e gerencie seus
cultos fixos e especiais.

Os cadastros serão utilizados posteriormente para gerar ocorrências
mensais e permitir a criação das escalas de cada culto.

Há duas entidades conceitualmente distintas:

-   **Cadastro de culto:** configuração permanente do culto.
-   **Ocorrência:** realização específica daquele culto em determinada
    data.

O cadastro de cultos é independente da criação das escalas. A ocorrência
preserva os dados relevantes do culto no momento em que é efetivamente
criada.

### 8.2. Tipos de culto

Existem dois tipos:

-   **Fixo:** acontece regularmente em um dia da semana.
-   **Especial:** acontece em uma data específica.

Regras:

-   Uma igreja poderá cadastrar quantos cultos desejar.
-   Não haverá restrição para cultos diferentes acontecerem no mesmo dia
    ou horário.
-   Um culto fixo possui somente um dia da semana cadastrado.
-   Se o mesmo tipo de culto acontecer em mais de um dia, deverão ser
    criados cadastros separados.
-   Cultos fixos são considerados recorrentes indefinidamente enquanto
    estiverem ativos.
-   Cultos especiais pertencem a uma data específica.

### 8.3. Dados do cadastro

Todo culto deverá possuir:

-   Nome obrigatório.
-   Tipo obrigatório: fixo ou especial.
-   Horário obrigatório.
-   Descrição opcional.
-   Status: ativo ou inativo.

Campos específicos:

**Culto fixo:** - Dia da semana obrigatório.

**Culto especial:** - Data específica obrigatória.

Os campos incompatíveis com o tipo escolhido não serão aplicáveis.

Os nomes dos cultos não precisam ser únicos. Cada cadastro possui
identificador próprio.

### 8.4. Alteração do cadastro

-   O tipo do culto não poderá ser alterado depois da criação.
-   Os demais dados poderão ser editados:
    -   Nome.
    -   Descrição.
    -   Horário.
    -   Dia da semana, para cultos fixos.
    -   Data, para cultos especiais.
-   Para transformar um culto fixo em especial ou vice-versa, deve ser
    criado um novo cadastro.
-   Alterações no cadastro não poderão modificar ocorrências ou escalas
    que já tenham sido criadas.
-   Novas ocorrências deverão utilizar os dados atualizados do cadastro.

### 8.5. Desativação e reativação

-   Não haverá exclusão definitiva pela interface.
-   Um culto poderá ser desativado e posteriormente reativado.
-   Quando desativado, não poderá ser selecionado para novas escalas.
-   Ocorrências já criadas serão preservadas.
-   Escalas existentes serão preservadas.
-   O histórico continuará disponível.
-   A desativação não deverá apagar nem modificar escalas futuras que já
    tenham sido criadas.
-   A decisão sobre o que fazer com escalas futuras existentes ficará
    sob responsabilidade da administração das escalas.
-   A desativação interrompe a geração de novas ocorrências.
-   A reativação permite que o culto volte a aparecer nas próximas
    gerações.

A conversa de continuidade de Cultos também registrou a decisão de
manter apenas a desativação lógica nesta etapa, deixando eventual
configuração adicional para o futuro. Essa decisão é consistente com a
regra específica acima de não oferecer exclusão definitiva pela
interface.

### 8.6. Cultos fixos

-   Um culto fixo possui um único dia da semana cadastrado.
-   A recorrência é indefinida enquanto o culto estiver ativo.
-   Na geração mensal, o sistema identifica todas as datas do mês
    selecionado que correspondam ao dia da semana cadastrado.
-   Exemplo: um culto fixo cadastrado para domingo deverá apresentar uma
    ocorrência candidata para cada domingo do mês selecionado.

### 8.7. Cultos especiais

-   Um culto especial deverá possuir uma data específica.
-   Poderá ser cadastrado para qualquer data futura, sem limite de
    antecedência.
-   Não será permitido cadastrar ou alterar um culto especial para uma
    data passada.
-   O culto especial aparecerá somente no mês correspondente à sua data.
-   Se a data for alterada, ocorrências já criadas não deverão ser
    modificadas.
-   Cultos especiais com datas passadas continuarão cadastrados e
    disponíveis no histórico administrativo.
-   Cultos especiais não serão desativados automaticamente quando sua
    data passar.

### 8.8. Geração mensal e seleção manual

-   A geração será realizada por mês e ano.
-   O administrador selecionará o mês desejado.
-   O sistema apresentará as ocorrências candidatas daquele período:
    -   Cultos fixos: todas as datas do mês que correspondam ao dia da
        semana cadastrado.
    -   Cultos especiais: somente os cultos cuja data pertença ao mês
        selecionado.
-   A seleção das ocorrências será manual.
-   O sistema não deverá inserir automaticamente todos os cultos na
    escala.
-   O administrador escolherá quais ocorrências deseja incluir.
-   A seleção não altera o cadastro permanente dos cultos.

A pré-visualização mensal é temporária: não deve criar registros
definitivos. Os registros definitivos serão criados somente após a
confirmação das ocorrências selecionadas.

### 8.9. Ocorrências e snapshot histórico

Uma ocorrência representa uma realização específica de um culto em
determinada data.

Quando efetivamente criada, deverá preservar no mínimo:

-   Nome do culto.
-   Tipo do culto.
-   Descrição.
-   Data da ocorrência.
-   Horário.
-   Dia da semana de referência, quando aplicável.

Alterações posteriores no cadastro não poderão modificar esses dados
históricos.

A pré-visualização mensal não cria registros definitivos. Na
confirmação, o backend deverá validar novamente os dados e criar os
registros com os snapshots correspondentes.

A estrutura definitiva de relacionamento entre ocorrência e escala
deverá respeitar a arquitetura do módulo de Escalas.

**Não definir antecipadamente constraints de unicidade ou
relacionamentos definitivos entre ocorrência e escala antes de revisar a
arquitetura de Escalas.**

### 8.10. Duplicação de cultos

Será possível duplicar um culto existente.

A duplicação deverá copiar:

-   Nome.
-   Tipo.
-   Descrição.
-   Horário.
-   Dia da semana, quando for fixo.

Para cultos especiais, será obrigatória a definição de uma nova data
antes de salvar.

A duplicação:

-   Gera um novo cadastro independente.
-   Cria o novo culto como ativo.
-   Não copia ocorrências.
-   Não copia escalas.
-   Não copia histórico.
-   Não altera o cadastro original.

### 8.11. Permissões de Cultos

**Administradores de igreja** poderão:

-   Cadastrar cultos.
-   Editar cultos.
-   Duplicar cultos.
-   Ativar cultos.
-   Desativar cultos.

**Membros comuns:** - Poderão visualizar os cultos da igreja. - Não
poderão administrar os cadastros.

**Administradores de ministério:** - Não poderão gerenciar o cadastro de
cultos. - Participarão futuramente das funcionalidades de Escalas
conforme as permissões específicas daquele módulo.

**Segurança obrigatória no backend:**

-   Verificar a igreja ativa do usuário.
-   Garantir que o culto pertence à igreja ativa.
-   Impedir acesso a cadastros de outras igrejas por manipulação de IDs.
-   Restringir operações administrativas aos administradores de igreja.
-   Não depender de controles do frontend para garantir autorização.

### 8.12. Listagem de cultos

A tela deverá apresentar todos os cultos cadastrados, incluindo
inativos.

Informações exibidas:

-   Nome.
-   Tipo.
-   Dia da semana ou data específica.
-   Horário.
-   Status.

Recursos da listagem:

-   Busca por nome.
-   Filtro por tipo.
-   Filtro por status.
-   Ordenação por nome.
-   Ordenação por dia ou data.
-   Ordenação por horário.

Ações conforme a permissão:

-   Visualizar.
-   Editar.
-   Duplicar.
-   Ativar.
-   Desativar.

Cultos inativos continuam visíveis na administração.

### 8.13. Datas, horários e fuso horário

Tipos de campo técnicos definidos:

-   `DateField` para datas.
-   `TimeField` para horários.
-   Campo numérico controlado para dia da semana.

Convenção de dia da semana do Python:

    Valor Dia
  ------- ---------------
        0 Segunda-feira
        1 Terça-feira
        2 Quarta-feira
        3 Quinta-feira
        4 Sexta-feira
        5 Sábado
        6 Domingo

A interface poderá exibir os dias em português.

Os horários serão armazenados como horários locais, sem conversão UTC
nesta funcionalidade.

Foi registrada a intenção de deixar uma configuração de fuso horário por
igreja para uma etapa futura. Não implementar agora uma configuração de
UTC/fuso por igreja sem retomar e validar o escopo dessa decisão. A
regra atual para Cultos é armazenar o horário local sem conversão UTC.

### 8.14. Isolamento por igreja

-   Todo culto deverá pertencer obrigatoriamente a uma igreja.
-   Consultas e operações devem respeitar o isolamento entre igrejas já
    adotado no projeto.
-   Nenhum usuário poderá acessar ou alterar cultos de outra igreja por
    manipulação de IDs.

### 8.15. Pontos de Cultos dependentes de Escalas

Antes de implementar definitivamente as ocorrências e sua integração,
revisar o contexto e a arquitetura de Escalas.

Ainda precisam ser compatibilizados:

1.  Estrutura da escala mensal.
2.  Possibilidade de existir mais de uma escala para a mesma igreja e
    mês.
3.  Relacionamento entre culto, ocorrência e escala.
4.  Regras para impedir ocorrências duplicadas.
5.  Possibilidade de criar escalas para meses passados.
6.  Comportamento quando os dados do culto forem alterados entre a
    pré-visualização e a confirmação.
7.  Comportamento quando a data de uma ocorrência se tornar passada
    antes da confirmação.

A regra de não duplicar uma ocorrência do mesmo culto na mesma data
deverá ser aplicada de acordo com a estrutura final do módulo de
Escalas, sem presumir antecipadamente uma constraint específica no
banco.

------------------------------------------------------------------------

## 9. Escalas e disponibilidades

### 9.1. Regras já registradas

-   As escalas serão criadas mensalmente.
-   Existem cultos fixos e especiais; cada culto possui sua própria
    definição e horário.
-   A quantidade de pessoas/posições necessárias poderá ser ajustada
    pelo líder de ministério, conforme as regras aprovadas e o fluxo do
    módulo.
-   A seleção das ocorrências de Cultos para o período será manual.
-   A criação da escala e a criação do cadastro permanente do culto são
    conceitos separados.

### 9.2. Estado

O módulo de Escalas ainda não foi implementado segundo o último estado
técnico consolidado. As regras específicas e a arquitetura completa
devem ser recuperadas do `CONTEXTO_CENTRAL.md` e de conversas anteriores
do projeto antes de sua implementação.

Não presumir: - Se pode existir mais de uma escala por igreja/mês. -
Como são distribuídos os ministérios e funções nas escalas. - Como serão
tratadas alterações, aprovações, substituições ou cancelamentos. - Como
funcionam disponibilidades e conflitos. - Qual entidade será
proprietária do relacionamento entre escala e ocorrência.

Esses pontos devem ser decididos com base no Contexto Central e em
aprovação explícita.

------------------------------------------------------------------------

## 10. Notificações

Há um aplicativo `notifications` previsto na estrutura do backend.

O módulo ainda constava como não iniciado no contexto técnico anterior.
Não há neste documento regras funcionais suficientes para definir
canais, eventos, destinatários, preferências ou comportamento. Consultar
o Contexto Central antes de iniciar.

------------------------------------------------------------------------

# PARTE II --- ARQUITETURA E IMPLEMENTAÇÃO

## 11. Arquitetura multi-igreja

Decisões arquiteturais registradas:

-   Um único backend Django.
-   Um banco de dados compartilhado por ambiente.
-   Um modelo global de usuários.
-   Múltiplas igrejas cadastradas.
-   Relacionamentos entre usuários e igrejas.
-   Isolamento dos dados e permissões no backend.

Não haverá uma conta independente para cada igreja.

O banco local é SQLite. PostgreSQL está planejado para produção. Os
modelos devem evitar dependências desnecessárias de recursos exclusivos
de um banco específico. Antes da publicação, realizar testes de
compatibilidade com PostgreSQL.

## 12. Modelo de usuário e configuração Django

-   Modelo customizado `User` baseado em `AbstractUser`.
-   Localização registrada: `backend/apps/accounts/models.py`.
-   Gerenciador personalizado em `backend/apps/accounts/managers.py`.
-   Classes/funções registradas: `UserManager`, `create_user()` e
    `create_superuser()`.
-   E-mail como identificador de autenticação.
-   Username removido.
-   Senha gerenciada pelo Django.
-   `AUTH_USER_MODEL = "accounts.User"`.
-   Compatibilidade com permissões e grupos do Django.

O usuário global não deve armazenar diretamente permissões específicas
de cada igreja ou ministério.

## 13. JWT e API

Configuração JWT registrada:

-   Access token: 60 minutos.
-   Refresh token: 7 dias.
-   `ROTATE_REFRESH_TOKENS = True`.
-   `BLACKLIST_AFTER_ROTATION = True`.
-   Aplicativo `rest_framework_simplejwt.token_blacklist`.
-   JWTAuthentication.
-   Cookie HttpOnly para refresh token.
-   Proteção CSRF nas operações de autenticação.

A configuração global do DRF foi registrada anteriormente como
`IsAuthenticatedOrReadOnly`, com `PageNumberPagination` e
`PAGE_SIZE = 20`. Endpoints privados e operações administrativas devem
definir explicitamente suas permissões. Conferir a configuração atual
antes de alterá-la.

## 14. Core

Foi criada a permissão reutilizável:

`backend/apps/core/permissions/admin_permissions.py`

Classe registrada:

-   `IsSystemMaster`: permite acesso somente a usuários autenticados com
    `is_superuser=True`.

A permissão deverá continuar sendo reutilizada para operações
administrativas globais quando aplicável. Não confundir essa permissão
com as permissões de Administrador de Igreja ou de Ministério.

## 15. Frontend --- arquitetura e autenticação

### 15.1. Organização

-   `src/app`: configuração global, providers, rotas e layouts.
-   `src/assets`: recursos estáticos.
-   `src/feature`: funcionalidades organizadas por domínio.
-   `src/shared`: componentes, serviços e recursos compartilhados.

### 15.2. Tema e layout

Implementações registradas:

-   Tema claro e escuro.
-   `ThemeProvider` em `src/app/providers/ThemeProvider.tsx`.
-   Alternância global e persistência da preferência em localStorage.
-   `MainLayout`, Sidebar e Header.
-   Navegação com React Router.
-   Responsividade inicial.

### 15.3. Autenticação no frontend

Estrutura registrada:

``` text
src/
├── app/
│   └── providers/
│       └── AuthProvider.tsx
├── feature/
│   └── auth/
│       ├── components/
│       │   └── LoginForm.tsx
│       ├── hooks/
│       │   └── useAuth.ts
│       ├── pages/
│       │   └── LoginPage.tsx
│       ├── auth.service.ts
│       └── auth.types.ts
└── shared/
    └── services/
        └── api/
            ├── api.ts
            ├── token.ts
            ├── interceptors.ts
            └── session.ts
```

Implementações registradas:

-   Serviço Axios centralizado.
-   Access token armazenado em memória.
-   Interceptors para adicionar Authorization.
-   Renovação automática do access token.
-   Fila de requisições durante a renovação.
-   Tratamento de expiração da sessão.
-   AuthProvider global.
-   Hook `useAuth`.
-   Login e logout.
-   Proteção de rotas autenticadas.
-   Proteção da rota de login para usuários já autenticados.
-   Redirecionamento para a página originalmente solicitada após login.

Fluxos manuais confirmados pelo usuário:

-   Login.
-   Proteção de páginas privadas.
-   Redirecionamento para login quando não autenticado.
-   Redirecionamento após autenticação.
-   Impedimento de acesso ao login quando autenticado.
-   Logout.
-   Redirecionamento após logout.
-   Bloqueio de rotas privadas após logout.

### 15.4. Páginas e Header

Páginas iniciais registradas:

-   Dashboard.
-   Igrejas.
-   Ministérios.
-   Cultos.
-   Escalas.

As páginas iniciais foram criadas como estrutura e devem ser avaliadas
pelo código atual para determinar seu estado real.

O Header possui estrutura visual de notificações, identificação da
conta, botão de logout e alternância de tema. No contexto de 11/11/2026,
constava a orientação de substituir o texto estático da conta pelo nome
completo do usuário autenticado. O estado dessa alteração precisa ser
confirmado no código atual; não presumir que permanece pendente ou que
foi concluída.

------------------------------------------------------------------------

## 16. Padrões obrigatórios de desenvolvimento

O assistente deve atuar como arquiteto de software e desenvolvedor
sênior especializado em Django, Python, React e TypeScript.

### 16.1. Processo de trabalho

1.  Desenvolver incrementalmente, em etapas pequenas.
2.  Explicar o objetivo de cada etapa.
3.  Apresentar decisões arquiteturais antes de implementações
    importantes.
4.  Consultar o código existente antes de criar ou alterar arquivos.
5.  Informar o caminho exato de cada arquivo.
6.  Fornecer o conteúdo completo dos arquivos que precisem ser
    substituídos.
7.  Fornecer comandos prontos para PowerShell.
8.  Explicar como testar.
9.  Não presumir que arquivos ou configurações existem sem confirmação.
10. Respeitar a estrutura de diretórios existente.
11. Implementar validações no backend.
12. Garantir isolamento de dados entre igrejas e ministérios.
13. Criar testes automatizados para funcionalidades importantes.
14. Não avançar enquanto houver erros relevantes.
15. Não antecipar funcionalidades futuras sem necessidade.
16. Não misturar sugestões com decisões aprovadas.
17. Explicar os motivos das decisões técnicas.
18. Preservar configurações existentes que não precisem ser modificadas.
19. Não executar migrações destrutivas sem analisar o estado atual do
    banco.
20. Aguardar a confirmação do usuário antes de avançar para a etapa
    seguinte.

### 16.2. Formato de cada etapa

1.  Explicar o objetivo.
2.  Apresentar a arquitetura envolvida.
3.  Informar os arquivos que serão criados ou modificados.
4.  Fornecer códigos completos.
5.  Fornecer comandos de execução.
6.  Explicar como testar.
7.  Aguardar a confirmação do usuário.

### 16.3. Padrão de código frontend

Preferir:

-   `const` com arrow functions.
-   Exports nomeados.
-   TypeScript com tipagem explícita.
-   Componentes organizados por feature.
-   Serviços separados da apresentação.

### 16.4. Padrão de código backend

-   Seguir os padrões Django e Django REST Framework.
-   Separar models, serializers, views, permissions e services quando
    necessário.
-   Criar testes para regras e comportamentos importantes.
-   Validar no backend toda operação que envolva autorização,
    integridade ou escopo de igreja/ministério.

------------------------------------------------------------------------

# PARTE III --- ESTADO, PENDÊNCIAS E RISCOS

## 17. Estado consolidado por módulo

  -----------------------------------------------------------------------
  Módulo/área             Estado conhecido        Observações
  ----------------------- ----------------------- -----------------------
  Fundação Django         Concluída inicialmente  Estrutura modular,
                                                  configurações, banco
                                                  local e Admin
                                                  registrados

Accounts/backend          Implementado            Usuário customizado, 
                                                  cadastro e autenticação JWT.
                                                  Revisar integração com cadastro de integrantes.

  Autenticação frontend   Implementada e testada  Login, logout,
                          manualmente             renovação e rotas
                                                  protegidas

  Core                    Concluído inicialmente  `IsSystemMaster`

  Churches                Concluído               Modelos, API e vínculos de usuários com igrejas.

  Testes de Churches      19 testes aprovados     Resultado registrado no
                                                  contexto de 11/11/2026

  Ministries/backend      Concluído               Models, validações,
                                                  permissões e endpoints

  Ministries/frontend     Concluído               Gestão de ministérios,
                                                  integrantes e funções

  Build frontend após     Confirmado pelo usuário Não equivale a
  Ministérios                                     confirmar um novo build
                                                  após alterações futuras

  Services/Cultos         Implementado	          Cadastro, edição, desativação,
                                                  reativação, duplicação e configuração padrão.

  Occurrences             Modelagem definitiva    Depende da arquitetura
                          pendente                de Escalas

  Schedules               Parcialmente            Ocorrências mensais, configuração de ministérios
                          implementado            e funções por ocorrência e configuração padrão dos cultos. 
                                                  Distribuição de pessoas ainda pendente.

  Disponibilidades        Pendente                Regras detalhadas e implementação ainda pendentes.

  Notifications           Ainda não iniciado no   Regras não consolidadas
                          estado registrado       aqui

  PostgreSQL produção     Pendente                SQLite permanece no
                                                  desenvolvimento local
  -----------------------------------------------------------------------

O estado acima é a última situação documentada, não uma inspeção
automática do repositório. Confirmar no código antes de fazer
alterações.

## 18. Pendências técnicas conhecidas

1. Revisar o fluxo atual de cadastro de integrantes de igrejas e sua integração com contas de usuário.
2. Garantir que todo integrante cadastrado possua uma conta no Revezo, conforme a decisão aprovada em 07/12/2026.
3. Verificar como o sistema identifica contas existentes e evita duplicidade ao cadastrar integrantes.
4. Revisar os modelos e relacionamentos atuais de Accounts, Churches e Ministries antes de propor alterações.
5. Definir e implementar a distribuição de pessoas nas escalas, considerando as regras já aprovadas.
6. Definir as regras detalhadas de disponibilidade.
7. Implementar a revisão administrativa e a publicação das escalas.
8. Implementar a área do integrante para consulta de escalas e gerenciamento de indisponibilidades.
9. Definir e implementar confirmações de participação.
10. Definir e implementar solicitações de troca e substituição.
11. Implementar histórico e auditoria das alterações relevantes.
12. Revisar testes automatizados e cobertura das regras de negócio.
13. Revisar configurações de segurança e variáveis de ambiente antes da produção.
14. Preparar e testar compatibilidade com PostgreSQL.

## 19. Questões explicitamente adiadas ou que exigem confirmação

As questões abaixo não devem ser resolvidas por suposição:

### 19.1. Integração de Ocorrência com Escala

-   Pode existir mais de uma escala para a mesma igreja e mês?
-   Qual é a estrutura final da escala mensal?
-   Como será o relacionamento entre culto, ocorrência e escala?
-   Como impedir duplicidade de ocorrência sem impor uma constraint
    incompatível com a arquitetura?
-   Será permitido criar escalas para meses passados?
-   O que acontece se o cadastro do culto mudar entre a pré-visualização
    e a confirmação?
-   O que acontece se a data de uma ocorrência se tornar passada antes
    da confirmação?

### 19.2. Fuso horário

-   Regra atual de Cultos: horário local armazenado sem conversão UTC.
-   Foi mencionada uma configuração de fuso horário por igreja para o
    futuro.
-   Escopo, interface e comportamento dessa configuração futura ainda
    não estão definidos neste contexto.
-   Não implementar conversão UTC nem configuração de fuso por igreja
    agora sem aprovação específica.

### 19.3. Escalas futuras após desativação de culto

-   A desativação do culto não altera ocorrências ou escalas já criadas,
    inclusive futuras.
-   A decisão sobre escalas futuras existentes pertence à administração
    do módulo de Escalas.
-   Não cancelar, apagar ou alterar automaticamente essas escalas ao
    desativar o culto.

### 19.4. Revalidação na confirmação

-   O backend deve revalidar os dados no momento da confirmação.
-   As regras exatas para mudanças ocorridas entre pré-visualização e
    confirmação ainda precisam ser compatibilizadas com Escalas.
-   Não criar ocorrências definitivas durante a pré-visualização.

### 19.5. Regras gerais ainda não consultadas nesta consolidação

O arquivo completo `docs/CONTEXTO_CENTRAL.md` não foi anexado junto ao
pedido atual. Este documento preserva as regras disponíveis no histórico
e no documento específico de Cultos, mas não substitui a leitura do
Contexto Central. O próximo chat deve consultá-lo antes de implementar
regras de negócio adicionais, especialmente Escalas, disponibilidades e
permissões.

------------------------------------------------------------------------

# PARTE IV --- INSTRUÇÕES PARA O PRÓXIMO CHAT

## 20. INSTRUÇÕES PARA O PRÓXIMO CHAT

O próximo desenvolvimento deverá continuar pelo fluxo de cadastro de integrantes e pela distribuição de pessoas nas escalas.

### 20.1. Estado atual

- A fundação técnica, autenticação, igrejas e ministérios estão implementados.
- O módulo de Cultos está implementado.
- A geração mensal de ocorrências está implementada.
- A configuração padrão dos cultos está implementada.
- A configuração de ministérios e funções por ocorrência está implementada.
- A distribuição automática ou assistida de pessoas nas escalas ainda não foi concluída.
- A disponibilidade dos integrantes ainda precisa ser definida e implementada.
- Revisão, publicação, confirmações e trocas ainda estão pendentes.

### 20.2. Nova regra obrigatória

Em 07/12/2026 foi aprovada a obrigatoriedade de conta de usuário para toda pessoa cadastrada como integrante de uma igreja.

A regra anterior que permitia integrantes sem conta foi substituída.

Antes de implementar a distribuição:

1. Consultar o Contexto Central atualizado.
2. Revisar os modelos atuais de Accounts, Churches e Ministries.
3. Revisar o fluxo de cadastro e vinculação de integrantes.
4. Verificar se o sistema já permite criar uma conta ou vincular uma conta existente no cadastro de integrantes.
5. Identificar eventuais divergências entre a regra aprovada e a implementação atual.
6. Apresentar a proposta de correção do cadastro, se necessária.

### 20.3. Próxima funcionalidade: distribuição de pessoas nas escalas

Depois da revisão do cadastro:

1. Revisar os modelos, serializers, views, permissões e serviços atuais de Schedules.
2. Revisar a estrutura das ocorrências e dos requisitos de funções.
3. Identificar como os integrantes e suas funções ministeriais podem ser consultados.
4. Apresentar a arquitetura proposta para a distribuição.
5. Separar regras já aprovadas de decisões que ainda precisam de confirmação.
6. Implementar a funcionalidade em entregas completas, com backend, frontend e testes necessários.

A distribuição deverá considerar disponibilidade, funções habilitadas e histórico de participações, respeitando as permissões e os vínculos ativos.

Não presumir regras de equilíbrio, prioridade, intervalo mínimo entre escalas ou outros critérios ainda não aprovados.

### 20.4. Regras de continuidade

- Não reiniciar funcionalidades concluídas.
- Não presumir que a documentação representa exatamente o código atual.
- Consultar a versão atual da branch main antes de propor alterações.
- Não escrever ou alterar arquivos remotamente no GitHub.
- Entregar conjuntos completos de alterações por funcionalidade.
- Não apresentar arquivos isolados quando a implementação depender de outros arquivos.
- Validar permissões e integridade no backend.
- Preservar dados históricos.
- Não transformar sugestões técnicas em decisões de negócio sem aprovação.
- Informar os caminhos dos arquivos e comandos PowerShell.
- Aguardar o teste do usuário antes de avançar para a próxima entrega.

### 20.5. Mensagem de retomada sugerida

"Vamos continuar o Revezo pela implementação do módulo Cultos. Leia o
`CONTEXTO_CONTINUIDADE.md` e o `docs/CONTEXTO_CENTRAL.md`. As regras de
Cultos já estão aprovadas, mas a implementação técnica está pendente.
Primeiro vamos analisar o código atual de Ministérios, Churches e
Services, além das regras de Escalas, antes de propor a modelagem. Não
escreva código até concluir essa análise e apresentar a arquitetura da
primeira etapa."

------------------------------------------------------------------------

## 21. Histórico das fontes utilizadas nesta consolidação

Este documento foi consolidado a partir de:

1.  Contexto técnico de continuidade recebido anteriormente, com estado
    de autenticação, Django, Churches, testes e próximos passos.
2.  Contexto de continuidade de 11/11/2026, com atualização de
    autenticação, integração React, estrutura frontend e estado de
    Ministérios.
3.  Atualização fornecida pelo usuário informando a conclusão de
    Ministérios no backend e frontend, build confirmado e início de
    Cultos.
4.  Documento específico "CONTEXTO DE CONTINUIDADE --- REVEZO /
    Funcionalidade em desenvolvimento: Cultos", recebido em 27/11/2026,
    incorporado nas regras de Cultos.
5.  Histórico disponível das conversas do projeto, incluindo decisões
    registradas sobre conta global, igrejas, ministérios, cultos fixos e
    especiais, escalas mensais, ajuste da quantidade de posições pelo
    líder de ministério e adiamento de configuração de fuso horário.

**Limitação documental:** o `CONTEXTO_CENTRAL.md` completo e o
repositório atual não foram fornecidos nesta solicitação. Portanto, este
arquivo não declara que substitui ou contém integralmente regras que só
estejam nesses materiais. O próximo chat deve consultá-los antes de
implementar regras adicionais.

------------------------------------------------------------------------

**FIM DO CONTEXTO_CONTINUIDADE.md**
