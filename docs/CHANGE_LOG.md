

# CHANGE LOG — Revezo

Registro cronológico das funcionalidades, melhorias e decisões implementadas no projeto Revezo.

## Funcionalidades implementadas

### Autenticação e contas
- Implementação de autenticação por e-mail e senha.
- Implementação de autenticação utilizando JWT.
- Implementação de renovação de tokens por cookie HttpOnly.
- Estrutura de conta global, permitindo que um usuário participe de diferentes igrejas.
- Cadastro de novas contas e vinculação a igrejas.
- Vinculação de contas existentes a novas igrejas.
- Validação para evitar duplicidade de contas e vínculos institucionais.

### Gerenciamento de igrejas
- Cadastro e gerenciamento de igrejas.
- Gerenciamento de integrantes e administradores.
- Controle de vínculos entre usuários e igrejas.
- Implementação de permissões administrativas no âmbito da igreja.

### Gerenciamento de ministérios
- Implementação do cadastro, edição e desativação de ministérios.
- Gerenciamento de integrantes por ministério.
- Diferenciação entre membros e administradores de ministério.
- Inclusão e remoção lógica de integrantes, preservando o histórico.
- Implementação do gerenciamento de funções específicas de cada ministério.
- Cadastro, edição, desativação e reativação de funções.
- Associação de múltiplas funções a um mesmo integrante.
- Controle de permissões administrativas por ministério.

### Gerenciamento de cultos
- Implementação do cadastro, edição e gerenciamento de cultos.
- Suporte a cultos fixos e especiais.
- Definição de dia da semana para cultos fixos.
- Definição de data específica para cultos especiais.
- Cadastro de horário e descrição opcional.
- Ativação e desativação de cultos, preservando o histórico.
- Implementação da duplicação de cultos.
- Duplicação das configurações padrão do culto.
- Separação entre o cadastro permanente do culto e suas ocorrências.

### Geração mensal de ocorrências
- Implementação da prévia mensal de ocorrências.
- Identificação automática de cultos fixos e especiais no período selecionado.
- Seleção manual das ocorrências que serão geradas.
- Validação dos dados no backend antes da criação.
- Geração das ocorrências selecionadas para o mês.
- Preservação de snapshots dos dados do culto em cada ocorrência.

### Configuração de ministérios por ocorrência
- Implementação do gerenciamento de ministérios participantes de cada ocorrência.
- Possibilidade de definir