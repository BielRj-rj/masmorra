class_name TownNpcCatalog
extends RefCounted

## NPCs of the Lobby square: names, roles and lines from src/client/world/town-npcs.ts, placed in front of
## the matching building of the Godot Lobby (reino.gd). `sheet` is an LPC walk sheet (9 x 4 frames of 64 px).

const NPCS := [
	{
		"id": "rei", "name": "Rei Aldric", "role": "Rei de Valdoria",
		"sheet": "res://assets/sprites/npcs/npc_rei_walk.png", "pos": Vector3(-3.4, 0.0, -11.6),
		"lines": [
			"Valdoria precisa de você, herói. Os portais ao sul levam aos mundos tomados pelas trevas.",
			"Cada mundo libertado devolve um pedaço do reino. Não desista!",
		],
	},
	{
		"id": "ferreiro", "name": "Borin", "role": "Ferreiro",
		"sheet": "res://assets/sprites/npcs/npc_ferreiro_walk.png", "pos": Vector3(-8.6, 0.0, 9.0),
		"lines": [
			"Ferro quente, herói! Traga 3 itens iguais que eu fundo num melhor.",
			"Equipamento bom muda a sua cara e a sua força. Abre a mochila (I) e veste o melhor que tiver.",
		],
	},
	{
		"id": "mercador", "name": "Zara", "role": "Mercadora",
		"sheet": "res://assets/sprites/npcs/npc_mercador_walk.png", "pos": Vector3(6.8, 0.0, 1.8),
		"lines": [
			"Baús fresquinhos! Traga chaves que eu abro pra você.",
			"Quanto melhor a chave, melhor o que sai do baú.",
		],
	},
	{
		"id": "mestre", "name": "Mestre Orin", "role": "Mestre das Classes",
		"sheet": "res://assets/sprites/npcs/npc_sabio_walk.png", "pos": Vector3(10.5, 0.0, -7.0),
		"lines": [
			"Cada classe tem seu caminho. Mostre do que o seu herói é capaz.",
			"Treine sua classe e eu te ensino segredos: pontos de talento extra.",
		],
	},
	{
		"id": "capitao", "name": "Capitão Tor", "role": "Capitão da Guarda",
		"sheet": "res://assets/sprites/npcs/npc_guarda_walk.png", "pos": Vector3(11.5, 0.0, 10.9),
		"lines": [
			"Missões do dia no quadro! Elas renovam toda meia-noite.",
			"Faça as três e ganhe um bônus extra.",
		],
	},
	{
		"id": "arena", "name": "Gruk", "role": "Mestre da Arena",
		"sheet": "res://assets/sprites/npcs/npc_orc_walk.png", "pos": Vector3(-7.0, 0.0, 1.6),
		"lines": [
			"GRUK GOSTA DE LUTA! Vença arenas, saqueie acampamentos.",
			"Elites são fortes. Gruk paga bem por cada uma.",
		],
	},
]
