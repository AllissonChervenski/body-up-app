# BodyUp Frontend

Consulte o [README principal](../README.md) para ver os recursos, os cálculos da Evolução e a configuração web.

## Aplicativo Android

O Body Up funciona offline no Android. Treinos, rascunhos, fichas e preferências de treino ficam armazenados no aparelho. A versão web continua usando sua API e tem histórico próprio.

Para gerar o APK de atualização, instale as dependências com `npm ci` e configure o JDK 21 e o SDK Android com API 36 e Android Build Tools. Com `JAVA_HOME` e `ANDROID_HOME` definidos, execute na pasta `frontend`:

```sh
npm run android:apk
```

O build verifica a assinatura original do Body Up antes de gerar `android/app/build/outputs/apk/debug/app-debug.apk`. Por padrão, usa a chave em `~/.config/.android/debug.keystore`. Em outra máquina, restaure uma cópia da mesma chave e aponte `BODY_UP_ANDROID_KEYSTORE` para o arquivo. Guarde uma cópia segura dessa chave para futuras atualizações.

A versão atual é **1.3.0**, com `versionCode` **9**. Para atualizar, abra o novo APK no aparelho e toque em **Atualizar**. Com depuração USB, também é possível usar `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`. O Android mantém os dados locais ao instalar por cima de uma versão com o mesmo identificador e a mesma assinatura. Para cada nova distribuição, mantenha o identificador `br.com.bodyup.diario` e aumente o `versionCode` em `android/app/build.gradle`.

`npm run android:sync` recompila o frontend e copia os arquivos para o projeto `android/`, que também pode ser aberto no Android Studio.

## Verificação local

Execute em `frontend`:

```sh
npm test
npm run test:ui
npm run lint
npm run build
```
