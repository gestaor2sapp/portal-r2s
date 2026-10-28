# Levar o portal para a Play Store e a App Store

Esta pasta transforma o portal num aplicativo das lojas. Ela **não**
gera o aplicativo sozinha: o empacotamento acontece na sua máquina,
porque depende das ferramentas da Google e da Apple.

---

## Antes de tudo: os dois caminhos

**Caminho 1 — instalar pelo navegador. Já está pronto.**
A pessoa abre o endereço do portal no Chrome ou no Safari, toca no
menu e escolhe "Adicionar à tela inicial". Vira ícone igual a qualquer
app, abre em tela cheia, sem barra de navegador, usa a câmera e o GPS,
e funciona com sinal ruim. Não precisa de loja, não precisa de conta de
desenvolvedor, e a atualização é automática: você publica e no dia
seguinte todo mundo está na versão nova.

**Caminho 2 — aplicativo nas lojas. É o que esta pasta prepara.**
Faz sentido quando você precisa de algo que o navegador não dá
(notificação empurrada com o app fechado, leitura de digital) ou quando
a loja é uma exigência comercial. Custa conta de desenvolvedor, exige
revisão a cada versão e precisa de um Mac para o iOS.

**Recomendação:** comece pelo caminho 1, que já resolve o trabalho da
equipe hoje. O caminho 2 entra quando houver um motivo concreto, e o
projeto já está preparado para ele.

---

## O que precisa estar instalado

| Para | Precisa de |
|---|---|
| Android | Node.js 18 ou mais novo, Android Studio, Java 17 |
| iOS | **Mac** com macOS, Xcode 15 ou mais novo, CocoaPods |
| Publicar no Android | Google Play Console, pagamento único de 25 dólares |
| Publicar no iOS | Apple Developer, 99 dólares por ano |

O iOS **só compila em Mac**. Não existe jeito de gerar o aplicativo da
Apple no Windows: sem um Mac, o caminho é alugar uma máquina de
compilação na nuvem ou pedir a alguém que tenha uma.

---

## Passo a passo

Abra o terminal dentro desta pasta `mobile`.

### 1. Instalar as dependências

```
npm install
```

### 2. Criar as pastas nativas

```
npx cap add android
npx cap add ios
```

Isso cria `android/` e `ios/` aqui dentro. Elas não vêm no pacote
porque são geradas pela ferramenta e pesam centenas de megabytes.

> No Windows, rode só a linha do `android`.

### 3. Copiar o portal para dentro do aplicativo

```
npx cap sync
```

Rode isso **toda vez** que mudar alguma coisa no portal.

### 4. Abrir e compilar

```
npx cap open android
```

Abre o Android Studio. Lá: *Build › Build Bundle(s) / APK(s) › Build
APK* para testar, ou *Generate Signed Bundle* para publicar.

```
npx cap open ios
```

Abre o Xcode. Lá: escolha o aparelho e aperte o play para testar, ou
*Product › Archive* para publicar.

---

## Permissões que o app pede

O portal usa a câmera nas fotos da limpeza e das avarias, e a
localização para conferir a chegada da equipe na unidade.

**Android** (`android/app/src/main/AndroidManifest.xml`):

```xml
<uses-permission android:name="android.permission.CAMERA"/>
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>
<uses-permission android:name="android.permission.INTERNET"/>
```

**iOS** (`ios/App/App/Info.plist`), com os textos que o usuário lê:

```xml
<key>NSCameraUsageDescription</key>
<string>O app usa a câmera para as fotos de antes e depois da limpeza,
a selfie com o EPI e o registro de avarias.</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>A localização confirma que a equipe está na unidade no momento
do registro da limpeza.</string>
<key>NSPhotoLibraryAddUsageDescription</key>
<string>As fotos tiradas no app ficam salvas no aparelho.</string>
```

A Apple recusa aplicativos com textos de permissão genéricos. Esses
explicam o motivo real, que é o que ela pede.

---

## Ícones e tela de abertura

Já estão em `../icones`:

- `icone-1024.png` — o que as lojas pedem
- `icone-mascara.png` — ícone adaptável do Android
- `abertura.png` — tela de abertura

Para gerar todos os tamanhos de uma vez:

```
npm install -g @capacitor/assets
npx capacitor-assets generate --iconBackgroundColor "#292929" --splashBackgroundColor "#292929"
```

---

## O que as lojas vão pedir além do arquivo

- Nome, descrição curta e descrição longa
- Pelo menos 2 capturas de tela por tamanho de aparelho
- Ícone de 1024×1024, já pronto
- **Política de privacidade numa página pública.** O app tira fotos de
  pessoas e usa localização: as duas lojas exigem esse documento, com
  o que é coletado, para quê, por quanto tempo fica guardado e como
  pedir a exclusão. É o item da lista que costuma atrasar a aprovação.
- Classificação indicativa e declaração de segurança de dados (Google)
  ou nutrition label de privacidade (Apple)

---

## Uma coisa importante sobre o aplicativo nativo

O app empacotado leva as telas dentro dele, mas **os dados continuam
vindo do Supabase pela internet**. Empacotar para as lojas não
substitui o banco, e não faz o app funcionar sozinho.

O que faz o app aguentar sinal ruim é a fila de envio (`app/nucleo.js`,
objeto `Fila`): o registro fica guardado no aparelho e sobe quando a
conexão volta. Isso vale igual nos dois caminhos.
