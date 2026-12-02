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

Para gerar o APK de atualização, instale as dependências com `npm ci` e configure o JDK 21 e o SDK Android com API 36 e Android Build Tools. Com `JAVA_HOME` e `ANDROID_HOME` definidos, execute na pasta `frontend`:

```sh
npm run android:apk
```

O build verifica a assinatura original do Body Up antes de gerar `android/app/build/outputs/apk/debug/app-debug.apk`. Por padrão, usa a chave em `~/.config/.android/debug.keystore`. Em outra máquina, restaure uma cópia da mesma chave e aponte `BODY_UP_ANDROID_KEYSTORE` para o arquivo. Guarde uma cópia segura dessa chave para futuras atualizações.

Para atualizar, abra o novo APK no aparelho e toque em **Atualizar**. Com depuração USB, também é possível usar `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`. O Android mantém os treinos e rascunhos ao instalar por cima. Para cada nova distribuição, mantenha o identificador `br.com.bodyup.diario` e aumente o `versionCode` em `android/app/build.gradle`.

`npm run android:sync` recompila o frontend e copia os arquivos para o projeto `android/`, que também pode ser aberto no Android Studio.

## Meus treinos e Evolução

Em **Meus treinos**, crie fichas por atleta, classifique-as por metodologia e selecione quantos grupos musculares precisar. Ao importar uma ficha, os campos de execução começam vazios. Durante o treino, a referência é a última sessão daquele atleta com o mesmo nome de treino e exercício. A aba **Evolução** reúne o mesmo exercício de fichas diferentes.

Na web, atualize o backend antes do frontend. Na primeira inicialização, a API acrescenta a biblioteca, os campos de classificação e esforço opcionais e amplia as cargas de inteiros para decimais no MySQL. Faça o backup habitual e inicialize uma instância da API com as permissões de criação e alteração de tabelas para executar essa etapa. O Android calcula as estatísticas no aparelho e conserva os registros ao instalar o APK atualizado sobre a versão anterior.
