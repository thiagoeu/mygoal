# Spec Delta

## Purpose

Permite que cada pessoa crie uma conta, entre e saia da plataforma, e garante que ninguém veja ou altere os dados de estudo de outra pessoa.

## ADDED Requirements

### Requirement: Cadastro por e-mail e senha
O sistema SHALL permitir criar uma conta com e-mail e senha de no mínimo 8 caracteres. O sistema MUST recusar um e-mail que já tenha conta.

#### Scenario: Cadastro válido
- **WHEN** o visitante informa um e-mail novo e uma senha de 8 ou mais caracteres
- **THEN** o sistema cria a conta e abre o painel desse usuário

#### Scenario: Senha curta
- **WHEN** o visitante informa uma senha com menos de 8 caracteres
- **THEN** o sistema não cria a conta e mostra a regra da senha

#### Scenario: E-mail já cadastrado
- **WHEN** o visitante tenta se cadastrar com um e-mail que já tem conta
- **THEN** o sistema não cria uma segunda conta e mostra uma mensagem de erro

### Requirement: Login e logout
O sistema SHALL permitir entrar com e-mail e senha corretos e sair a qualquer momento. A sessão MUST continuar ativa ao recarregar a página até o usuário sair.

#### Scenario: Credenciais corretas
- **WHEN** o usuário informa e-mail e senha corretos
- **THEN** o sistema abre o painel dele

#### Scenario: Credenciais incorretas
- **WHEN** o usuário informa e-mail ou senha errados
- **THEN** o sistema mostra "e-mail ou senha inválidos", sem dizer qual dos dois está errado

#### Scenario: Recarregar a página
- **WHEN** o usuário logado recarrega a página
- **THEN** ele continua logado

#### Scenario: Logout
- **WHEN** o usuário clica em "Sair"
- **THEN** o sistema encerra a sessão e volta para a tela de login

### Requirement: Páginas protegidas
O sistema MUST exigir login para todas as páginas, exceto login e cadastro.

#### Scenario: Acesso sem login
- **WHEN** um visitante sem sessão abre o endereço do painel
- **THEN** o sistema redireciona para a tela de login

### Requirement: Isolamento dos dados por usuário
O sistema MUST permitir que cada usuário leia, crie, altere e exclua apenas os próprios dados (matérias, tópicos, sessões, questões, respostas e imagens). Essa regra MUST valer no banco de dados e no armazenamento de arquivos, e não só na interface.

#### Scenario: Leitura de dados de outro usuário
- **WHEN** o usuário A faz uma consulta direta ao banco pedindo as sessões do usuário B
- **THEN** o banco não devolve nenhuma linha do usuário B

#### Scenario: Escrita em nome de outro usuário
- **WHEN** o usuário A tenta inserir uma sessão com o identificador do usuário B
- **THEN** o banco recusa a operação

#### Scenario: Leitura de questões de outro usuário
- **WHEN** o usuário A consulta diretamente as questões do usuário B
- **THEN** o banco não devolve nenhuma questão do usuário B

#### Scenario: Imagem de outro usuário
- **WHEN** o usuário A tenta abrir diretamente a imagem de uma questão do usuário B
- **THEN** o armazenamento nega o acesso

#### Scenario: Resposta a questão de outro usuário
- **WHEN** o usuário A tenta registrar uma resposta a uma questão do usuário B
- **THEN** o banco recusa a operação
