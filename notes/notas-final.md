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

# 8/12

- Retomando o projeto agora, por conta do final de semestre na faculdade, provas e outros trabalhos, só consegui voltar a atenção hoje.

- Consegui implementar por completo a nova screen, transpondo o antigo dialog para ela

- Amanhã pretendo documentar todo o processo e detalhes, além de commitar e finalizar minha contribuição, além de começar a escrever o relatrótio final.

- TO-DO:
    - Commit + comentário no PR
    - Documentação nas minhas notas pessoais
    - Iniciar relatório final
