# Levantamento de Pontos Imprescindíveis e Insights da Jornada

Este documento condensa, semana a semana, todos os marcos técnicos, decisões arquiteturais, perrengues e insights que aconteceram ao longo do semestre. A ideia é servir como um "mapa mental" rápido para destravar memórias e garantir que nenhum toque pessoal importante fique de fora do Relatório Final.

---

## Semana 0 e Semana 1 — Filtro de Projetos e Motivação Pessoal
- **Critério de escolha guiado por motivação real:** Em vez de pegar qualquer projeto simples só para cumprir tabela, o funil começou com **19 opções** cruzando seu currículo (C, C++, Python, OpenGL) com o que realmente te brilha os olhos (GameDev, Computação Gráfica, DAWs, homebrew de 3DS).
- **Descartes conscientes:** Projetos como `GCC` (denso demais para 1 semestre), `CTGP-7` (não 100% open-source) e `3DSCraft`/`Lime` (inativos) saíram até sobrar o Top 4: **SuperTuxKart**, GIMP, LMMS e Godot.
- **Escolha do SuperTuxKart (`stk-code`):** Jogo 3D leve que roda em qualquer torradeira (Linux, Windows, Mac, Android, Switch), código principal em C++, scripts de Blender em Python e documentação de entrada clara (`How_to_contribute_code` + label `T:for beginners`).

---

## Semana 2 — Onboarding, Arquitetura de Dependências e o Contraste Linux vs. Windows
- **Filosofia "Jogar antes de Codar":** O primeiro passo como contribuidor foi compilar o jogo na unha e jogar o tutorial/partidas para sentir o produto como usuário.
- **Descoberta do Subversion (`svn`):** Entendimento prático de como o STK separa o código-fonte no GitHub (`stk-code`) dos arquivos pesados de mídia/3D no SourceForge via SVN (`stk-assets`).
- **Raio-X das dependências multimídia no Linux:** Contato real com a pilha de bibliotecas que sustenta uma engine de jogo C++ (`OpenAL`, `Ogg/Vorbis`, `Freetype + Harfbuzz`, `libcurl + openssl`, `libpng + zlib + jpeg`, `SDL2`).
- **Uso estratégico de flags do CMake:** Entendimento do *porquê* usar `-DBUILD_RECORDER=off` (pula `libopenglrecorder`) e `-DNO_SHADERC=on` (foca no OpenGL e evita compilar `shaderc`/Vulkan na mão). No Linux, 4 comandos e rodou liso.
- **O início do pesadelo no Windows (`libc++.dll`):** Choque com a falta de um gerenciador de pacotes oficial no ecossistema C++ do Windows (CMake + Visual Studio + MSVC v142/2019). Compilava, mas quebrava ao rodar pedindo uma `libc++.dll` que não vinha no pacote oficial de dependências.

---

## Semana 3 — Investigação de CI, Conflito de Compiladores e Pivot de Ambiente
- **Mapeamento das branches e do *STK Evolution*:** Descoberta da atualização massiva em andamento há mais de um ano (e de branches curiosas arquivadas como `add-dirt-to-karts`) e seleção das duas issues candidatas: **#1771** (ícone de perfil) e **#4116** (notificação da dificuldade SuperTux).
- **Investigação forense no GitHub Actions (`TestCI`):** Ao notar que os próprios builds da `master` estavam quebrando no CI do Windows, você achou a branch `TestCI` com o commit `Switch to LLVM for Windows x86 cross-compilation` — provando que o problema da `libc++.dll` era uma dor real da infraestrutura do projeto naquele exato momento.
- **Guerra de ABIs e Toolchains no Windows:** Tentativa de forçar a execução injetando `libc++.dll` e `libunwind.dll` (do `llvm-mingw`), o que gerou erro de ponto de entrada (`_ZNSt...`) na `OpenAL32.dll` por conflito de assinatura C++ entre Clang (`libc++`) e GCC (`libstdc++`). Depois tentativa com WinLibs (esbarrando em 32-bit vs 64-bit) e isolamento com `MSYS2 CLANG64 + Ninja` (onde compilou, mas o `.exe` abria e fechava mudo).
- **Decisão madura de gestão de tempo:** Parar de dar murro em ponta de faca no Windows e focar 100% no Linux para partir para a contribuição real.

---

## Semana 4 — Fluxo Git Distribuído, Engenharia Reversa em Disco e Ética com IA
- **Migração para Arch Linux:** Troca de SO pessoal e validação rápida do build.
- **O "Click" mental sobre Git Remotes (`origin` vs `upstream`):** Insight genuíno de finalmente entender *na prática* por que o Git exige declarar referências remotas explícitas: a beleza do modelo distribuído de Fork + PR (sincronizar via `fetch`/`rebase` do `upstream` sem tocar no repositório oficial).
- **Análise das classes `PlayerProfile` e `PlayerManager`:**
  - `PlayerManager` orquestra a lista e o parse do XML; `PlayerProfile` guarda estado e progresso (`StoryModeStatus`, `AchievementsStatus`, `FavoriteStatus`).
  - Descoberta do comportamento de *Single Active Player* por máquina (multiplayer local em tela dividida usa *Guest Players* com dados *dummy*).
  - Descoberta do método `PlayerProfile::addIcon()`, que escolhia o avatar por cálculo pseudo-aleatório no primeiro boot, e do fallback robusto para o ícone `"?"` (`main_help.png`).
- **Engenharia reversa do `players.xml`:** Inspeção direta em `~/.config/supertuxkart/config-0.10/players.xml`, conectando as tags (`icon-filename="1.png"`, `default-kart-color="0"` em HSV float, `<unlock_supertux>`) diretamente aos atributos C++.
- **Alinhamento ético com a Política de IA do STK:** Leitura prévia do código de conduta oficial (`SuperTuxKart's policy on AI-generated code`), que proíbe código gerado por LLM mas permite uso analítico para entender a estrutura da codebase.

---

## Semana 5 — Contato com a Comunidade, Fracionamento de Escopo e Primeiro Trigger
- **Superando a insegurança de "roubarem a issue":** Comentário em inglês na Issue #1771 se apresentando como aluno da USP e pedindo o *assign*.
- **Recepção calorosa (e encontro com dev BR!):**
  - Resposta quase instantânea do `@SewerFox` explicando a cultura do projeto (*"faça o código, abra o PR e reze pro líder aceitar ;)"*) e revelando no PS que também era brasileiro e de SP!
  - Aval oficial do líder do projeto (`@Alayan-stk-2`): *"If you want to implement the feature, that's welcome. Please make sure to test your code well and to not overcomplicate things!"*.
- **Lição sobre a branch `BalanceSTK2` vs `master`:** Descobrir na pele que trabalhar na branch secundária dava erro de assets faltantes, e que a `master` é o verdadeiro *checkpoint* estável de desenvolvimento contínuo.
- **Quebra do problema em entregas menores:** Dividir mentalmente em (1) escolher ícone nativo, (2) fazer upload customizado e (3) permitir editar a qualquer momento.
- **Testes manuais de caixa-preta nos arquivos de config:** Sobrescrever `1.png` na mão, testar PNG corrompido (vendo o fallback `?` agir) e colocar o primeiro botão de teste `Choose Icon` no `register.stkgui` printando no terminal via `Log::info`.

---

## Semana 6 — Decisão de UX (`user_screen`) e Ciclo de Vida do `.stkgui`
- **Pivot de UX (da Tela de Registro para a `user_screen`):** Perceber que obrigar a escolha no cadastro (`register_screen`) complicava o fluxo; manter o ícone pseudo-aleatório inicial e deixar o jogador trocar quando quiser na `user_screen` (igualzinho ao seletor de cor do kart `kart_color_slider_dialog`) era muito mais limpo e natural.
- **Primeiro commit oficial na branch:** Boilerplate do `IconSelectionDialog` (`.hpp`, `.cpp`, `.stkgui`) abrindo a partir da `user_screen`.
- **Limpeza de `#include` e Forward Declarations em C++:** Quebrar a cabeça com tipos incompletos e imports indiretos até organizar as dependências granulares de widgets.
- **Entendimento do pipeline `.stkgui` (`beforeAddingWidgets`):** Sacar que `loadFromFile()` lê o XML, mas que widgets dinâmicos precisam ser populados no hook `beforeAddingWidgets()` antes do motor Irrlicht instanciar os elementos na tela.
- **Grade dinâmica com `KartPropertiesManager`:** Uso do singleton `kart_properties_manager` (`getNumberOfKarts()`, `getKartById()`, `getAbsoluteIconFile()`) para popular um `<ribbon_grid>` (`DynamicRibbonWidget`) em tempo de execução — vendo os rostos dos personagens renderizarem no modal pela primeira vez!

---

## Semana 7 — Dilema de UX e o Diagnóstico Cirúrgico no `event_handler.cpp`
- **Dilema de UX (Clique Instantâneo vs. Pré-seleção + Apply):** Você chegou a testar remover o botão `Apply` para aplicar o ícone direto no clique, mas notou que todos os modais nativos do STK seguiam o padrão "selecionar -> confirmar no Apply" para evitar cliques acidentais. Fez rollback em nome da consistência do projeto.
- **Bug de perda de foco no Apply:** Ao clicar no botão `Apply`, o foco saía da grade de karts e o `getSelectionIDString()` retornava vazio — resolvido retendo a escolha na variável membro `m_selected_kart`.
- **O mistério do clique do mouse ignorado:** Passar o mouse e dar `Enter` no teclado selecionava o kart, mas o clique esquerdo do mouse não fazia absolutamente nada (e o `DynamicRibbonHoverListener` disparava em cascata só de mexer o cursor).
- **A descoberta da trava na linha 765 de `src/guiengine/event_handler.cpp`:**
  ```cpp
  if (ModalDialog::isADialogActive() && (parent == NULL || parent->m_type != GUIEngine::WTYPE_RIBBON))
  ```
  Diagnóstico de ouro: a própria engine do STK bloqueia propositalmente cliques de mouse em filhos de `WTYPE_RIBBON` dentro de um `ModalDialog`, pois `ribbon_grid` foi desenhado para `Screen` (tela cheia), nunca para modais!

---

## Semana 8 — A Grande Virada: Ruptura com a "Muleta" de IA, Descoberta do Doxygen e Persistência
- **Autocrítica sobre dependência de IA:** Perceber que usar IA demais para tentar adivinhar a codebase estava gerando frustração, vai-e-vem e insegurança por medo do tamanho do repositório.
- **Descoberta do Doxygen como "Enciclopédia" local:** Encontrar a configuração do Doxygen no repo e usá-la para navegar na hierarquia real de classes e widgets do STK **100% sem IA**. O resultado foi imediato: mais clareza, mais confiança e *flow state* no código.
- **Feedback visual com Badge (`OK_BADGE`):** Adição do `m_kart_icons_widget->setBadge(m_selected_kart, GUIEngine::OK_BADGE)` ao selecionar com Enter no diálogo.
- **Implementação inicial do `PlayerProfile::setIconFromKart()`:** Ligando a seleção do modal à cópia real do arquivo para `~/.config/supertuxkart/config-0.10/<unique_id>.png` — vendo o arquivo mudar em tempo real na pasta do sistema!

---

## Semana 9 — O Bug Silencioso de Cache de Textura na VRAM e Abertura do Draft PR #5907
- **Extração do `BaseUserScreen::loadProfilesIcons()`:** Isolamento da lógica que carrega os avatares dos jogadores na tela de perfil para poder chamá-la após o `Apply`.
- **Descoberta e correção do Cache de Texturas do Irrlicht:** Mesmo recarregando a lista de jogadores após trocar o arquivo `1.png` no disco, o avatar antigo continuava aparecendo na tela! Você sacou que o `irr_driver` faz cache de texturas usando o *path* como chave: como o nome `1.png` não mudava, a GPU reutilizava a textura antiga da memória. Solução cirúrgica:
  ```cpp
  video::ITexture* old_tex = irr_driver->getTexture(icon_path);
  if (old_tex) irr_driver->removeTexture(old_tex);
  ```
- **Padronização Doxygen e Abertura do Draft PR #5907:** Limpeza de código, documentação rigorosa no estilo do projeto e abertura do **Draft PR #5907**, expondo com transparência o que já funcionava 100% e pedindo orientação aos mantenedores sobre as limitações do `<ribbon_grid>` dentro de um modal.

---

## Semana 10 — Descoberta da `TabbedUserScreen` e Planejamento do Upload
- **Diálogo técnico de alto nível no PR:** `@SewerFox` sugeriu olhar o `multitouch_settings.stkgui`, e você respondeu com propriedade técnica explicando a diferença entre `<ribbon>` estático em XML e `<ribbon_grid>` dinâmico (`DynamicRibbonWidget`), apontando o filtro do `event_handler.cpp`.
- **Descoberta da tela gêmea (`TabbedUserScreen`):** Explorando a codebase, você percebeu que a tela de usuários existia em **dois lugares**: no login inicial (`user_screen.stkgui`) e dentro da aba *Players* nas Configurações (`options/user_screen_tab.stkgui`). Graças à herança de `BaseUserScreen`, bastou adicionar o botão `choose_icon` no segundo XML para toda a funcionalidade rodar lá também sem duplicar código C++!
- **Arquitetura da 2ª Frente (Upload de Ícone Customizado):** Desenho dos requisitos para permitir que o jogador importe sua própria imagem (`.png`, proporção ~1:1, uso de `file_manager`, `StringUtils` e `irr_driver`) e adição do botão `Upload` no diálogo.

---

## Semana 11 — Flow State Autônomo: Criação do `IconPathInputDialog`
- **Por que um Modal de Caminho de Texto (`<textbox>`):** Como o STK roda em tela cheia em múltiplos SOs e não tem um *file picker* nativo do sistema, a solução nativa do jogo é um modal de input de caminho com validação e pré-visualização.
- **UX pensada nos detalhes:** Criação do `IconPathInputDialog` mantendo o botão `Apply` desabilitado (`setActive(false)`) até que o usuário clique em `Validate` e o caminho passe nos testes.
- **Consolidação da autonomia em C++:** Semana de produção intensa 100% sem IA, dominando o ciclo de vida dos modais, estados de widgets e layout `.stkgui`.
- **Insight sobre o Tradeoff "Flow State vs. Documentação":** Perceber na prática como entrar num estado de hiperfoco codando faz o trabalho render absurdamente, mas exige disciplina extra depois para fazer a documentação retroativa sem perder o fio da meada.

---

## Semana 12 — PR Oficial "Ready for Review", Validação *Fail-Fast* e Internacionalização (`i18n`)
- **Remoção do status de Draft no PR #5907:** Colocar o PR na fila oficial de revisão documentando claramente o passo a passo de teste e os pontos pendentes de UI.
- **Simplificação elegante de estado no `IconPathInputDialog`:** Remoção da flag redundante `bool m_is_valid_icon_path` para usar apenas `m_icon_path.empty()` (seguindo o mesmo idioma do `PlayerProfile`), junto com o método auxiliar `resetState()`.
- **Pipeline de validação `validatePath()` com Irrlicht e Tolerância 1:1:**
  - Checagem sequencial: string vazia -> `file_manager->fileExists` -> extensão via `StringUtils` -> decodificação real na RAM via `driver->createImageFromFile()` + `img->drop()` (prevenindo *memory leak*).
  - **Sacada de UX no Aspect Ratio:** Em vez de exigir `width == height` cravado (o que barraria uma imagem `511x512`), aceitar a faixa de `0.9` a `1.1` (10% de tolerância), exibindo o preview ao vivo num `IconButtonWidget` via `setImage()`.
- **Descoberta do sistema de tradução (`_("...")`):** Uso do wrapper de internacionalização de `utils/translation.hpp` para que todas as mensagens de erro/sucesso entrem automaticamente no pipeline do `tinygettext`/Weblate da comunidade.

---

## Semana 13 — Validação pela Comunidade, Refatoração DRY e Proteção Mobile
- **Feedback positivo de testes no PR:** `@SewerFox` compilou e testou sua branch, confirmando que todo o backend de troca de ícones funcionava perfeitamente, e levantou a questão de jogadores com dezenas de *add-on karts* precisarem de scroll.
- **Decisão conjunta de migrar de `ModalDialog` para `Screen`:** Você propôs converter o `IconSelectionDialog` em uma `Screen` completa (o que mataria de uma vez o bug de mouse, setas e paginação de *add-ons*), e o `@SewerFox` aprovou na hora (*"the screen may be the most suitable option imo"*).
- **Refatoração DRY impecável no `PlayerProfile`:** Unificação dos 3 métodos de ícone em cascata:
  1. `setIconFromPath(icon_path)` -> faz a cópia física para `<unique_id>.<ext>` na pasta de config;
  2. `setIconFromKart(kart_ident)` -> pega o path do kart no `kart_properties_manager` e chama `setIconFromPath()`;
  3. `addIcon()` -> volta a ser puramente o fallback inicial pseudo-aleatório e chama `setIconFromKart()`.
  - Permitiu deletar o atributo extra `m_icon_kart_ident` da classe!
- **Suporte a `.jpg`/`.jpeg` e Diretiva `#ifdef MOBILE_STK`:** Expansão dos formatos aceitos e ocultação inteligente do botão de `Upload` em builds mobile (Android/iOS), onde digitar caminhos de sistema não faz sentido.

---

## Reta Final (Novembro/Dezembro) — `IconPathInfoDialog`, Conversão para `IconSelectionScreen` e Fechamento
- **Novo feedback no PR e Criação do `IconPathInfoDialog`:** Após testar o upload (`"Worked very well :)"`), `@SewerFox` sugeriu ensinar o jogador a achar o caminho da imagem (ou abrir o seletor do SO). Você avaliou que criar um *file explorer* nativo multiplataforma fugia totalmente do escopo e da arquitetura do STK, e implementou um 3º modal super limpo e *stateless* (`IconPathInfoDialog`, acionado pelo botão `Info`) com um passo a passo amigável para o usuário.
- **A Conversão Definitiva para `IconSelectionScreen`:**
  - Transposição do modal antigo para uma tela cheia herdando de `GUIEngine::Screen` e `ScreenSingleton<IconSelectionScreen>`.
  - Remoção do botão `Cancel` inferior (já que toda `Screen` do STK possui o botão nativo `back` no topo esquerdo).
  - **Desacoplamento arquitetural (`m_parent_screen` eliminado):** Como a `IconSelectionScreen` entra na pilha do `StateManager` via `push()`, ao dar `escapePressed()` (seja voltando, aplicando um kart ou aplicando um upload no `IconPathInputDialog`), a engine volta para a `UserScreen` e dispara `init()` automaticamente — recarregando os ícones sem precisar passar ponteiros de tela pai pra lá e pra cá!
  - **Zero débitos técnicos:** Na `Screen`, o `<ribbon_grid>` passou a aceitar cliques de mouse, navegação por setas e paginação/scroll nativamente.
- **Maior aprendizado pessoal da disciplina:** Perder o medo de encarar *large codebases* e código escrito por outras pessoas — motivando a meta pessoal de acompanhar o PR #5907 até o merge e já buscar um **novo projeto open-source do zero** nas férias para continuar exercitando essa autonomia.

---

## Reflexões Pessoais e Amadurecimento (O Coração da Jornada)
- **Desbravando uma *Large Codebase* e vencendo o medo:** Antes da disciplina, existia um receio real (quase um bloqueio) de tocar em código escrito por outras pessoas ou encarar um repositório gigante (+900 arquivos C++). Não é que você "virou sênior do dia pra noite", mas uma chave virou por dentro: hoje você sabe que não precisa ter esse medo — com paciência, leitura e método, as coisas se encaixam e dá tudo certo.
- **Matando a Síndrome do Impostor (O Auge na Semana 11):** Usar IA no começo ajudou a quebrar o gelo do onboarding, mas a verdadeira realização veio quando você decidiu soltar as rodinhas na Semana 8 (com o Doxygen) e, na **Semana 11**, atingiu um *flow state* 100% por conta própria criando o `IconPathInputDialog` do zero. Ver a tela ganhando vida sabendo que cada linha e cada decisão saíram da sua própria cabeça foi uma sensação absurda e matou um pouco daquela síndrome do impostor que vinha surgindo.
- **O Dilema Real sobre IA (Velocidade vs. Aprendizado):** Uma reflexão muito honesta sobre o momento atual da nossa área: a IA é literalmente o futuro e no trabalho ela é indispensável pela velocidade/entrega; mas nos projetos pessoais e na faculdade, o esforço consciente de evitar depender dela faz toda a diferença, porque é batendo a cabeça que o aprendizado real acontece. Encontrar esse equilíbrio (usar pra destravar o início, mas assumir o volante pra aprender de verdade) foi um dos maiores ganhos do semestre.
- **O valor do Diário de Bordo dia a dia:** A decisão de documentar cada passo, erro e insight no calor do momento ao longo das 13 semanas provou seu valor no final — permitindo enxergar com clareza toda a curva de evolução técnica e pessoal.
