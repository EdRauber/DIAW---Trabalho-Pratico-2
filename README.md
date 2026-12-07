# 🏷️ Aluguel de Automóveis

> [!NOTE]
> O sistema reúne o cadastro de clientes, a gestão da frota e a avaliação financeira em um fluxo de aluguel que o cliente acompanha pelo navegador.

<table>
  <tr>
    <td>Projeto acadêmico de aplicação web para a PUC Minas. O cliente escolhe um veículo e solicita o aluguel. A empresa ou o banco registra o parecer, e o cliente consulta o resultado no próprio painel.</td>
    <td><img src="docs/logo.svg" alt="Logo do Aluguel de Automóveis" width="108" height="108"></td>
  </tr>
</table>

## 🚧 Status do Projeto

![Versão 1.0.0](https://img.shields.io/badge/vers%C3%A3o-1.0.0-23446a)
![Versão Final](https://img.shields.io/badge/status-vers%C3%A3o%20final-53657a)

A Versão Final reúne os fluxos de cadastro, pedidos, avaliação, frota e crédito. Os fluxos dos controladores foram verificados com persistência simulada. A validação do build e da execução completa com MongoDB está pendente.

## 📚 Índice

- [Links Úteis](#-links-úteis)
- [Sobre o Projeto](#-sobre-o-projeto)
- [Funcionalidades Principais](#-funcionalidades-principais)
- [Tecnologias Utilizadas](#-tecnologias-utilizadas)
- [Arquitetura](#-arquitetura)
- [Instalação e Execução](#-instalação-e-execução)
- [Deploy](#-deploy)
- [Estrutura de Pastas](#-estrutura-de-pastas)
- [Demonstração](#-demonstração)
- [Testes](#-testes)
- [Documentações utilizadas](#-documentações-utilizadas)
- [Autores](#-autores)
- [Contribuição](#-contribuição)
- [Agradecimentos](#-agradecimentos)
- [Licença](#-licença)

## 🔗 Links Úteis

- [Aplicação local após a inicialização](http://127.0.0.1:3000)
- [Modelagem editável no draw.io](docs/Aluguel-Automoveis-Modelagem.drawio)
- [Roteiro de demonstração](#-demonstração)
- [Instruções de deploy no Render](#-deploy)

## 📝 Sobre o Projeto

O projeto organiza o processo de aluguel desde a solicitação até a conclusão. O cliente acompanha seus próprios pedidos. O agente mantém a frota e registra a decisão financeira com data e justificativa. Em um pedido em execução, um banco também pode registrar o crédito que concedeu.

## ✨ Funcionalidades Principais

| Perfil | Funcionalidades |
|---|---|
| Cliente | Criar, consultar, editar e desativar o próprio cadastro. Consultar o catálogo. Criar pedidos, editar os que estão em análise, acompanhar o status e cancelar ou confirmar conforme o estado do pedido. Concluir o aluguel a partir da data de fim. |
| Agente de empresa ou banco | Cadastrar, consultar, editar e desativar automóveis. Consultar pedidos em análise, registrar aprovação ou reprovação e consultar as próprias avaliações. |
| Agente bancário | Conceder crédito a um pedido em execução. Consultar, editar, quitar ou cancelar seus próprios contratos, conforme a situação. |
| Operador | Cadastrar, consultar, editar e desativar agentes pelo terminal. |

| Estado do pedido | Próximos estados permitidos |
|---|---|
| Em análise | Aprovado, Reprovado ou Cancelado. |
| Aprovado | Contrato em execução ou Cancelado. |
| Contrato em execução | Concluído, a partir da data de fim. |
| Reprovado, Cancelado e Concluído | Estados finais. |

O fim do período é exclusivo na regra de sobreposição de aluguéis em execução. Pedidos em análise, aprovados ou em execução bloqueiam a desativação do cliente e do veículo. Veículos próprios ativos bloqueiam a desativação do proprietário. Cada pedido pode ter um contrato de crédito, que permanece no histórico após quitação ou cancelamento.

### Limites do protótipo

O provisionamento de agentes é feito por terminal. O tipo de instituição é fixo após o cadastro. A avaliação financeira e a conclusão do aluguel são manuais. Os contratos de crédito são registros internos, sem integração bancária. A validação de CPF e CNPJ confere o formato. A configuração de hospedagem no Render está na seção Deploy.

## 🛠 Tecnologias Utilizadas

| Área | Tecnologia |
|---|---|
| Front-end | React 19, JSX, JavaScript e CSS. |
| Build | Vite 7 e npm. |
| Back-end | Node.js 22.13+ e Express 5. |
| Persistência | MongoDB e Mongoose 9. Atlas ou um replica set local. |
| Sessões | Express Session e connect-mongo. |
| Modelagem | UML no draw.io. |
| Hospedagem prevista | Render Web Service. |

## 🏗 Arquitetura

O projeto usa **MVC** para separar a interface, o processamento das requisições e a persistência. O React chama a API em `/api`. As rotas e os middlewares verificam a sessão e o perfil antes de acionar os controladores. Os controladores usam os modelos e serviços para validar e atualizar os dados no MongoDB.

```mermaid
flowchart TD
    View["View · React"] --> Express["Express · Rotas da API"]
    Express --> Sessao["Middleware de sessão e perfil"]
    Express --> Controller["Controllers"]
    Controller --> Model["Modelos e serviços · Mongoose"]
    Model --> Mongo["MongoDB"]
    Sessao --> Mongo
```

A avaliação e o status ficam no mesmo documento do pedido e são gravados juntos. O crédito também fica associado ao pedido. As operações que envolvem documentos diferentes usam transações, como a confirmação do aluguel e a verificação de sobreposição.

O [arquivo de modelagem](docs/Aluguel-Automoveis-Modelagem.drawio) traz cinco abas com casos de uso, histórias de usuário, classes, pacotes e componentes.

## 🔧 Instalação e Execução

### Pré-requisitos

- Node.js **22.13 ou superior** e npm. Node.js 24 LTS é recomendado.
- MongoDB Atlas ou MongoDB local configurado como **replica set**.

### 🔑 Variáveis de Ambiente

Crie um `.env` na raiz a partir de `.env.example`.

| Variável | Uso | Valor |
|---|---|---|
| `MONGODB_URI` | Conexão do servidor com o banco. | URI do Atlas ou do replica set local, incluindo o nome do banco. |
| `SESSION_SECRET` | Segredo usado para assinar o cookie de sessão. | Valor aleatório de pelo menos 32 caracteres. |
| `PORT` | Porta HTTP do Express. | `3000` no exemplo local. |

O React usa caminhos relativos para acessar `/api`. Mantenha a URI do banco e o segredo de sessão no ambiente do servidor.

### 📦 Instalação de Dependências

Na pasta que contém `package.json`, execute no PowerShell.

```powershell
npm.cmd install
if (-not (Test-Path -LiteralPath .env)) { Copy-Item .env.example .env }
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Copie a saída do último comando para `SESSION_SECRET`. Preserve seu `.env` existente se a conexão e a sessão já estiverem configuradas.

### 💾 Inicialização do Banco de Dados

No Atlas, crie um usuário de banco com permissão de leitura e escrita e autorize o IP que fará a conexão. Em **Connect → Drivers**, copie a URI para `MONGODB_URI` e indique o nome do banco, por exemplo `aluguel_automoveis`. A aplicação inicializa os modelos e índices na primeira conexão. [Guia de conexão do Atlas](https://www.mongodb.com/docs/atlas/connect-your-application/)

### ▶ Como Executar a Aplicação

```powershell
npm.cmd run build
npm.cmd start
```

Abra [http://127.0.0.1:3000](http://127.0.0.1:3000). Para trabalhar com atualização automática, rode `npm.cmd run dev:api` em um terminal e `npm.cmd run dev` em outro. Use o endereço mostrado pelo Vite.

### Provisionar o primeiro agente

O comando abaixo usa dados fictícios e lê a senha sem exibi-la. Selecione o perfil **Agente** ao entrar pela interface. Para testar crédito, crie outra conta com e-mail e CNPJ diferentes e tipo `BANCO`.

```powershell
$env:AGENTE_EMAIL = 'agente@exemplo.test'
$env:AGENTE_NOME = 'Locadora Exemplo'
$env:AGENTE_CNPJ = '11111111000111'
$env:AGENTE_ENDERECO = 'Rua Exemplo, 100'
$env:AGENTE_TIPO = 'EMPRESA'
$senha = Read-Host 'Senha do agente' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($senha)
try {
    $env:AGENTE_SENHA = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
    npm.cmd run agentes -- criar
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    Remove-Item Env:AGENTE_SENHA -ErrorAction SilentlyContinue
}
```

| Comando | Operação |
|---|---|
| `npm.cmd run agentes -- listar` | Lista agentes. |
| `npm.cmd run agentes -- consultar agente@exemplo.test` | Mostra o cadastro individual. |
| `npm.cmd run agentes -- editar agente@exemplo.test` | Atualiza os valores definidos em `AGENTE_NOME`, `AGENTE_CNPJ`, `AGENTE_ENDERECO` e `AGENTE_SENHA`. Um segundo e-mail opcional muda o login. |
| `npm.cmd run agentes -- excluir agente@exemplo.test` | Desativa a conta após verificar veículos próprios e créditos ativos. |

## 🚀 Deploy

Configure um **Web Service** no Render para servir o React compilado e a API Express no mesmo endereço.

| Configuração | Valor |
|---|---|
| Build Command | `npm install --include=dev && npm run build` |
| Start Command | `npm start` |
| Variáveis do serviço | `MONGODB_URI` e `SESSION_SECRET` |

Após versionar um `package-lock.json`, o build pode usar `npm ci --include=dev && npm run build`. Autorize no Atlas os endereços de saída do serviço. [Documentação do Render](https://render.com/docs/web-services)

## 📂 Estrutura de Pastas

```text
.
├── .env.example            # Variáveis de ambiente sem segredos
├── README.md
├── index.html              # Entrada da aplicação React
├── package.json            # Dependências e comandos
├── vite.config.js          # Build e proxy local da API
├── docs/                   # Modelagem UML e logo
├── scripts/
│   └── agentes.js          # Administração de agentes
└── src/
    ├── app.js              # Configuração do Express
    ├── server.js           # Conexão com o MongoDB e inicialização
    ├── controllers/        # Operações de clientes, frota, pedidos e sessões
    ├── middleware/         # Sessão, perfil e proteção de escrita
    ├── models/             # Esquemas e índices do Mongoose
    ├── routes/             # Rotas da API
    ├── services/           # Regras, persistência e senhas
    └── views/              # Telas e formulários React
```

## 🎥 Demonstração

### 🌐 Aplicação Web

1. Entre como agente, acesse **Frota** e cadastre um automóvel com um proprietário.
2. Cadastre um cliente, entre com a nova conta e crie um pedido em **Meus pedidos**. Confira o status **Em análise**.
3. Entre como agente, escolha um parecer e registre a justificativa. Volte ao cliente e confira o status atualizado.
4. Se o pedido foi aprovado, confirme a execução como cliente. Entre como banco e vincule um crédito ao pedido.
5. Confira as coleções `clientes`, `agentes`, `automoveis`, `pedidos` e `sessoes` no Atlas. Reinicie o servidor e consulte novamente um registro persistido.

### 💻 API no terminal

Com o servidor rodando, consulte o estado inicial da sessão no PowerShell.

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:3000/api/sessao |
    Select-Object autenticado, perfil
```

Sem um cookie de login, a resposta esperada tem `autenticado: false` e `perfil: null`.

## 🧪 Testes

| Verificação | Situação |
|---|---|
| Sintaxe JavaScript do backend | Conferida com `node --check`. |
| Fluxos dos controladores de pedido | Verificados com persistência simulada para criação, edição, cancelamento, avaliação, confirmação e operações de crédito. |
| Build e teste ponta a ponta com Atlas | Pendentes. O registro do npm estava indisponível no ambiente usado para a validação. |

Para validar manualmente, siga a demonstração e confira também se um pedido cancelado fica fora da fila de avaliação, se um agente do tipo Empresa fica sem a opção de conceder crédito e se o banco emissor consegue editar seu contrato. A entrega atual não possui um comando `npm test`.

## 🔗 Documentações utilizadas

- [React](https://react.dev/reference/react)
- [Vite](https://vite.dev/config/)
- [Express](https://expressjs.com/)
- [Mongoose](https://mongoosejs.com/docs/guide.html)
- [MongoDB Atlas](https://www.mongodb.com/docs/atlas/)
- [Render](https://render.com/docs/web-services)
- [Template acadêmico do README](https://github.com/joaopauloaramuni/desenvolvimento-e-integracao-de-aplicacoes-web/blob/main/TEMPLATES/template_README.md)

## 👥 Autores

| Nome | GitHub |
|---|---|
| Eduardo Rauber Silva | [EdRauber](https://github.com/EdRauber) |

## 🤝 Contribuição

Crie uma branch para a alteração e use mensagens de commit coerentes com a mudança. Ao propor a revisão, descreva como verificar o fluxo e atualize os diagramas se a alteração afetar as regras ou a arquitetura. [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/)

## 🙏 Agradecimentos

À PUC Minas, pelo contexto acadêmico do projeto, e ao Prof. Dr. João Paulo Aramuni, pela disponibilização do template de documentação.

## 📄 Licença

A licença de distribuição desta entrega acadêmica ainda está em aberto.
