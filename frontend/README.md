# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
# body-up-app

## Aplicativo Android

O Body Up funciona offline no Android. Os treinos e o rascunho ficam armazenados no aparelho. A versão web continua usando sua API e tem histórico próprio.

Para gerar o APK de teste, instale as dependências com `npm ci` e configure o JDK 21 e o SDK Android com API 36 e Android Build Tools. Com `JAVA_HOME` e `ANDROID_HOME` definidos, execute:

```sh
npm run android:apk
```

O arquivo gerado é `android/app/build/outputs/apk/debug/app-debug.apk`. Transfira-o para o aparelho e abra-o para instalar ou use `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` com a depuração USB ativada. O APK usa a assinatura de depuração do Gradle.

`npm run android:sync` recompila o frontend e copia os arquivos para o projeto `android/`, que também pode ser aberto no Android Studio.

## Meus treinos e Evolução

Em **Meus treinos**, crie fichas por atleta, classifique-as por metodologia e selecione quantos grupos musculares precisar. Ao importar uma ficha, os campos de execução começam vazios. Durante o treino, a referência é a última sessão daquele atleta com o mesmo nome de treino e exercício. A aba **Evolução** reúne o mesmo exercício de fichas diferentes.

Na web, atualize o backend antes do frontend. Na primeira inicialização, a API acrescenta a biblioteca, os campos de classificação e esforço opcionais e amplia as cargas de inteiros para decimais no MySQL. Faça o backup habitual e inicialize uma instância da API com as permissões de criação e alteração de tabelas para executar essa etapa. O Android calcula as estatísticas no aparelho e conserva os registros ao instalar o APK atualizado sobre a versão anterior.
