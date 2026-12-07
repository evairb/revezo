# CONTEXTO CENTRAL

## Sistema de Escalas para Igrejas

**Documento oficial de regras de negócio e decisões aprovadas**\
**Versão:** 1.0\
**Última consolidação:** 30/11/2026

------------------------------------------------------------------------

## 1. Objetivo do projeto

Desenvolver um sistema web para gerenciamento de igrejas, membros,
ministérios, funções, cultos e distribuição de escalas de voluntários.

O sistema deverá permitir que os administradores organizem a estrutura
da igreja, cadastrem membros, configurem os ministérios participantes de
cada culto, definam as necessidades de cada ministério e gerem escalas
mensais.

O desenvolvimento será incremental. Novas regras serão definidas e
aprovadas conforme o sistema evoluir.

## 2. Tecnologias e ambiente

### 2.1 Tecnologias definidas

-   **Backend:** Python.
-   **Framework backend:** Django.
-   **API:** Django REST Framework.
-   **Frontend:** React.
-   **Linguagem frontend:** TypeScript.
-   **Ferramenta de build:** Vite.
-   **Banco de dados:** PostgreSQL.
-   **Ambiente do banco:** Docker.
-   **Editor:** Visual Studio Code.
-   **Controle de versão:** Git.

### 2.2 Ambiente de desenvolvimento

O desenvolvimento será realizado localmente em um computador com
Windows. As ferramentas necessárias já estão instaladas.

A estrutura inicial planejada é:

``` text
sistema-escalas/
├── backend/
│   ├── config/
│   ├── apps/
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
├── infrastructure/
│   └── docker-compose.yml
├── docs/
│   └── CONTEXTO_CENTRAL.md
└── README.md
```

Essa estrutura é uma organização técnica inicial e poderá evoluir sem
alterar as regras de negócio.

## 3. Estrutura administrativa e permissões

Existem dois níveis administrativos e um perfil de membro.

### 3.1 Administrador da igreja

É responsável pela administração geral da igreja.

Permissões aprovadas:

-   Gerenciar a estrutura da igreja.
-   Cadastrar e gerenciar ministérios.
-   Cadastrar administradores de ministérios.
-   Gerenciar as funções de todos os ministérios da sua igreja.
-   Possuir visão administrativa global.
-   Visualizar todas as escalas da igreja.

### 3.2 Administrador de ministério

É responsável pela administração de um ou mais ministérios nos quais
recebeu essa permissão.

Permissões aprovadas:

-   Administrar seu próprio ministério.
-   Adicionar membros já cadastrados na igreja ao ministério.
-   Gerenciar os integrantes e as funções do próprio ministério.
-   Criar e gerenciar funções pertencentes ao próprio ministério.
-   Configurar as necessidades do ministério em cada culto.
-   Administrar as escalas do próprio ministério.
-   Visualizar somente as informações administrativas dos ministérios
    sob sua responsabilidade.

Um administrador de ministério também poderá participar de outros
ministérios como membro comum. A condição de administrador em um
ministério não concede automaticamente permissões administrativas nos
demais.

### 3.3 Membro comum

Um membro poderá:

-   Visualizar suas próprias escalas.
-   Consultar datas e horários dos cultos.
-   Informar sua disponibilidade.
-   Atualizar sua disponibilidade.
-   Solicitar troca ou substituição em uma escala.
-   Consultar seu histórico de participação.

Membros comuns não podem gerenciar o cadastro de funções.

### 3.4 Escopo das permissões

-   As permissões administrativas devem ser verificadas no backend.
-   Administradores de ministério não devem acessar informações
    administrativas de ministérios alheios.
-   Administradores da igreja possuem visão administrativa global dentro
    da própria igreja.
-   Um usuário poderá acumular diferentes condições de participação e
    administração conforme seus vínculos.

## 4. Cadastro de membros e acesso ao sistema

O cadastro de integrantes de uma igreja deverá estar obrigatoriamente vinculado a uma conta de usuário do Revezo.

Regras aprovadas:

- Toda pessoa cadastrada como integrante de uma igreja deverá possuir uma conta no Revezo.
- Não será permitido manter integrantes de uma igreja sem vínculo com uma conta de usuário.
- Cada pessoa deverá possuir uma única conta global no Revezo.
- A mesma conta poderá participar de diferentes igrejas.
- Uma pessoa não poderá possuir cadastros duplicados na mesma igreja.
- O cadastro de um integrante deverá permitir vincular uma conta que já exista ou criar uma nova conta para a pessoa.
- Antes de criar uma nova conta, o sistema deverá verificar se já existe uma conta correspondente, evitando duplicidade.
- Um membro poderá participar de vários ministérios da mesma igreja.
- Um membro poderá exercer funções diferentes em cada ministério.
- Um vínculo ministerial poderá ser encerrado sem excluir o cadastro da pessoa nem sua conta.
- A conta de usuário será a identidade utilizada para autenticação, acesso às escalas e gerenciamento da disponibilidade.
- Todo integrante escalado deverá conseguir visualizar suas próprias participações e escalas.
- Todo integrante deverá conseguir informar e atualizar suas indisponibilidades.
- O sistema deverá permitir que o integrante acompanhe as alterações relacionadas às suas escalas, conforme as regras de publicação e histórico que serão detalhadas posteriormente.
- Somente integrantes com vínculo ativo no ministério poderão ser selecionados para novas atribuições daquele ministério.
- A desativação de um vínculo ministerial deverá preservar o histórico de participações anteriores.

A conta de usuário é global, enquanto os vínculos com igrejas e ministérios determinam a participação e as permissões da pessoa em cada instituição.

A estrutura de cadastro de integrantes deverá utilizar o vínculo com a conta de usuário, evitando manter uma entidade independente de pessoa apenas para permitir a participação nas escalas.

## 5. Ministérios

-   A igreja poderá possuir vários ministérios.
-   Um membro poderá participar de vários ministérios.
-   A entrada e a saída de um membro de um ministério devem ser tratadas
    como alterações no vínculo ministerial, sem apagar o cadastro geral
    da pessoa.
-   Cada ministério terá sua própria administração e seus próprios
    integrantes, funções e configurações de escala.
-   O administrador de ministério terá autonomia restrita ao ministério
    sob sua responsabilidade.

## 6. Funções dos ministérios

### 6.1 Cadastro e propriedade das funções

-   Cada ministério pode possuir várias funções cadastradas.
-   As funções pertencem exclusivamente ao ministério em que foram
    criadas.
-   As funções são reutilizadas posteriormente na elaboração das
    escalas.
-   Não há quantidade fixa de pessoas vinculada ao cadastro da função.

### 6.2 Atribuição de funções aos integrantes

-   Um integrante pode possuir múltiplas funções dentro do mesmo
    ministério.
-   A edição de um integrante permite configurar conjuntamente seu nível
    de acesso e suas funções no ministério.
-   As funções de um integrante são vinculadas ao seu relacionamento com
    o ministério correspondente.

### 6.3 Permissões para gerenciar funções

-   Administradores de ministério podem gerenciar as funções do próprio
    ministério.
-   Administradores de igreja podem gerenciar as funções de todos os
    ministérios da sua igreja.
-   Membros comuns não podem gerenciar o cadastro de funções.
-   Administradores de ministério não podem gerenciar funções de outros
    ministérios, salvo se também possuírem a permissão administrativa
    correspondente no escopo da igreja.

### 6.4 Edição, desativação e reativação

-   Funções podem ser editadas.
-   Funções podem ser desativadas.
-   Funções desativadas podem ser reativadas.
-   A desativação não exclui a função nem apaga suas atribuições
    históricas.
-   O histórico de participações e escalas anteriores deverá permanecer
    preservado.
-   Uma função desativada não deverá ser disponibilizada para novas
    atribuições em escalas, salvo se for reativada.

### 6.5 Quantidade necessária por função

-   A quantidade de pessoas necessárias para cada função será definida
    individualmente em cada escala.
-   Essa quantidade não será definida no cadastro permanente da função.
-   A mesma função poderá exigir quantidades diferentes em cultos ou
    escalas diferentes.

## 7. Cultos e eventos

Existem dois tipos de cultos: fixos e especiais.

### 7.1 Cultos fixos

Possuem recorrência definida.

Exemplos:

-   Domingo às 10h.
-   Domingo às 19h.
-   Quarta-feira às 20h.

Os cultos fixos terão configuração de recorrência e deverão gerar suas
ocorrências nos períodos correspondentes.

### 7.2 Cultos especiais

São eventos pontuais, com data e horário específicos.

Exemplos:

-   Conferências.
-   Vigílias.
-   Cultos comemorativos.
-   Eventos especiais.

### 7.3 Dados dos cultos

Cada culto/ocorrência deverá possuir:

-   Nome.
-   Tipo.
-   Data.
-   Horário inicial.
-   Horário final.
-   Status.

Cultos fixos também terão configuração de recorrência.

## 8. Ministérios participantes dos cultos

Cada culto terá sua própria configuração de ministérios participantes.

Regras:

-   Nem todos os ministérios precisam participar de todos os cultos.
-   A configuração será individual para cada culto.
-   Somente os ministérios selecionados participarão da geração daquela
    escala.

## 9. Necessidades de cada culto

Cada administrador de ministério terá autonomia para configurar as
necessidades do seu ministério em cada culto.

Poderá:

-   Selecionar as funções necessárias.
-   Definir a quantidade de pessoas por função.
-   Aumentar ou diminuir quantidades.
-   Incluir ou retirar funções daquele culto.

As quantidades serão independentes entre os cultos.

**Exemplo --- Culto de domingo às 19h, Ministério de Louvor:**

-   Vocal: 3 pessoas.
-   Tecladista: 1 pessoa.
-   Violonista: 1 pessoa.
-   Baterista: 1 pessoa.

Outro culto poderá ter quantidades diferentes.

A necessidade é definida na configuração da escala/culto, e não no
cadastro permanente da função.

## 10. Geração das escalas

As escalas serão geradas mensalmente.

### 10.1 Fluxo previsto

1.  O administrador seleciona o mês.
2.  O sistema identifica os cultos fixos do período.
3.  O sistema identifica os cultos especiais cadastrados.
4.  O sistema identifica os ministérios participantes de cada culto.
5.  O sistema consulta as necessidades de cada ministério.
6.  O sistema executa a distribuição automática.
7.  O administrador revisa e ajusta as escalas.
8.  As escalas são publicadas para os membros.

### 10.2 Critérios previstos para distribuição

A geração deverá considerar:

-   Disponibilidade dos membros.
-   Funções que cada membro pode exercer no ministério.
-   Histórico de participações.
-   Regras de distribuição que serão detalhadas e aprovadas
    posteriormente.

Quando não houver pessoas suficientes, o sistema deverá informar as
vagas não preenchidas.

A publicação deverá acontecer somente após revisão administrativa.

## 11. Múltiplas funções no mesmo culto

Um membro poderá exercer mais de uma função no mesmo culto.

Exemplo:

**João:** - Vocalista. - Violonista.

O algoritmo poderá escalar João para as duas funções no mesmo culto,
desde que esteja habilitado e disponível.

Cada participação deverá ser registrada individualmente.

## 12. Disponibilidade e trocas

-   Os membros poderão informar suas disponibilidades.
-   Os membros poderão atualizar suas disponibilidades.
-   Os membros poderão solicitar trocas ou substituições de escalas pelo
    sistema.

As regras detalhadas de aprovação e processamento dessas solicitações
ainda serão definidas.

## 13. Princípios arquiteturais aprovados

A implementação deverá respeitar os seguintes princípios:

-   Manter uma conta global de usuário para cada pessoa cadastrada como integrante de uma igreja, separando a identidade de autenticação dos vínculos institucionais e ministeriais.
-   Utilizar relacionamentos que permitam múltiplos ministérios por
    membro.
-   Manter permissões administrativas por escopo.
-   Garantir isolamento dos dados entre ministérios.
-   Validar permissões no backend.
-   Manter histórico das alterações relevantes.
-   Evitar duplicação de informações.
-   Desenvolver módulos independentes e organizados.
-   Preservar dados históricos quando vínculos ou funções forem
    desativados ou encerrados.

## 14. Decisões ainda pendentes

Os itens abaixo ainda não possuem regras completas aprovadas. Não devem
ser tratados como decisões definitivas:

-   Estratégia detalhada de autenticação e recuperação de senha.
-   Regras detalhadas de disponibilidade.
-   Algoritmo de distribuição equilibrada.
-   Regras de aprovação de trocas.
-   Confirmação de participação nas escalas.
-   Notificações.
-   Histórico e auditoria em nível detalhado.
-   Publicação e alterações de escalas já publicadas.
-   Regras detalhadas para tratamento de conflitos e indisponibilidades.
-   Política detalhada de edição de ocorrências de cultos fixos já
    utilizadas em escalas.

## 15. Orientações para o desenvolvimento

Atuar como arquiteto de software e desenvolvedor experiente em Django,
Python, React e TypeScript.

1.  Desenvolver incrementalmente.
2.  Não tentar implementar todo o sistema de uma vez.
3.  Antes de implementar funcionalidades importantes, apresentar a
    proposta de arquitetura.
4.  Respeitar todas as regras aprovadas neste documento.
5.  Identificar conflitos entre novas solicitações e regras existentes.
6.  Sugerir melhorias técnicas sem transformar sugestões em decisões
    automaticamente.
7.  Escrever código organizado, reutilizável e de fácil manutenção.
8.  Priorizar segurança e validação de permissões no backend.
9.  Utilizar boas práticas de Django e TypeScript.
10. Atualizar este Contexto Central quando novas decisões forem
    aprovadas.

## 16. Diretriz para manutenção deste documento

Este documento é a referência oficial das regras de negócio e decisões
aprovadas do projeto.

Quando uma nova regra for aprovada:

1.  Identificar a seção afetada.
2.  Incorporar a nova regra sem apagar decisões anteriores que continuem
    válidas.
3.  Resolver explicitamente eventuais conflitos entre regras antigas e
    novas.
4.  Atualizar a data e a versão do documento.
5.  Manter sugestões e decisões pendentes claramente separadas das
    regras aprovadas.

Nenhuma sugestão técnica ou hipótese deverá ser registrada como regra de
negócio aprovada sem confirmação explícita.

------------------------------------------------------------------------

**Fim do documento --- Contexto Central do Sistema de Escalas para
Igrejas.**
