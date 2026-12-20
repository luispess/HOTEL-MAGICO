# Hogwarts Hotel 🧙‍♂️🏨

Fan game isométrico em pixel art no estilo Habbo Hotel, ambientado no mundo de Harry Potter. Roda offline, direto no Android (APK) ou no navegador. Todo o texto do jogo é em português.

## O que tem no jogo

- **8 salas** para explorar: Salão Principal, Pátio, Masmorras, Torre de Feitiços, Biblioteca, Campo de Quadribol, Beco Diagonal e Sala Comunal.
- **4 casas** (Grifinória, Sonserina, Corvinal, Lufa-Lufa) com pontos que alimentam a **Taça das Casas**.
- **5 minigames**: Duelo de feitiços (timing), Poções (receita + mexer + fogo), Feitiços (desenhar o movimento), Quadribol (pegar o pomo de ouro) e Quiz de Hogwarts.
- **NPCs** com diálogos: Dumbledore, McGonagall, Snape, Flitwick, Madame Pince, Madame Hooch, Olivaras, Madame Malkin, Florean e Filch.
- **Social/Habbo**: avatar pixel art editável (cabelo, pele, roupas, acessórios), chat com balões, móveis compráveis, Inventário, modo Arrumar, **Catálogo de Móveis** para decorar a Sala Comunal, lojas (varinhas, roupas, Sapos de Chocolate com cartas colecionáveis), Diário de Missões e Mapa.
- **Salvamento automático** no aparelho (localStorage).

## Android (APK)

Arquivo pronto: `dist/hogwarts-hotel.apk` (assinado, ~124 KB, Android 7.0+).

1. Copie o APK para o celular (ou baixe direto no aparelho).
2. Toque no arquivo e permita "instalar de fontes desconhecidas" se o Android pedir.
3. Abra **Hogwarts Hotel**. O jogo inicia em tela cheia na horizontal.

O APK não pede nenhuma permissão (nem internet) e carrega os arquivos de `assets/` via WebView (`file:///android_asset/index.html`).

## Navegador

Abra `dist/web/index.html` (ou `web/index.html`) em qualquer navegador moderno — funciona até via `file://`, sem servidor.

## Controles

- **Toque/clique** no chão: andar (caminho calculado automaticamente).
- **Toque/clique** em NPCs, objetos, saídas ou placas: interagir / viajar.
- **Chat**: digite e envie (Enter no teclado).
- **Minigames**: toque/clique ou arraste; na maioria dá para usar **Espaço/Enter** para confirmar.
- **Dock**: Mapa, Catálogo, Inventário, Arrumar, Armário, Diário, Ajuda.
- **Esc**: fecha janelas e cancela os modos Arrumar/Colocar.

## Desenvolvimento

```bash
npm run typecheck   # TypeScript
npm test            # 27 testes (lógica, save/estado, salas/pintura/pathfinding)
npm run build       # gera web/game.js minificado + sourcemap
bash tools/build-apk.sh   # gera dist/hogwarts-hotel.apk e dist/web/
```

- Código-fonte em `src/` (motor isométrico/pixel art, salas, minigames, UI, save).
- Wrapper Android em `android/` (`MainActivity.java` mínima com WebView; sem Gradle/androidx).
- O build do APK usa `aapt2`, `d8` e `apksigner` do prefixo Termux, `android.jar` da API 30 e JDK 17 (caminhos configuráveis por `TERMUX_PREFIX` e `ANDROID_JAR` em `tools/build-apk.sh`).

Projeto de fã, sem fins comerciais; Harry Potter pertence à Warner Bros. / J.K. Rowling.
