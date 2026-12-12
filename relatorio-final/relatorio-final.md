# Relatório Final - Laboratório de Software Livre

**Aluno:** Guilherme Oliveira de Souza

**Número USP:** 14671388

**Email USP:** guilherme27souza@usp.br

**Projeto Escolhido:** SuperTuxKart (`stk-code`)

---

## 1. O Projeto

O **SuperTuxKart (STK)** é um jogo de corrida arcade 3D de código aberto (inspirado em clássicos como *Mario Kart*), protagonizado por mascotes de projetos de software livre, como o Tux (Linux), GNU, Adiumy e Konqi. A principal filosofia técnica do projeto é ser leve, acessível e altamente multiplataforma, rodando nativamente em Linux, Windows, macOS, Android, iOS e até em consoles como o Nintendo Switch.

- **Repositório principal (Código-fonte):** [https://github.com/supertuxkart/stk-code](https://github.com/supertuxkart/stk-code)
- **Repositório de Assets (SVN):** [https://svn.code.sf.net/p/supertuxkart/code/stk-assets](https://svn.code.sf.net/p/supertuxkart/code/stk-assets)
- **Site Oficial e Wiki:** [https://supertuxkart.net/](https://supertuxkart.net/)

Tecnicamente, o motor principal do jogo e sua lógica são inteiramente escritos em **C++** (compilados via CMake), apoiados por uma versão fortemente customizada do motor gráfico **Irrlicht** (com pipeline moderno em OpenGL/Vulkan), **OpenAL/Ogg/Vorbis** para áudio 3D, **SDL2** para gerenciamento de janelas e inputs, e **FreeType/HarfBuzz** para tipografia. A interface gráfica de usuário (GUI) utiliza uma engine própria baseada em arquivos XML customizados (`.stkgui`), que são parseados e acoplados a classes C++ em tempo de execução.

### Organização da Comunidade
O SuperTuxKart é um projeto veterano (iniciado em meados de 2004/2006) e conta historicamente com **mais de 400 contribuidores** no repositório de código do GitHub, além de dezenas de artistas e modeladores 3D no repositório Subversion (`stk-assets`) e tradutores voluntários no Weblate.

A governança é conduzida por um grupo enxuto de mantenedores e líderes de desenvolvimento (como `@Alayan-stk-2`, atual líder técnico ativo na triagem e revisão, junto a contribuidores frequentes como `@SewerFox`, `@Benau`, entre outros). A comunidade se organiza e se comunica através de:
- **GitHub Issues & Pull Requests:** Canal central para reporte de bugs, organização de *milestones* (como a grande atualização em andamento chamada *SuperTuxKart Evolution*) e revisão de código. Há uma curadoria específica com a label `T:for beginners` para novos contribuidores.
- **Fórum Oficial ([forum.supertuxkart.net](https://forum.supertuxkart.net/)) e IRC/Telegram/Reddit:** Usados para discussões abertas de *game design*, propostas de novas mecânicas, criação de pistas/karts (*Add-ons*) e anúncios da equipe.
- **Processo de Contribuição:** Não há um sistema burocrático de "assinatura" prévia de tarefas; qualquer desenvolvedor é encorajado a discutir a abordagem na issue ou no fórum, abrir um Pull Request (em estado *Draft* ou aberto) contra a branch `master` e passar pelo crivo de revisão técnica e testes manuais dos mantenedores, além da bateria automatizada de CI no GitHub Actions (que valida builds em múltiplas plataformas e compiladores).

---

## 2. Sua Contribuição

### a) O que foi feito
Minha contribuição atacou a **Issue #1771** (*"Allow players to pick the kart icon for their profile"*). Até então, sempre que um jogador criava um perfil local no SuperTuxKart, o jogo atribuía um ícone de avatar de forma estritamente pseudo-aleatória (calculando o ID único do perfil módulo o número total de karts instalados) e não oferecia nenhuma interface para que o jogador escolhesse seu personagem favorito ou utilizasse uma imagem personalizada como foto de perfil.

Para resolver o problema de ponta a ponta sem sobrecarregar a tela de criação inicial de conta, dividi e implementei a solução em três frentes integradas:

1. **Seleção de Ícones Nativos dos Karts (`IconSelectionScreen`):**
   - Adicionei um novo botão **"Choose Icon"** tanto na tela principal de gerenciamento de usuários (`user_screen.stkgui` / `UserScreen`) quanto na aba equivalente dentro do menu de configurações do jogo (`user_screen_tab.stkgui` / `TabbedUserScreen`), aproveitando o polimorfismo da classe base `BaseUserScreen`.
   - Criei uma nova tela completa (`IconSelectionScreen`, herdando de `GUIEngine::Screen` e `ScreenSingleton`), associada ao layout `data/gui/screens/icon_selection.stkgui`.
   - No método de ciclo de vida `beforeAddingWidget()`, utilizei o singleton `KartPropertiesManager` para iterar dinamicamente sobre todos os karts disponíveis no jogo (incluindo eventuais *add-ons* instalados pelo usuário) e popular um container `<ribbon_grid>` (`DynamicRibbonWidget`) com os respectivos ícones e identificadores.
   - Ao selecionar um ícone na grade (com suporte completo a clique de mouse, navegação por setas do teclado/controle e paginação automática) e confirmar em **Apply**, o perfil ativo é atualizado e a tela é desempilhada via `StateManager`, retornando à tela de usuários.

2. **Upload de Ícones Personalizados via Caminho de Arquivo (`IconPathInputDialog` e `IconPathInfoDialog`):**
   - Dentro da `IconSelectionScreen`, adicionei o botão **Upload** (restrito a builds Desktop via diretiva de pré-processador `#ifdef MOBILE_STK`, visto que a digitação de caminhos absolutos de sistema operacional não se aplica à UX e às restrições de *sandbox* do Android/iOS).
   - Criei o modal `IconPathInputDialog` (`icon_path_input_dialog.hpp`/`.cpp` e `.stkgui`), onde o jogador pode colar ou digitar o caminho de uma imagem local e clicar em **Validate**.
   - Implementei o método `IconPathInputDialog::validatePath()` com validação *fail-fast* em múltiplas etapas:
     1. Checagem de input vazio;
     2. Verificação de existência física do arquivo em disco via `file_manager->fileExists()`;
     3. Validação de extensão permitida (`.png`, `.jpg` ou `.jpeg`) via `StringUtils`;
     4. Teste de integridade e decodificação real da imagem em memória RAM utilizando o driver de vídeo do Irrlicht (`irr_driver->getVideoDriver()->createImageFromFile()`), descartando o objeto em seguida (`img->drop()`) para evitar *memory leaks*;
     5. Cálculo da proporção (*aspect ratio* `width / height`), exigindo uma imagem quadrada com margem de tolerância de 10% (razão entre `0.9` e `1.1`), garantindo boa UX mesmo para imagens ligeiramente fora de escala (ex: `511x512`).
   - Enquanto o caminho não é validado com sucesso, o botão **Apply** permanece desativado (`setActive(false)`). Quando validado, o modal renderiza instantaneamente uma **prévia dinâmica** da imagem escolhida no próprio diálogo (via `IconButtonWidget::setImage`) e libera o botão de confirmação. Todas as strings de feedback e erro foram encapsuladas com a macro `_("...")` (`utils/translation.hpp`) para integração com o sistema de tradução (*i18n*) do jogo.
   - Atendendo a um feedback de revisão da comunidade, criei também o modal auxiliar `IconPathInfoDialog` (`icon_path_info_dialog.hpp`/`.cpp` e `.stkgui`), acionado por um botão **Info** no diálogo de upload, que exibe instruções passo a passo ensinando usuários leigos a localizarem e copiarem o caminho de um arquivo de imagem em seu computador.

3. **Persistência em Disco, Refatoração DRY e Invalidação de Cache de Texturas (`PlayerProfile` e `BaseUserScreen`):**
   - Na classe `PlayerProfile` (`player_profile.hpp`/`.cpp`), implementei os métodos `setIconFromPath(const std::string& icon_path)` e `setIconFromKart(const std::string& kart_ident)`, e refatorei o método legado `addIcon()` seguindo o princípio *DRY (Don't Repeat Yourself)*:
     - `setIconFromPath()` tornou-se a base única que copia o arquivo de origem para o diretório local de configurações do usuário (`~/.config/supertuxkart/config-0.10/<unique_id>.<ext>`) e atualiza `m_icon_filename`;
     - `setIconFromKart()` resolve o arquivo de ícone do kart via `kart_properties_manager` e delega para `setIconFromPath()`;
     - `addIcon()` voltou a ter responsabilidade única de *fallback* inicial, calculando o ID pseudo-aleatório quando um perfil não possui ícone e delegando para `setIconFromKart()`.
   - Na `BaseUserScreen`, extraí o carregamento da barra de perfis para o método `loadProfilesIcons()` e resolvi um bug sutil de motor gráfico: como o arquivo de ícone salvo na pasta de configuração mantém o mesmo nome (`<unique_id>.png`), o motor Irrlicht reutilizava a textura antiga que já estava em cache na VRAM/RAM. Adicionei a verificação e remoção explícita da textura antiga do cache (`irr_driver->removeTexture(old_tex)`) antes de recarregar os itens da tela, garantindo atualização visual imediata sem precisar reiniciar o jogo.

### b) Impacto Esperado
- **Para os usuários:** Traz uma funcionalidade de personalização aguardada há anos (a issue #1771 foi aberta originalmente em 2014!). Os jogadores finalmente podem escolher qualquer personagem do jogo (ou *add-ons*) como avatar a qualquer momento, ou importar sua própria imagem favorita do computador com pré-visualização e validação segura.
- **Para o projeto:** Resolve um item listado no milestone do *SuperTuxKart Evolution*, melhora a modularidade dos métodos de ícone na classe `PlayerProfile` e adiciona componentes de UI reutilizáveis e documentados seguindo estritamente a arquitetura nativa do `GUIEngine`.

### c) Cuidados com a Qualidade
- **Aderência às convenções e Doxygen:** Todo o código C++ escrito seguiu o guia de estilo do STK, incluindo cabeçalhos de licença GPLv3, nomenclatura de atributos (`m_...`), proteção de compilação para servidores dedicados (`#ifndef SERVER_ONLY`) e documentação completa de classes, atributos e métodos no padrão **Doxygen** adotado pelo projeto.
- **Internacionalização (i18n) e Multiplataforma:** Todas as mensagens voltadas ao usuário foram marcadas com `_("...")` e atributos `I18N` nos arquivos `.stkgui` para tradução via Weblate, além do tratamento específico com `#ifdef MOBILE_STK` para não quebrar a experiência em dispositivos móveis.
- **Prevenção de Falhas e Gerenciamento de Memória:** Uso cuidadoso de `assert()` na carga de widgets, desalocação explícita de buffers de imagem do Irrlicht (`img->drop()`) após checagem de dimensões e limpeza de texturas órfãs no driver de vídeo.
- **Interação e Mentoria com Desenvolvedores:** O desenvolvimento foi guiado pelo diálogo constante na Issue #1771 e no PR #5907. Quando enfrentei limitações de eventos de mouse e rolagem usando `<ribbon_grid>` dentro de um `ModalDialog`, discuti a causa raiz com o contribuidor `@SewerFox`, o que validou a decisão arquitetural de migrar o seletor para uma `Screen` completa e adicionar o diálogo instrucional de ajuda.
- **Verificação em CI:** Acompanhamento da bateria de compilação automatizada do GitHub Actions do repositório em múltiplas plataformas (Linux, Windows MSVC/MinGW, macOS e Android) a cada *push* no PR.

### d) Situação Atual
**Em revisão final (`Ready for Review`).**  
O Pull Request ([supertuxkart/stk-code#5907](https://github.com/supertuxkart/stk-code/pull/5907)) já passou por uma primeira rodada de testes funcionais por parte de um membro da comunidade (`@SewerFox`), que confirmou que tanto a seleção de ícones nativos quanto o upload customizado funcionam perfeitamente. Os dois pontos de melhoria levantados na revisão (migrar o diálogo de seleção para uma `Screen` com paginação/scroll e adicionar instruções de como encontrar o caminho de uma imagem) já foram 100% implementados e enviados para a branch do PR, aguardando apenas o *merge* pelos mantenedores principais.

### e) Evidências
- **Pull Request Oficial:** [supertuxkart/stk-code#5907 - Allow players to pick a kart icon or upload a custom image for their profile](https://github.com/supertuxkart/stk-code/pull/5907)
- **Issue Relacionada:** [supertuxkart/stk-code#1771 - Allow players to pick the kart icon for their profile](https://github.com/supertuxkart/stk-code/issues/1771)
- **Discussões Públicas Relevantes:**
  - [Apresentação inicial e alinhamento com o líder do projeto (`@Alayan-stk-2`) e `@SewerFox` na Issue #1771](https://github.com/supertuxkart/stk-code/issues/1771#issuecomment-5799971261)
  - [Diagnóstico técnico sobre limitações do `DynamicRibbonWidget` em modais (`event_handler.cpp`) no PR #5907](https://github.com/supertuxkart/stk-code/pull/5907#issuecomment-6418665828)
  - [Feedback de testes de `@SewerFox` e alinhamento da migração de `ModalDialog` para `Screen`](https://github.com/supertuxkart/stk-code/pull/5907#issuecomment-7007695447)
  - [Proposta e aprovação da arquitetura de tela cheia (`IconSelectionScreen`)](https://github.com/supertuxkart/stk-code/pull/5907#issuecomment-7024619871)
  - [Feedback sobre o fluxo de upload e sugestão de guia para localização de arquivos](https://github.com/supertuxkart/stk-code/pull/5907#issuecomment-7100699094)
- **Repositório de Diário e Notas do Semestre:** Documentado semanalmente (`semana-1.md` a `semana-13.md` e `notes/notas-0.md` a `notes/notas-final.md`), com capturas de tela completas na seção de **Anexos** ao final deste documento.

---

## 3. Relato do Processo

### Escolha do Projeto, Onboarding e o Frustrante Impasse no Windows
Desde a primeira semana, meu critério principal para a disciplina foi escolher algo que realmente me deixasse motivado a aprender coisas novas. Comecei com uma lista de 19 projetos cruzando meus interesses em jogos, computação gráfica e ferramentas de áudio, até filtrar para 4 opções (SuperTuxKart, GIMP, LMMS e Godot) e bater o martelo no **SuperTuxKart**. Senti que a melhor forma de começar a explorar o projeto era agir primeiro como um mero usuário: jogar o jogo, mas compilando tudo na minha máquina.

No Linux, o *onboarding* foi quase mágico: aprendi a usar o `subversion` (`svn`) para baixar os *assets*, entendi o papel de várias bibliotecas multimídia novas para mim (OpenAL, Vorbis, FreeType, HarfBuzz, SDL2) e como usar as flags recomendadas do CMake (`-DBUILD_RECORDER=off` e `-DNO_SHADERC=on`). Em cerca de 4 comandos o jogo compilou e rodou liso.

Porém, nas Semanas 2 e 3, decidi tentar fazer o build no Windows e esbarrei no meu primeiro grande entrave. Mesmo seguindo a documentação à risca com CMake e Visual Studio (MSVC), o executável compilava mas quebrava ao rodar, alegando a falta de uma tal `libc++.dll` que não vinha no pacote oficial de dependências. Investigando as branches e o GitHub Actions do repositório, descobri uma branch chamada `TestCI` onde os próprios mantenedores estavam mexendo na *toolchain* de compilação cruzada do Windows (`Switch to LLVM for Windows x86 cross-compilation`) e os builds da `master` estavam falhando. Tentei forçar a execução de todo jeito: injetei DLLs manualmente do `llvm-mingw`, tentei o runtime WinLibs (caindo em conflitos de assinatura ABI entre o `libc++` do Clang e o `libstdc++` do GCC dentro da `OpenAL32.dll`) e até migrei para o `MSYS2 CLANG64` + `Ninja`, onde o jogo compilava mas simplesmente não abria. Fechei a Semana 3 com um sentimento ambíguo de frustração por gastar tanto tempo em algo que deveria ser simples, e tomei a decisão de deixar o Windows de lado e focar 100% no Linux (migrando meu ambiente para o Arch Linux na Semana 4) para finalmente avançar para o código.

### Entendendo a Codebase, Primeiros Passos e o Contato com a Comunidade
Na Semana 4, estruturei meu fluxo de Git com Fork (`origin` vs `upstream`), o que inclusive me deu um *insight* muito bacana sobre o porquê de o Git exigir declarações explícitas de referências remotas, permitindo manter o fork sincronizado com a evolução do projeto sem interferir no repositório original. Olhando as issues marcadas como *for beginners* para a grande atualização *STK Evolution*, escolhi a **Issue #1771** (permitir escolher o ícone de perfil). Também aprendi da pior forma que trabalhar na branch experimental `BalanceSTK2` gerava erros de execução por falta de assets, então voltei para a `master`, que funciona como o verdadeiro *checkpoint* estável de desenvolvimento.

Para perder o medo inicial dos mais de 900 arquivos do projeto, comecei lendo com calma o `PlayerProfile` e o `PlayerManager`, e fazendo engenharia reversa do arquivo `~/.config/supertuxkart/config-0.10/players.xml` gerado na minha máquina. Fazendo testes manuais (sobrescrevendo o arquivo `1.png` do meu perfil e testando imagens quebradas para ver o fallback de `"?"` agir), as peças se encaixaram mentalmente.

No início da Semana 5, bateu a insegurança: *"E se alguém resolver atuar nessa issue bem no meio do meu semestre?"*. Criei coragem e deixei um comentário na issue me apresentando como estudante de Sistemas de Informação da USP e perguntando se podia assumir a tarefa. Em poucos minutos, recebi duas respostas que me deixaram muito animado: o próprio líder do projeto (`@Alayan-stk-2`) deu o aval dizendo que a implementação era bem-vinda desde que eu testasse bem e "não complicasse demais as coisas", e um contribuidor frequente (`@SewerFox`) respondeu explicando que lá o pessoal simplesmente faz o código e abre o PR, adicionando um *"PS: Sou Brasileiro também :) (mais daora ainda que também sou de São Paulo kkkk)"*.

### A Maior Dificuldade: A Trava do `ModalDialog`, a Virada com o Doxygen e o *Flow State*
Para não complicar, mudei minha ideia inicial de colocar o botão na tela de cadastro e passei para a tela de gerenciamento de usuários (`user_screen`), seguindo exatamente o mesmo padrão visual que o jogo já usava para escolher a cor do kart (`kart_color_slider_dialog`). Na Semana 6, criei o modal `IconSelectionDialog` e consegui renderizar dinamicamente o rosto de todos os personagens usando um `<ribbon_grid>` (`DynamicRibbonWidget`) no método `beforeAddingWidgets()`.

Mas na Semana 7 veio o maior perrengue técnico do semestre: dentro do modal, a grade ficava desalinhada, as setas não navegavam direito e, o pior de tudo, **clicar com o mouse nos ícones simplesmente não funcionava** (apenas passar o mouse e dar `Enter` no teclado selecionava o kart). Depois de bater muito a cabeça, fui investigar o despachante de eventos da engine (`src/guiengine/event_handler.cpp`, linha 765) e achei a trava exata:
```cpp
if (ModalDialog::isADialogActive() && (parent == NULL || parent->m_type != GUIEngine::WTYPE_RIBBON))
```
A engine bloqueava propositalmente cliques de mouse em filhos de `WTYPE_RIBBON` quando um `ModalDialog` estava ativo, porque *ribbons* dinâmicos foram pensados apenas para telas cheias (`Screen`)!

O início da Semana 8 foi o grande ponto de inflexão do meu semestre. Eu estava frustrado com o vai-e-vem da semana anterior e percebi que parte disso vinha de usar IA demais para tentar analisar a codebase por medo do tamanho dela, além de sentir falta de um guia claro de como os componentes conversavam entre si. Explorando o repositório, descobri que o projeto usava a convenção do **Doxygen**. Gerei a "enciclopédia" HTML do código localmente e decidi seguir no código **100% sem IA**, colocando a cara a tapa na documentação. A produtividade mudou da água para o vinho: fechei a persistência no perfil (`setIconFromKart`), descobri na Semana 9 por que o ícone não atualizava na hora (o motor Irrlicht guardava a textura antiga em cache pelo caminho do arquivo `1.png`, o que resolvi invalidando a textura via `irr_driver->removeTexture(old_tex)`), descobri na Semana 10 que a tela de usuários era replicada nas configurações (`TabbedUserScreen`) e abri meu **Draft PR (#5907)**.

O auge pessoal dessa jornada aconteceu na **Semana 11**: enquanto aguardava retorno no PR sobre o modal, decidi iniciar a segunda frente da issue (upload de imagem customizada) criando o `IconPathInputDialog` do zero. Foi uma semana em que trabalhei 100% por conta própria, me enfiando em outras telas do código, errando, ajustando e entrando em um *flow state* tão forte que construí a interface inteira e a trava do botão *Apply* mais rápido do que conseguia anotar no diário. Ver aquilo funcionando na tela sabendo que cada linha saiu do meu próprio entendimento deu uma sensação enorme de gratidão e ajudou a matar um pouco daquela síndrome do impostor que às vezes bate quando olhamos um projeto gigante.

### Feedbacks nas Revisões e Mudanças de Rota
Na Semana 12, após implementar toda a validação de imagem e suporte a tradução (`_("...")`), marquei o PR #5907 como *Ready for Review* explicando com transparência os detalhes pendentes do modal. Na Semana 13, o `@SewerFox` testou minha branch, confirmou que todo o sistema de troca de ícones funcionava como prometido e levantou dois pontos: o estilo visual da seleção e a necessidade de um sistema de *scroll*, já que muitos jogadores instalam dezenas de karts extras (*add-ons*).

Explicando para ele que o `ModalDialog` estava barrando os eventos nativos do `<ribbon_grid>`, propus converter o `IconSelectionDialog` em uma tela cheia (`Screen`), o que resolveria de uma tacada só o clique do mouse, a navegação por setas e a paginação nativa de *add-ons*. Ele apoiou a ideia na hora (*"taking in account that there is a real chance of some player have gazillion of installed karts, the screen may be the most suitable option imo"*). Em seguida, subi o fluxo de upload customizado no PR, que ele também testou e aprovou (*"Worked very well :)"*), sugerindo apenas adicionar algo ensinando o jogador a encontrar o caminho de uma imagem no PC. A partir desses dois feedbacks diretos da revisão:
1. Criei o terceiro diálogo (`IconPathInfoDialog`), acionado por um botão `Info` na tela de upload, trazendo um tutorial simples em texto para guiar o jogador;
2. Na reta final de dezembro, converti o antigo diálogo para a nova `IconSelectionScreen` (herdando de `Screen` e `ScreenSingleton`), eliminando todos os débitos técnicos de interface e ainda limpando o código (já que voltar da `Screen` pelo `StateManager` recarrega a `UserScreen` automaticamente, sem precisar passar ponteiros de `m_parent_screen`).

### O que eu faria diferente e Planos Futuros
Olhando para trás, o que eu certamente faria diferente seria: (1) não ter insistido tanto tempo no build quebrado do Windows nas semanas 2 e 3, mudando o foco para o Linux logo no primeiro sinal de problema no CI; (2) ter procurado e gerado a documentação do **Doxygen** já na primeira semana, encarando o código C++ sem medo desde o início; e (3) ter aberto o *Draft PR* mais cedo para discutir a questão de `ModalDialog` vs `Screen` com os mantenedores antes de bater tanta cabeça tentando alinhar o `<ribbon_grid>` na força bruta.

Sobre **continuar contribuindo**: com certeza vou acompanhar o PR #5907 até o fim e fazer tudo o que for preciso para ver esse código entrar na `master`! Sobre continuar no SuperTuxKart em si: talvez sim, agora que vou entrar de férias e já tenho um bom contexto da engine dele, seria super interessante e casaria muito bem com meus planos pessoais de estudar mais OpenGL e Computação Gráfica. Porém, algo que decidi que vou fazer em definitivo é **buscar um outro projeto open-source novo para contribuir**. O motivo é simples: meu maior aprendizado nessa disciplina foi perder o medo de tocar em código que não é meu e de encarar *large codebases*. Não virei sênior do dia para a noite, mas sinto que uma parte importante de mim amadureceu e hoje sei que, com paciência, dá tudo certo. Quero estressar e aprofundar ainda mais essa habilidade me colocando novamente do zero em um projeto que eu ainda não conheço!

---

## 4. Uso de Ferramentas de IA

Antes de utilizar qualquer ferramenta de IA no projeto, consultei na Semana 4 as diretrizes oficiais da comunidade do SuperTuxKart em seu guia de contribuição ([SuperTuxKart's policy on AI-generated code](https://supertuxkart.net/How_to_contribute_code#supertuxkarts-policy-on-ai-generated-code)). A política do projeto é clara e rigorosa:
- **Proíbe terminantemente** a submissão de código gerado por LLMs em Pull Requests (devido a questões de qualidade, alucinações e direitos autorais/licenciamento GPLv3).
- **Permite expressamente** o uso consciente de LLMs como ferramenta auxiliar de estudo para **analisar e compreender a estrutura de código existente**, desde que o desenvolvedor confirme manualmente o funcionamento e adquira entendimento genuíno.

Segui essa diretriz ética à risca durante todo o semestre. As ferramentas utilizadas (**Google Gemini** e **Antigravity**) foram empregadas nas seguintes etapas:
1. **Triagem de Build e Onboarding (Semanas 2 e 3):** Uso do Gemini para entender o papel das dependências listadas no CMake do Linux e para diagnosticar os erros de linkagem e conflitos de ABI (`libc++.dll` vs `libstdc++-6.dll`) durante as tentativas de compilação no Windows.
2. **Mapeamento Inicial da Arquitetura (Semanas 4 a 7):** Uso do Antigravity e do Gemini para localizar onde a lógica de perfis (`PlayerProfile`, `PlayerManager`, `KartPropertiesManager`) se conectava aos arquivos `.stkgui` no meio dos mais de 900 arquivos do repositório.
3. **Ruptura Deliberada na Implementação (Semanas 8 a 11):** Como relatado na Seção 3, a partir da Semana 8 optei por interromper o uso de IA na exploração e implementação, passando a usar exclusivamente o Doxygen e a leitura direta do código C++.
4. **Revisão Pontual de Convenções e Redação (Semanas 12 a Final):** Uso pontual do Antigravity para checar se alguma convenção do projeto faltava no código já escrito por mim (como a dica de envolver os textos do `IconPathInputDialog` com a macro de tradução `_("...")` e revisar cabeçalhos GPLv3/Doxygen), além de apoio na revisão dos textos em inglês enviados no PR e na estruturação inicial deste Relatório Final a partir das minhas 14 notas e postagens semanais. **Todo o código-fonte submetido no PR #5907 é 100% autoral.**

### Reflexão Pessoal sobre o Dilema com IA (Velocidade vs. Aprendizado)
Vale deixar um desabafo sincero sobre como foi lidar com IA ao longo deste semestre. Eu "briguei" bastante com esse dilema internamente: a IA é literalmente o futuro da nossa área e, no meu trabalho (estágio), uso ela o tempo todo porque lá o foco é velocidade de entrega. Porém, nos meus projetos pessoais e na faculdade, tento fazer o máximo para evitar depender dela, porque é um *tradeoff* constante entre **velocidade vs. aprendizado real**.

No começo do projeto, o medo de encarar uma codebase gigante em C++ me fez usar a IA como muleta para navegar nos arquivos, e isso acabou mais me confundindo e travando do que ajudando. Ter usado a IA apenas para quebrar o gelo do *onboarding* inicial e depois ter tido a firmeza de desligá-la na Semana 8, para então descobrir na Semana 11 que eu conseguia sim desbravar aquela codebase e construir as telas sozinho, foi uma das experiências mais gratificantes que já tive na graduação. Provou para mim mesmo que sou capaz de entender sistemas grandes e complexos na unha, sem precisar de atalhos.

<div class="page-break"></div>

## Anexos - Evidências Visuais da Contribuição

### 1. Primeiros Testes de Interface e Integração nas Telas de Usuário (`UserScreen` e `TabbedUserScreen`)
<div class="gallery-card">
  <p align="center">
    <img width="38%" src="../img/26-9-26/choose_icon_tests.png" alt="Primeiro teste de botão Choose Icon na Semana 5" />
    <img width="55%" src="../img/29-10-26/user_screen_tab_with_button.png" alt="Botão Choose Icon integrado na aba Players das configurações" />
  </p>
  <p class="gallery-caption">À esquerda: primeiro protótipo do botão "Choose Icon" (Semana 5). À direita: botão integrado na tela de gerenciamento de perfis e configurações (TabbedUserScreen).</p>
</div>

### 2. Evolução da Seleção de Ícones: Do Modal Inicial para a `IconSelectionScreen` em Tela Cheia
<div class="gallery-card">
  <p align="center">
    <img width="31%" src="../img/2-10-26/icon_dialog_unaligned.png" alt="Primeiro teste do modal desalinhado (Semana 6)" />
    <img width="31%" src="../img/18-10-26/selection_badge.png" alt="Feedback de seleção com OK_BADGE (Semana 8)" />
    <img width="31%" src="../img/1-11-26/partial_dialog.png" alt="Modal alinhado manualmente com botão Upload (Semana 10)" />
  </p>
  <p class="gallery-caption">Evolução do antigo IconSelectionDialog (Semanas 6 a 10): primeira renderização dinâmica desalinhada, inclusão do selo verde de confirmação (OK_BADGE) e alinhamento manual com botão de Upload.</p>
</div>

<div class="gallery-card">
  <p align="center">
    <img width="78%" src="../img/final/icon_screen.png" alt="Versão final em tela cheia IconSelectionScreen" />
  </p>
  <p class="gallery-caption">Versão final após revisão no PR #5907: conversão para tela cheia (IconSelectionScreen), resolvendo em definitivo o clique de mouse, navegação por setas e paginação de add-on karts.</p>
</div>

### 3. Evolução e Validação do Upload de Ícone Customizado (`IconPathInputDialog`)
<div class="gallery-card">
  <p align="center">
    <img width="47%" src="../img/5-11-26/icon_path_loading.png" alt="Estado inicial com botão Apply bloqueado (Semana 11)" />
    <img width="47%" src="../img/15-11-26/sad-path.png" alt="Validação de erro no caminho de arquivo (Semana 12)" />
  </p>
  <p class="gallery-caption">À esquerda: estado inicial do diálogo com o botão Apply desabilitado até a validação (Semana 11). À direita: feedback visual de erro (Sad Path) para arquivos inexistentes, extensão inválida ou fora da proporção 1:1.</p>
</div>

<div class="gallery-card">
  <p align="center">
    <img width="47%" src="../img/22-11-26/upload_icon_dialog.png" alt="Preview dinâmico do ícone validado (Semana 13)" />
    <img width="47%" src="../img/final/upload_icon.png" alt="Versão final do diálogo de upload com botão Info" />
  </p>
  <p class="gallery-caption">Fluxo de sucesso (Happy Path): imagem validada via driver de vídeo do Irrlicht, renderização da prévia dinâmica em tempo real, botão Apply liberado e adição do botão "Info" na versão final.</p>
</div>

### 4. Diálogo Instrucional de Ajuda (`IconPathInfoDialog`)
<div class="gallery-card">
  <p align="center">
    <img width="72%" src="../img/final/icon_path_info.png" alt="Diálogo informativo IconPathInfoDialog" />
  </p>
  <p class="gallery-caption">Modal informativo criado a partir do feedback de revisão no PR #5907, orientando o jogador sobre como localizar e copiar o caminho de um arquivo de imagem no computador.</p>
</div>
