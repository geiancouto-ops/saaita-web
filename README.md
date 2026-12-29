# SAAITA Digital | SME Itarema

Interface institucional para avaliações da aprendizagem, hospedada no GitHub Pages.

**Acesso:** https://geiancouto-ops.github.io/saaita-web/

## Arquitetura
- Interface, câmera e motor OMR/PDF no navegador, com carregamento do leitor apenas quando usado.
- Google Apps Script mantém autenticação institucional, sessões, permissões, operações, validações e comunicação com a base Google Sheets/Drive.
- Dados de estudantes, respostas, resultados, tokens de sessão, chaves de emissão e credenciais não integram este repositório.
- A ponte de conexão utiliza origens verificadas, canal aleatório por página e lista limitada de operações. A implantação v25 não exige conta Google: o login institucional usa e-mail cadastrado e código temporário. Autenticação e escopo por perfil são verificados pelo servidor em cada operação protegida. Não abre uma janela de conexão adicional.
- A câmera não envia imagens automaticamente. O usuário precisa confirmar os registros oficiais. A calibração digital não grava resultados oficiais; os cartões físicos devem ser homologados antes da emissão definitiva.

## Código estático
- `index.html`: interface responsiva e fluxos da aplicação.
- `bridge-client.js`: comunicação com o Apps Script.
- `omr-core.js`: reconhecimento óptico local.
- `pdf.mjs` e `pdf.worker.mjs`: leitura local de PDF.js; licença em `LICENSE-pdfjs.txt`.

Mudanças de interface podem ser publicadas no GitHub sem nova implantação do Apps Script, desde que o contrato da API não mude.
