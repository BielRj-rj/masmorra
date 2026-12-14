/** Hero class presentation: order, roles, stat bars, descriptions and equipment icons. */
import type { HeroClassId } from '@shared/types';

export const SLOT_ICONS = {
  arma: '<svg viewBox="0 0 24 24"><path d="M19 2h3v3L9.5 17.5l1.8 1.8-1.4 1.4-2-2L5 21.6 2.4 19l2.9-2.9-2-2 1.4-1.4 1.8 1.8z"/></svg>',
  armadura: '<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5.2 3.4 9.6 8 11 4.6-1.4 8-5.8 8-11V5z"/></svg>',
  amuleto:
    '<svg viewBox="0 0 24 24"><path d="M8 2h8l-4 5zM12 8a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 3.5L9.5 15 12 18.5 14.5 15z"/></svg>',
};

export const SLOT_NAMES = { arma: 'Arma', armadura: 'Armadura', amuleto: 'Amuleto' };

export const ICON_CLASS_ORDER = ['mago', 'guerreiro', 'assassino', 'arqueiro', 'necromante', 'curandeiro'];

export const ITEM_ICON_SVGS = {
  mago_arma:
    '<path d="M14 58 46 26" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/><path d="M14 58 46 26" stroke="#a8692e" stroke-width="3.5" stroke-linecap="round"/><circle cx="49" cy="15" r="11" fill="url(#G)"/><circle cx="45" cy="11" r="3.5" fill="#fff" opacity=".85"/><path d="M40 24l6 6 6-12" fill="none" stroke="#5a3418" stroke-width="4" stroke-linecap="round"/>',
  guerreiro_arma:
    '<path d="M50 6 56 8 58 14 26 46 18 38z" fill="url(#S)"/><path d="M50 9 23 36" stroke="#fff" stroke-width="2" opacity=".7"/><path d="M14 34 30 50" stroke="url(#G)" stroke-width="7" stroke-linecap="round"/><path d="M10 54 22 42" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/><circle cx="9" cy="55" r="4.5" fill="url(#G)"/>',
  assassino_arma:
    '<path d="M10 8 36 34 30 38 6 12z" fill="url(#S)"/><path d="M54 8 28 34 34 38 58 12z" fill="url(#S)"/><path d="M26 40 14 52M38 40 50 52" stroke="#3a2418" stroke-width="7" stroke-linecap="round"/><path d="M24 34 34 44M40 34 30 44" stroke="url(#G)" stroke-width="5" stroke-linecap="round"/>',
  arqueiro_arma:
    '<path d="M22 6c22 8 30 40 0 52" fill="none" stroke="#5a3418" stroke-width="8" stroke-linecap="round"/><path d="M22 6c22 8 30 40 0 52" fill="none" stroke="url(#G)" stroke-width="4" stroke-linecap="round"/><path d="M22 6v52" stroke="#e8e0d0" stroke-width="2"/><path d="M10 32h40" stroke="#8a5a2e" stroke-width="3"/><path d="M50 32l-8-5v10z" fill="url(#S)"/>',
  curandeiro_arma:
    '<path d="M32 22v38" stroke="#5a3418" stroke-width="7" stroke-linecap="round"/><path d="M32 22v38" stroke="url(#G)" stroke-width="3.5"/><path d="M32 2l12 12-12 12-12-12z" fill="url(#G)"/><path d="M32 7v14M25 14h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
  necromante_arma:
    '<path d="M40 60 40 8" stroke="#3a2418" stroke-width="7" stroke-linecap="round"/><path d="M40 8C26 2 10 10 8 26c8-10 20-12 32-8" fill="url(#S)"/><path d="M38 12C26 9 16 14 12 22" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/><circle cx="40" cy="8" r="5" fill="url(#G)"/>',
  mago_armadura:
    '<path d="M20 10h24l10 14-6 4v30H16V28l-6-4z" fill="url(#G)"/><path d="M28 10l4 10 4-10" fill="#0003"/><path d="M32 20v38" stroke="#ffd76b" stroke-width="4"/><path d="M16 54h32" stroke="#ffd76b" stroke-width="4"/><path d="M20 16c4 4 8 4 12 4" stroke="#fff8" stroke-width="2" fill="none"/>',
  guerreiro_armadura:
    '<path d="M12 12c8-4 14 2 20 2s12-6 20-2l2 16-8 6v22H18V34l-8-6z" fill="url(#S)"/><path d="M18 34h28M32 14v42" stroke="url(#G)" stroke-width="4"/><path d="M16 16c6-2 10 2 14 2" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>',
  assassino_armadura:
    '<path d="M32 4c-10 0-16 8-16 18L8 58h48l-8-36c0-10-6-18-16-18z" fill="url(#G)"/><path d="M24 22c0-6 4-10 8-10s8 4 8 10-4 8-8 8-8-2-8-8z" fill="#0c0a1e"/><circle cx="32" cy="36" r="3" fill="#e5484d"/><path d="M20 16c2-6 6-8 10-8" stroke="#fff6" stroke-width="2" fill="none"/>',
  arqueiro_armadura:
    '<path d="M14 10h12l6 6 6-6h12l4 16-6 2v30H16V28l-6-2z" fill="url(#G)"/><path d="M32 16v42" stroke="#3a2418" stroke-width="3"/><path d="M16 40h32" stroke="#3a2418" stroke-width="5"/><rect x="28" y="37" width="8" height="6" fill="#ffd76b"/><circle cx="26" cy="24" r="2" fill="#ffd76b"/><circle cx="38" cy="24" r="2" fill="#ffd76b"/>',
  curandeiro_armadura:
    '<path d="M18 10h28l10 14-6 4v30H14V28l-6-4z" fill="#f3efe4"/><path d="M18 10h28l10 14-6 4v30H14V28l-6-4z" fill="url(#G)" opacity=".45"/><path d="M32 22v20M24 30h16" stroke="#ffd76b" stroke-width="5" stroke-linecap="round"/><path d="M14 52h36" stroke="#ffd76b" stroke-width="4"/>',
  necromante_armadura:
    '<path d="M32 4c-10 0-15 8-15 16L10 52l6 6 6-6 5 6 5-6 5 6 5-6 6 6 6-6-7-32c0-8-5-16-15-16z" fill="url(#G)"/><path d="M25 20c0-5 3-8 7-8s7 3 7 8-3 7-7 7-7-2-7-7z" fill="#0c0a1e"/><circle cx="29" cy="20" r="1.8" fill="#7dff6a"/><circle cx="35" cy="20" r="1.8" fill="#7dff6a"/>',
  mago_amuleto:
    '<path d="M20 52h24l-4-8H24z" fill="#5a3418"/><circle cx="32" cy="28" r="18" fill="url(#G)"/><circle cx="26" cy="22" r="6" fill="#fff" opacity=".6"/><path d="M24 34c6 4 12 2 16-4" stroke="#fff6" stroke-width="2" fill="none"/>',
  guerreiro_amuleto:
    '<path d="M20 4l12 16 12-16" fill="none" stroke="#c0392b" stroke-width="6"/><circle cx="32" cy="38" r="18" fill="url(#S)"/><circle cx="32" cy="38" r="12" fill="url(#G)"/><path d="M32 30l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#fff" opacity=".85"/>',
  assassino_amuleto:
    '<circle cx="32" cy="38" r="17" fill="none" stroke="url(#S)" stroke-width="8"/><path d="M32 6l10 12-10 10-10-10z" fill="url(#G)"/><path d="M29 12l3-3 3 3" stroke="#fff" stroke-width="2" fill="none"/>',
  arqueiro_amuleto:
    '<path d="M18 16h22l4 42H22z" fill="#6b4423"/><path d="M18 16h22l4 42H22z" fill="url(#G)" opacity=".5"/><path d="M24 16 22 4M30 16V2M36 16l4-12" stroke="#5a3418" stroke-width="3"/><path d="M19 6l3-4 3 4zM27 4l3-4 3 4zM37 6l3-4 3 3z" fill="#e5484d"/><path d="M20 30h22" stroke="#ffd76b" stroke-width="3"/>',
  curandeiro_amuleto:
    '<path d="M22 6q10 10 20 0" fill="none" stroke="#ffd76b" stroke-width="3"/><path d="M32 12l14 20-14 26-14-26z" fill="url(#G)"/><path d="M32 22v24M24 32h16" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  necromante_amuleto:
    '<path d="M14 28c0-12 8-20 18-20s18 8 18 20c0 6-3 10-6 12v8H20v-8c-3-2-6-6-6-12z" fill="url(#S)"/><circle cx="25" cy="28" r="5" fill="#0c0a1e"/><circle cx="39" cy="28" r="5" fill="#0c0a1e"/><circle cx="25" cy="28" r="2" fill="url(#G)"/><circle cx="39" cy="28" r="2" fill="url(#G)"/><path d="M26 48v6M32 48v6M38 48v6" stroke="#0c0a1e" stroke-width="2"/>',
};

export const CLASS_DESCRIPTIONS = {
  mago: 'Magia à distância: mísseis, fogo, raios, gelo e meteoros. Pouca vida.',
  guerreiro: 'Corpo a corpo: espadadas, redemoinho, machados e pisões. Mais vida e armadura.',
  assassino: 'Rápido e letal: adagas, golpes das sombras, veneno e execução. Pouca vida.',
  arqueiro: 'Ataca de longe: flechas, chuva de flechas, armadilhas e um falcão.',
  necromante: 'Invoca esqueletos que lutam por você, drena vida e amaldiçoa.',
  curandeiro: 'Se cura sozinho: luz sagrada, aura, escudo divino e anjos.',
};

export const CLASS_ORDER: readonly HeroClassId[] = ['mago', 'guerreiro', 'assassino', 'arqueiro', 'necromante', 'curandeiro'];

export const CLASS_ROLES = {
  mago: 'Dano mágico',
  guerreiro: 'Tanque',
  assassino: 'Dano rápido',
  arqueiro: 'Distância',
  necromante: 'Invocador',
  curandeiro: 'Suporte',
};

export const CLASS_STAT_BARS = {
  mago: [2, 5, 3],
  guerreiro: [5, 3, 2],
  assassino: [2, 4, 5],
  arqueiro: [3, 4, 4],
  necromante: [3, 4, 3],
  curandeiro: [4, 2, 3],
};
