# PA Trainer

App desktop de apoio para o [Padventures](https://www.padventures.org/) (OT Pokémon): mapa de spawns offline e guia de onde treinar cada pokémon.

Autor: Rodrigo Caon — [rodrigocaon.com.br](https://rodrigocaon.com.br)

![Mapa com os melhores locais para treinar o Venusaur em Kanto](docs/screenshots/mapa-treino.png)

## Funções

### Onde treinar

Escolha um dos seus pokémons e o mapa destaca os locais onde ele tem vantagem de tipo, usando as fraquezas reais de cada pokémon do jogo. Cada local mostra quantos alvos são bons, o XP médio e os requisitos de acesso; a lista pode ser ordenada por vantagem ou por XP.

### Mapa de spawns

Reprodução do [mapa oficial](https://map.padventures.org/) com todos os spawns, busca por pokémon, filtro por região (Kanto, Johto, Hoenn, Orange, Alola), por requisito de acesso (DACC, Surf, Fly, Cut…) e por nível.

![Busca de um pokémon no mapa, com a lista de locais e os pokémons do spawn selecionado](docs/screenshots/mapa-busca.png)

### Pokédex

Todas as fichas da Pokédex oficial, com filtro por nome, tipo, geração, TM aprendido e "só os que aparecem no mapa". A ficha traz atributos, fraquezas, os TMs que o pokémon aceita (com a TM Task de cada um: nível, quem derrotar e itens) e atalhos para ver os locais no mapa ou adicionar ao time.

![Pokédex filtrada pelo tipo Fogo, com a ficha do Charizard aberta](docs/screenshots/pokedex.png)

### Missões

As missões da [wiki](https://pt.padventures.info/Miss%C3%B5es), agrupadas pela cidade onde começam, com filtro por região, cidade, texto e "só as que posso fazer" (pelo nível e pelas habilidades marcadas no mapa). A ficha mostra dificuldade, nível, requisitos, recompensas e etapas, com atalhos para ver a cidade no mapa e abrir a página da missão na wiki. A cidade de cada missão é detectada na página dela; correções manuais ficam em `scripts/missions.mjs`.

### Vantagens e desvantagens

Uma linha por tipo, com o que ele vence e o que o vence. Passar o mouse mostra todos os multiplicadores (×2, ×½, ×0), atacando e defendendo.

![Tabela de vantagens e desvantagens com o tipo Fogo fixado](docs/screenshots/tipos.png)

### Meus pokémons

Cadastro de todos os seus pokémons com apelido e nível, salvo localmente. Marque os 6 que estão com você (time atual) para que só eles apareçam em "Treinar com" no mapa, e filtre a lista por tipo. O botão Treinar leva direto ao mapa com as recomendações.

![Tela Meus pokémons com o time atual de seis e os filtros por tipo](docs/screenshots/meus-pokemons.png)

### Temas

Dois temas de cor, trocados pelo seletor no menu lateral: Esmeralda (escuro) e Pokédex (vermelho e branco).

![Mapa no tema Pokédex, com os locais de treino do Charizard em Hoenn](docs/screenshots/tema-pokedex.png)

## Stack

Tauri v2 (Rust) · Vue 3 · Vite · Tailwind CSS v4 · Leaflet

## Como rodar

Requisitos: Node.js 20+, Rust e os [pré-requisitos do Tauri](https://tauri.app/start/prerequisites/).

```bash
npm install
npm run tauri dev     # desenvolvimento
npm run tauri build   # gera o instalador
```

## Atualizar os dados

Os tiles do mapa, os spawns, os sprites, a Pokédex e os TMs ficam em `public/` e vêm do site oficial; as missões vêm da wiki:

```bash
npm run scrape              # baixa só o que falta
npm run scrape -- --refresh # rebaixa spawns, Pokédex, TMs e missões
```

## Estrutura

- `scripts/scrape.mjs` — coleta mapa, spawns, Pokédex, TMs e TM Tasks
- `scripts/missions.mjs` — lê as missões da wiki e descobre a cidade de cada uma
- `src/lib/` — estado, tabela de tipos, recomendação de treino, requisitos e regiões
- `src/components/` — telas (mapa, Pokédex, missões, tipos, meus pokémons)
- `src-tauri/` — app Tauri; os comandos Rust salvam o time em disco

Os dados e imagens do jogo pertencem ao Padventures; este é um projeto de fã, sem vínculo oficial.
