# Changelog — Revezo

Todas as alterações relevantes deste projeto serão documentadas neste arquivo.

O formato segue uma organização inspirada no [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e utiliza versionamento semântico (SemVer).

---

## [Em desenvolvimento]

### Decisões de negócio

Aprovação da obrigatoriedade de conta de usuário para toda pessoa cadastrada como integrante de uma igreja.

Definição de que o cadastro de integrantes deverá permitir vincular uma conta existente ou criar uma nova conta.

Substituição da regra anterior que permitia integrantes sem conta.

Confirmação de que integrantes escalados deverão ter acesso às próprias escalas e à gestão de suas indisponibilidades.

Observação: estas são decisões aprovadas. A revisão e adequação técnica dos fluxos existentes ainda estão pendentes.

### Adicionado

#### Gerenciamento de membros da igreja

- Implementação da listagem de membros ativos e inativos.
- Separação dos membros em abas, com contagem de registros.
- Cadastro de novas pessoas diretamente na igreja.
- Vinculação de usuários que já possuem conta no sistema.
- Página individual de detalhes do membro.
- Exibição das informações do vínculo com a igreja.
- Implementação da desativação e reativação de vínculos, preservando o histórico.
- Alteração da função do membro entre Membro e Administrador da Igreja.
- Separação entre permissões administrativas da igreja e dos ministérios.

#### Melhorias de interface — Membros

- Navegação para os detalhes do membro ao selecionar um registro.
- Ajuste dos estados vazios das abas de membros ativos e inativos.
- Disponibilização do modal de cadastro e vinculação pelo cabeçalho, independentemente da aba selecionada.

#### Gerenciamento de ministérios

- Implementação do cadastro, edição e desativação de ministérios.
- Gerenciamento de integrantes por ministério.
- Diferenciação entre membros e administradores de ministério.
- Inclusão e remoção lógica de integrantes, preservando o histórico.
- Implementação do gerenciamento de funções específicas de cada ministério.
- Cadastro, edição, desativação e reativação de funções.
- Possibilidade de atribuir múltiplas funções a um integrante.
- Edição conjunta do nível de acesso e das funções do integrante.
- Preservação das atribuições históricas de funções desativadas.
- Implementação de telas específicas para gerenciamento de integrantes e funções.
- Adequação da interface para visualização das funções atribuídas aos integrantes.

---

## [0.1.0] - 2026-11-05

### Adicionado

#### Estrutura e configuração

- Fundação do projeto com backend Django e Django REST Framework.
- Organização do backend em aplicativos independentes dentro de `apps/`.
- Configuração inicial para desenvolvimento local com SQLite.
- Configuração do projeto para futura utilização de PostgreSQL em produção.

#### Contas e autenticação

- Criação do modelo de usuário personalizado (`User`).
- Utilização do e-mail como identificador único de autenticação.
- Implementação do `UserManager` para criação de usuários e superusuários.
- Configuração do Django Admin para o modelo personalizado.
- Integração com autenticação JWT utilizando Simple JWT.
- Configuração de tokens de acesso e atualização.
- Rotação de refresh tokens e blacklist.
- Endpoint para obtenção de tokens.
- Endpoint para atualização de tokens.
- Endpoint para blacklist de tokens.
- Endpoint `/api/auth/me/` para consulta do usuário autenticado.
- Serializer para exposição dos dados básicos do usuário.

#### Core e permissões

- Criação da permissão `IsSystemMaster`.
- Restrição de operações administrativas globais ao Administrador Master.

#### Igrejas e vínculos

- Criação do modelo `Church`.
- Criação do modelo `ChurchMembership`.
- Suporte a uma conta global vinculada a múltiplas igrejas.
- Restrição de duplicidade de vínculos entre usuários e igrejas.
- Proteção contra exclusão de igrejas ou usuários que possuam vínculos.
- Configuração do Django Admin para gerenciamento de igrejas pelo Master.
- Criação dos serializers de igrejas e vínculos.
- Implementação da API de gerenciamento de igrejas.
- Implementação da API de gerenciamento de vínculos.
- Restrição das operações de gerenciamento ao Administrador Master.
- Validação de usuários e igrejas ativos na criação de vínculos.

### Testes

- Testes dos modelos de igrejas e vínculos.
- Testes de permissões da API de igrejas.
- Testes de criação, consulta, atualização e desativação de igrejas.
- Testes de criação, consulta e desativação de vínculos.
- Testes de restrições de duplicidade e integridade dos vínculos.

### Observações

- O cadastro de usuários pela API (`/api/auth/register/`) ainda não foi implementado.
- O cadastro de usuários pode ser realizado pelo Django Admin.
- Os testes mais recentes dos vínculos de igreja devem ser confirmados antes de considerar essa etapa concluída.
- A integração completa com o frontend React ainda deve ser consolidada.

---

## Próximas versões previstas

### [0.2.0] - Planejada

**Contas e autenticação**

- Cadastro de usuários pela API.
- Evolução das funcionalidades de contas e autenticação.

### [0.3.0] - Planejada

**Estrutura ministerial**

- Implementação e consolidação da estrutura de ministérios.
- Implementação dos vínculos de usuários com ministérios.
- Regras de permissões e responsabilidades ministeriais.

### Versões futuras

- Gerenciamento de cultos.
- Gerenciamento de escalas mensais.
- Regras de disponibilidade e participação.
- Notificações.
- Integração completa com o frontend React.
- Evolução das funcionalidades administrativas e operacionais.

---

## Convenções de versionamento

- **MAJOR:** alterações incompatíveis com versões anteriores.
- **MINOR:** inclusão de novas funcionalidades mantendo compatibilidade.
- **PATCH:** correções de erros e pequenas melhorias compatíveis.

Funcionalidades em desenvolvimento só serão incorporadas a uma versão numerada após sua conclusão e validação.

