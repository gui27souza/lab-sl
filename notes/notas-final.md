# Notas Final

# 23/11

- Tive um [retorno](https://github.com/supertuxkart/stk-code/pull/5907#issuecomment-7100699094) do meu colega BR no PR

> Worked very well :) <br>
> You should add something teaching the player how to find the localization of an image file (or maybe a calling for the system file selection screen)

- Acho q ele pode estar se referindo a 2 coisas diferentes (talvez ambos ao mesmo tempo :P kkk):

    - Se for algo próximo de um tutorial simples ao usuário: 
        - Acho válido, pensei em um botão de info que abre um dialog puramente com texto informativo de como 

    - Se for algo relacionado a abrir o file explorer, aí já n sei como funcionaria, preciso pensar

# 25/11

- Fiz um levantamento simples com o agy e cheguei a conclusão que simplesmente não compensava seguir com a solução de abrir o file explorer, não havia nenhum utilitário do tipo implementado (e não é nem um pouco do escopo da issue implementar), e em nenhuma outra parte do stk era feito algo do tipo, todas as soluções eram externas à implementação.

<br>

- Com isso, segui com a implementação de um simples dialog informativo, adicionei um botão no IconPathInputDialog que abre um modal com apenas texto.
- Encadear os dialogs assim, mata o dialog anterior, mas como a implementação é stateless, foi tranquilo seguir e abrir um novo nos caminhos.
- Tá sendo bem tranquilo de implementar, já é o terceiro dialog, já estou craque XD, a única coisa q eu não tinha lidado ainda é a questão do texto puro, que estou usando `<label>`, mas nada de muito diferente do esperado

- Dialog finalizado, coisa simples:

<p align="center">
    <img width="40%" src="../img/final/0.png">
    <img width="40%" src="../img/final/1.png">
</p>

---

- Iniciei a exploração das diferenças entre um dialog e uma screen para que eu possa fazer a conversão do IconSelection

## 8/12

- Retomando o projeto agora, por conta do final de semestre na faculdade, provas e outros trabalhos, só consegui voltar a atenção hoje.

- Consegui implementar por completo a nova screen (`IconSelectionScreen`), transpondo o antigo dialog para ela!
- Novamente acabei entrando naquele flow state e avancei mais rápido do que consegui documentar no momento, então vou deixar o detalhamento técnico do que rolou registrado no dia 9/12 abaixo.

- Amanhã pretendo documentar todo o processo e detalhes, além de commitar e finalizar minha contribuição, além de começar a escrever o relatório final.

- TO-DO:
    - Commit + comentário no PR
    - Documentação nas minhas notas pessoais
    - Iniciar relatório final

# 9/12

- Fazendo aquela documentação retroativa do que construí ontem na conversão do `IconSelectionDialog` para a nova `IconSelectionScreen` (`src/states_screens/options/icon_selection_screen.hpp`/`.cpp` e `data/gui/screens/icon_selection.stkgui`):

- Para o `icon_selection_screen`, basicamente repliquei a lógica já robusta existente no dialog anterior, mas adequando às especificidades de uma `Screen`, me baseando em screens similares (como a própria `user_screen` e telas de seleção).
- Diferenças arquiteturais de `ModalDialog` para `Screen` que precisei aplicar:
    - Herança de `GUIEngine::Screen` e do template `GUIEngine::ScreenSingleton<IconSelectionScreen>` (já que telas no STK seguem o padrão Singleton e ficam na pilha do `StateManager`, diferente dos dialogs que a gente dá `new` toda vez).
    - Como o construtor do Singleton é privado e sem parâmetros (`Screen("icon_selection.stkgui")`), criei um setter `setProfile(PlayerProfile* pp)` para passar o perfil selecionado antes de empilhar a tela. Na `BaseUserScreen`, a chamada mudou de `new IconSelectionDialog(...)` para:
      ```cpp
      IconSelectionScreen::getInstance()->setProfile(getSelectedPlayer());
      IconSelectionScreen::getInstance()->push();
      ```
    - O ciclo de vida também muda um pouquinho: separei a busca inicial dos widgets no `loadedFromFile()`, mantive a população dinâmica dos karts e a trava `#ifdef MOBILE_STK` no `beforeAddingWidget()`, atualizei o display no `init()` e limpei o `m_selected_kart` no `tearDown()`.
    - Para os eventos, em vez do `processEvent(eventSource)` dos modais, implementei o `eventCallback(Widget* widget, const std::string& name, const int playerID)`.

- As maiores mudanças de fluxo e limpeza foram:
    - **Remoção do botão de Cancel na Screen:** as screens do STK por padrão já têm aquele `<icon-button id="back" .../>` (a setinha de voltar no canto superior esquerdo) que aciona `StateManager::get()->escapePressed()`. Manter um botão de cancel lá embaixo na barra junto com o `upload` e `apply` ficava meio duplicado, então preferi remover e deixar só `Upload` e `Apply`.
    - **Desacoplamento total do `m_parent_screen` e reload automático:** não é mais necessário passar o ponteiro da `BaseUserScreen` para a screen de ícones nem para os dialogs (`IconPathInputDialog` e `IconPathInfoDialog`), e nem chamar `loadProfilesIcons()` manualmente no Apply! Como agora estamos numa `Screen` empilhada no `StateManager`, quando fazemos `StateManager::get()->escapePressed()` (seja voltando pela setinha, dando Apply num kart da grade, ou dando Apply lá no `IconPathInputDialog`), a engine desempilha a `IconSelectionScreen` e volta para a `UserScreen` (ou `TabbedUserScreen`), disparando automaticamente o `init()` dela — que já chama o nosso `loadProfilesIcons()` limpando o cache de textura e atualizando o avatar na hora!
    - **Fluxo natural entre a Screen e os Dialogs de Upload/Info:**
        - No `IconPathInputDialog`, quando o usuário clica em `Apply`, além do `ModalDialog::dismiss()` para fechar o modal, chamo `StateManager::get()->escapePressed()` logo em seguida para já fechar a `IconSelectionScreen` de fundo e devolver o jogador direto para a `user_screen` com o ícone novo aplicado.
        - Já no `Cancel` do `IconPathInputDialog` (ou `Cancel` do `IconPathInfoDialog`), mantive apenas o `ModalDialog::dismiss()`, assim ele fecha só o modal e o jogador continua na `IconSelectionScreen` caso queira escolher um kart normal. E no botão `Return` do `IconPathInfoDialog`, ele instancia novamente o `new IconPathInputDialog(m_player_profile)` voltando para a tela de digitar o path.
    - E o melhor de tudo: virando uma `Screen` completa, todos aqueles problemas bizarros que o `ModalDialog` causava no `<ribbon_grid>` (bloqueio de clique com mouse lá no `event_handler.cpp`, falta de navegação com as setas e paginação/scroll para quem tem muitos karts instalados) foram resolvidos de uma tacada só!

- Fiz um pente fino geral na documentação (Doxygen, cabeçalhos GPLv3 e limpeza de declarações antigas que sobraram do dialog) e removi o `icon_selection_dialog.stkgui` obsoleto.
- Fiz o commit final (`Convert IconSelectionDialog into IconSelectionScreen`) e dei o push para a branch do PR (#5907).
- Deixei um comentário de atualização lá no PR avisando que voltei da correria de fim de semestre e que tanto o `IconPathInfoDialog` quanto a conversão para `IconSelectionScreen` estão prontos e resolveram todos os débitos técnicos:

> Hello guys! Sorry for the delay, end-of-semester exams and college projects kept me quite busy these past few days XD
>
> I've just pushed the final changes:
> 1. **Added `IconPathInfoDialog`:** Following @SewerFox's suggestion, I added an `Info` button inside the upload dialog that opens a quick instructional modal explaining how to find and copy an image file path on the computer.
> 2. **Converted `IconSelectionDialog` into `IconSelectionScreen`:** Moving to a full Screen worked like a charm! All the previous GUI technical debts from the modal dialog are now completely resolved: mouse click selection, keyboard/arrow navigation, and native scrolling for add-on karts all work out of the box. It also simplified the code since returning from the screen automatically refreshes the user screen icons via the `StateManager` stack.
>
> I've removed the `[WIP]` tag and updated the PR description. Everything is working nicely and ready for review! Thanks again for all the guidance! XD

- Também removi a tag `[WIP]` do título do PR e atualizei a descrição principal lá no GitHub, tirando o status de WIP e marcando o checklist dos feedbacks do `@SewerFox` como concluídos:

> ## Summary
>
> Addresses issue #1771. Players can now pick a native kart icon or enter a custom file path to set as their profile icon directly from the User Screen (`UserScreen`) and Settings tab (`TabbedUserScreen`).
>
> ### Implemented Features:
>
> - **Native Kart Icons (`IconSelectionScreen`):**
>   - Full screen (`ScreenSingleton`) with dynamic loading of available karts/icons in a `<ribbon_grid>` (`DynamicRibbonWidget`).
>   - Full support for mouse click selection, keyboard/arrow navigation, and native scrolling/pagination when many karts or add-ons are installed.
>   - Persistence to player profile (`PlayerProfile::setIconFromKart`) and immediate texture cache reload (`BaseUserScreen::loadProfilesIcons`) upon returning to `UserScreen` and `TabbedUserScreen`.
> - **Custom Icon Upload (`IconPathInputDialog` & `IconPathInfoDialog`):**
>   - Dedicated input dialog to type/paste a local file path.
>   - Multi-step validation: file existence, allowed extensions (`.png`, `.jpg`, `.jpeg`), corrupted/unsupported file checks via video driver, and 1:1 aspect ratio tolerance (0.9 to 1.1).
>   - Dynamic preview of the selected image before applying.
>   - Instructional help dialog (`IconPathInfoDialog`) teaching players how to locate and copy an image file path on their computer.
>   - Profile persistence via `PlayerProfile::setIconFromPath(...)` (with DRY refactoring across `PlayerProfile` icon methods).
>   - Desktop-only workflow (disabled on mobile with `#ifdef MOBILE_STK`).
>
> ### Completed Feedback & Refinements:
>
> Following feedback from @SewerFox:
> - [x] Convert `IconSelectionDialog` into a full `Screen` (`IconSelectionScreen`) to natively support mouse selection, arrow key navigation, and pagination/scrolling when many karts/addons are installed.
> - [x] Add an instructional dialog (`IconPathInfoDialog`) guiding the player on how to find the location of an image file.
