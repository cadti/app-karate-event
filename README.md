# AppKarateEvent

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 18.0.4.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Curso Biomecânica nos Katas

Execute `npm install` e `npm start` para abrir a landing page localmente. Execute
`npm run build` para gerar os arquivos de produção em `dist/app-karate-event/browser`.

### Integração com a API

A URL do POST está em `src/app/evento.config.ts`. Por padrão, o navegador envia
para `/api/inscricoes` na mesma origem do site. No Ubuntu, direcione essa rota
para o backend no servidor web. Para desenvolvimento com a API em outra porta,
use um proxy do Angular CLI. Se a URL configurada apontar para outra origem,
habilite CORS no backend para a origem do site.

O corpo é `multipart/form-data`. O navegador define o cabeçalho e seu delimitador.

| Parte | Conteúdo |
| --- | --- |
| `dados` | Texto JSON com `nomeCompleto`, `email`, `telefone`, `graduacao` e `associacao` |
| `comprovante` | Arquivo PDF, JPG/JPEG ou PNG, com conteúdo e até 5 MiB (5.242.880 bytes) |

A API deve validar os campos e o conteúdo do arquivo no servidor, persistir a
inscrição e responder com HTTP 2xx somente após concluir a operação. Para respostas
com corpo em caso de sucesso use JSON, ou retorne HTTP 204 sem corpo. Respostas
de erro mantêm os dados preenchidos para permitir nova tentativa. O servidor web
precisa permitir um corpo ligeiramente maior que 5 MiB por causa do multipart.

O projeto contém o frontend. O endpoint e a persistência em PostgreSQL ficam a
cargo do backend. O limite de comprovante e os dados de contato também estão em
`src/app/evento.config.ts`. A cópia automática da chave Pix requer HTTPS ou
localhost.
