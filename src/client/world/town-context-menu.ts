/** Builds and opens contextual right-click menus for the town, exploration zones and interior rooms. */

import type { Vec2 } from '@shared/types';
import { CLASS_NAMES } from '../data/classes';
import { INTERIOR_RESIDENTS, NPC_SERVICE_TABS, ZONE_SCOUT } from '../data/npcs';
import { STORY_CHAPTERS, WORLD_THEMES } from '../data/story';
import { unspentAttributePoints } from '../game/attributes';
import { hasQuestReady } from '../game/npc-quests';
import { session } from '../game/session';
import { bestPhaseReached } from '../game/world-progress';
import { netSession, type RemotePlayer } from '../net/net-session';
import { sendSocketMessage } from '../net/socket';
import { nightDarkness } from '../render/lighting';
import { openAttributePanel } from '../ui/attribute-panel';
import { openWhisperTo } from '../ui/chat';
import { openContextMenu, type ContextMenuHeader, type ContextMenuItem } from '../ui/context-menu';
import { selectHeroSubTab } from '../ui/hero-tabs';
import { openWorldSheet, setTab } from '../ui/menu';
import { showTownToast } from '../ui/notifications';
import { renderMountButton } from '../ui/npc-services';
import { walkToNpc } from '../ui/town-hud';
import { hubLocation } from './hub-location';
import { runRoomAction } from './room-scene';
import { TOWN_DOORS, TOWN_QUICK_TRAVEL_SPOT, WORLD_PORTALS } from './town-layout';
import { TOWN_NPCS } from './town-npcs';
import { runTownAction } from './town-scene';
import { townHero, townInput } from './town-state';
import { runZoneAction } from './zone-scene';

const TAB_ICONS: Record<string, string> = {
  q: '📜',
  buy: '🛒',
  sell: '💰',
  bau: '🧰',
  casa: '🏠',
  ore: '⛏',
  pz: '🎣',
  forja: '🔥',
  up: '⬆',
  minf: '⛏',
  sub: '✨',
  sk: '⚡',
  tal: '🌟',
  msm: '🏰',
  rk: '🏆',
};

function walkToPoint(x: number, y: number): void {
  townHero.gm = false;
  townInput.pendingAction = null;
  townHero.tx = x;
  townHero.ty = y;
}

function toggleMount(): void {
  session.save.mountOn = session.save.mountOn ? 0 : 1;
  renderMountButton();
  showTownToast(session.save.mountOn ? '🧞 No tapete!' : 'Desceu do tapete');
}

function appendQuickHubActions(items: ContextMenuItem[], includeWorldMap: boolean): void {
  const freePoints = unspentAttributePoints(session.heroClass);
  items.push(
    {
      icon: '🎒',
      label: 'Mochila',
      separatorBefore: true,
      action: () => {
        setTab('heroi');
        selectHeroSubTab('equip');
      },
    },
    {
      icon: '⭐',
      label: 'Atributos',
      hint: freePoints > 0 ? `+${freePoints}` : undefined,
      action: () => openAttributePanel(),
    },
    {
      icon: '🛡',
      label: 'Herói',
      action: () => {
        setTab('heroi');
        selectHeroSubTab('heroi');
      },
    },
  );
  if (includeWorldMap) {
    items.push({
      icon: '🗺',
      label: 'Mapa dos mundos',
      action: () => openWorldSheet(session.world),
    });
  }
}

function findRemotePlayerAt(p2: Vec2): RemotePlayer | null {
  let best: RemotePlayer | null = null;
  let bestDist = Infinity;
  for (const u in netSession.P) {
    if (u === netSession.user) continue;
    const q = netSession.P[u];
    if (!q || q.wh !== 'town' || !q.c) continue;
    const rx = q.lx ?? q.x;
    const ry = q.ly ?? q.y;
    if (Math.abs(p2.x - rx) < 24 && p2.y < ry + 14 && p2.y > ry - 62) {
      const dist = Math.hypot(p2.x - rx, p2.y - (ry - 24));
      if (dist < bestDist) {
        bestDist = dist;
        best = q;
      }
    }
  }
  return best;
}

function showPlayerInfoToast(q: RemotePlayer): void {
  const clsName = q.c ? CLASS_NAMES[q.c] || q.c : 'Herói';
  const clanPart = q.tag ? ` · Clã [${q.tag}]` : '';
  const partyPart = netSession.party.includes(q.u) ? ' · No seu grupo' : q.pt ? ' · Em grupo' : '';
  showTownToast(`🔍 ${q.n} (@${q.u}) · ${clsName} Nv ${q.l || 1}${clanPart}${partyPart}`);
}

function buildRemotePlayerMenu(q: RemotePlayer): { header: ContextMenuHeader; items: ContextMenuItem[] } {
  const clsName = q.c ? CLASS_NAMES[q.c] || q.c : 'Herói';
  const inMyParty = netSession.party.includes(q.u);
  const rx = q.lx ?? q.x;
  const ry = q.ly ?? q.y;
  const header: ContextMenuHeader = {
    title: q.n || q.u,
    subtitle: `${clsName} · Nível ${q.l || 1}`,
    badge: q.tag ? `[${q.tag}]` : 'Online',
    accent: q.tag ? '#9ad5ff' : '#7dffb0',
  };
  const items: ContextMenuItem[] = [
    {
      icon: '🤝',
      label: inMyParty ? 'Já está no grupo' : 'Convidar pro grupo',
      hint: inMyParty ? 'Grupo' : undefined,
      disabled: inMyParty,
      action: () => sendSocketMessage({ t: 'pinv', to: q.u }),
    },
    {
      icon: '💬',
      label: 'Sussurrar',
      hint: '/w',
      action: () => openWhisperTo(q.u),
    },
    {
      icon: '🔍',
      label: 'Ver info',
      action: () => showPlayerInfoToast(q),
    },
    {
      icon: '👣',
      label: 'Andar até jogador',
      separatorBefore: true,
      action: () => walkToPoint(rx, ry + 34),
    },
  ];
  return { header, items };
}

function buildNpcMenu(id: string): { header: ContextMenuHeader; items: ContextMenuItem[] } {
  const N = TOWN_NPCS[id];
  const ready = hasQuestReady(id);
  const tabs = NPC_SERVICE_TABS[id] || [];

  const interact = (tab?: string) => {
    const dist = Math.hypot(townHero.x - N.x, townHero.y - N.y);
    if (dist < 78) {
      townHero.gm = false;
      townInput.pendingAction = null;
      runTownAction(tab ? { k: 'npc', id, tab } : { k: 'npc', id });
    } else {
      walkToNpc(id, tab);
    }
  };

  const header: ContextMenuHeader = {
    title: N.n,
    subtitle: N.r,
    badge: ready ? '🎁 Pronta' : undefined,
    accent: '#ffd76b',
  };

  const items: ContextMenuItem[] = [
    {
      icon: '💬',
      label: 'Conversar',
      hint: ready ? 'Recompensa!' : undefined,
      action: () => interact(),
    },
  ];

  // Add direct shortcuts for each service tab when the NPC offers multiple tabs
  if (tabs.length > 1) {
    tabs.forEach(([tabKey, tabLabel], idx) => {
      items.push({
        icon: TAB_ICONS[tabKey] || '✨',
        label: tabLabel,
        hint: tabKey === 'q' && ready ? '!' : undefined,
        separatorBefore: idx === 0,
        action: () => interact(tabKey),
      });
    });
  }

  return { header, items };
}

function buildRoomContextMenu(p2: Vec2): { header: ContextMenuHeader; items: ContextMenuItem[] } {
  const R = hubLocation.room!;
  const roomName = TOWN_DOORS[R.k]?.n || 'Interior';

  for (const n of R.npc) {
    if (Math.abs(p2.x - n.x) < 22 && p2.y < n.y + 8 && p2.y > n.y - 62) {
      const resident = INTERIOR_RESIDENTS[n.id];
      return {
        header: { title: resident.n, subtitle: resident.r },
        items: [
          {
            icon: '💬',
            label: `Falar com ${resident.n}`,
            action: () => {
              if (Math.hypot(townHero.x - n.x, townHero.y - n.y) < 70) {
                runRoomAction({ k: 'rn', id: n.id });
              } else {
                const a = Math.atan2(townHero.y - n.y, townHero.x - n.x);
                townHero.gm = false;
                townHero.tx = n.x + Math.cos(a) * 40;
                townHero.ty = n.y + Math.max(14, Math.sin(a) * 40);
                townInput.pendingAction = { k: 'rn', id: n.id };
              }
            },
          },
        ],
      };
    }
  }

  if (Math.abs(p2.x - R.door.x) < 42 && Math.abs(p2.y - R.door.y) < 34) {
    return {
      header: { title: 'Porta de saída', subtitle: roomName },
      items: [
        {
          icon: '🚪',
          label: 'Sair para o reino',
          action: () => {
            if (Math.hypot(townHero.x - R.door.x, townHero.y - R.door.y) < 50) {
              runRoomAction({ k: 'out' });
            } else {
              townHero.gm = false;
              townHero.tx = R.door.x;
              townHero.ty = R.door.y - 6;
              townInput.pendingAction = { k: 'out' };
            }
          },
        },
      ],
    };
  }

  if (R.k === 'casa' && Math.hypot(p2.x - 90, p2.y - 180) < 75) {
    const isNight = nightDarkness() > 0.2;
    return {
      header: { title: 'Cama', subtitle: roomName },
      items: [
        {
          icon: '🛏',
          label: isNight ? 'Dormir até de manhã' : 'Cochilar até a noite',
          action: () => {
            if (Math.hypot(townHero.x - 90, townHero.y - 230) < 70) {
              runRoomAction({ k: 'bed' });
            } else {
              townHero.gm = false;
              townHero.tx = 90;
              townHero.ty = 230;
              townInput.pendingAction = { k: 'bed' };
            }
          },
        },
      ],
    };
  }

  if (R.k === 'casa' && p2.y < 200 && p2.x > 140 && p2.x < 310) {
    return {
      header: { title: 'Troféus', subtitle: roomName },
      items: [
        {
          icon: '🏆',
          label: 'Ver troféus',
          action: () => runRoomAction({ k: 'tro' }),
        },
      ],
    };
  }

  const items: ContextMenuItem[] = [
    {
      icon: '👣',
      label: 'Andar até aqui',
      action: () => walkToPoint(p2.x, p2.y),
    },
    {
      icon: '🚪',
      label: 'Sair para o reino',
      separatorBefore: true,
      action: () => runRoomAction({ k: 'out' }),
    },
  ];
  appendQuickHubActions(items, false);
  return { header: { title: roomName, subtitle: 'Ações rápidas' }, items };
}

function buildZoneContextMenu(p2: Vec2): { header: ContextMenuHeader; items: ContextMenuItem[] } {
  const Z = hubLocation.zone!;
  const worldName = WORLD_THEMES[Z.w]?.[0] || `Mundo ${Z.w}`;

  if (Math.abs(p2.x - Z.sc.x) < 22 && p2.y < Z.sc.y + 8 && p2.y > Z.sc.y - 62) {
    return {
      header: { title: ZONE_SCOUT.n, subtitle: ZONE_SCOUT.r },
      items: [
        {
          icon: '💬',
          label: `Falar com ${ZONE_SCOUT.n}`,
          action: () => {
            if (Math.hypot(townHero.x - Z.sc.x, townHero.y - Z.sc.y) < 70) {
              runZoneAction({ k: 'sc' });
            } else {
              townHero.gm = false;
              townHero.tx = Z.sc.x;
              townHero.ty = Z.sc.y + 36;
              townInput.pendingAction = { k: 'sc' };
            }
          },
        },
      ],
    };
  }

  if (Z.gate && Math.abs(p2.x - Z.gate.x) < 120 && p2.y < Z.gate.y + 30 && p2.y > Z.gate.y - 180) {
    return {
      header: { title: 'Portão do Mundo Aberto', subtitle: worldName },
      items: [
        {
          icon: '⚔',
          label: 'Explorar o Mundo Aberto',
          action: () => {
            if (Math.hypot(townHero.x - Z.gate!.x, townHero.y - Z.gate!.y - 40) < 90) {
              runZoneAction({ k: 'gate' });
            } else {
              townHero.gm = false;
              townHero.tx = Z.gate!.x;
              townHero.ty = Z.gate!.y + 40;
              townInput.pendingAction = { k: 'gate' };
            }
          },
        },
      ],
    };
  }

  for (const q of Z.nodes) {
    if (Math.abs(p2.x - q.x) < 60 && p2.y < q.y + 36 && p2.y > q.y - 80) {
      const best = bestPhaseReached(Z.w);
      const locked = q.n > best + 1;
      const stageName = STORY_CHAPTERS[Z.w]?.n?.[q.n - 1] || `Fase ${q.n}`;
      return {
        header: {
          title: `Fase ${q.n}`,
          subtitle: stageName,
          badge: locked ? '🔒 Bloqueada' : undefined,
          accent: '#ff9a8a',
        },
        items: [
          {
            icon: locked ? '🔒' : '⚔',
            label: locked ? `Termine a fase ${best + 1} antes` : `Entrar na Fase ${q.n}`,
            disabled: locked,
            action: () => {
              if (Math.hypot(townHero.x - q.x, townHero.y - (q.y + 40)) < 70) {
                runZoneAction({ k: 'cave', n: q.n });
              } else {
                townHero.gm = false;
                townHero.tx = q.x;
                townHero.ty = q.y + 40;
                townInput.pendingAction = { k: 'cave', n: q.n };
              }
            },
          },
        ],
      };
    }
  }

  if (Math.hypot(p2.x - Z.back.x, p2.y - Z.back.y + 20) < 40) {
    return {
      header: { title: 'Portal de retorno', subtitle: 'Reino de Valdoria' },
      items: [
        {
          icon: '🌀',
          label: 'Voltar ao reino',
          action: () => {
            if (Math.hypot(townHero.x - Z.back.x, townHero.y - Z.back.y) < 55) {
              runZoneAction({ k: 'back' });
            } else {
              townHero.gm = false;
              townHero.tx = Z.back.x;
              townHero.ty = Z.back.y + 16;
              townInput.pendingAction = { k: 'back' };
            }
          },
        },
      ],
    };
  }

  const items: ContextMenuItem[] = [
    {
      icon: '👣',
      label: 'Andar até aqui',
      action: () => walkToPoint(p2.x, p2.y),
    },
  ];
  if (session.save.mount) {
    items.push({
      icon: '🧞',
      label: session.save.mountOn ? 'Descer do tapete' : 'Subir no tapete',
      action: toggleMount,
    });
  }
  appendQuickHubActions(items, true);
  items.push({
    icon: '🌀',
    label: 'Voltar ao reino',
    separatorBefore: true,
    action: () => runZoneAction({ k: 'back' }),
  });
  return { header: { title: worldName, subtitle: `Mundo ${Z.w}` }, items };
}

function buildMainTownContextMenu(p2: Vec2): { header: ContextMenuHeader; items: ContextMenuItem[] } {
  // 1. Online player in town
  const remotePlayer = findRemotePlayerAt(p2);
  if (remotePlayer) {
    return buildRemotePlayerMenu(remotePlayer);
  }

  // 2. Town NPC
  for (const id in TOWN_NPCS) {
    const N = TOWN_NPCS[id];
    if (Math.abs(p2.x - N.x) < 26 && p2.y < N.y + 30 && p2.y > N.y - 62) {
      return buildNpcMenu(id);
    }
  }

  // 3. World Portal
  const maxUnlockedWorld = Math.max(1, session.save.mundo || 1);
  for (const P of WORLD_PORTALS) {
    if (Math.abs(p2.x - P.x) < 50 && p2.y < P.y + 40 && p2.y > P.y - 140) {
      const locked = P.w > maxUnlockedWorld;
      const worldName = WORLD_THEMES[P.w]?.[0] || `Mundo ${P.w}`;
      return {
        header: {
          title: `Mundo ${P.w}`,
          subtitle: worldName,
          badge: locked ? '🔒 Selado' : 'Aberto',
          accent: locked ? '#ff9a8a' : '#7dffb0',
        },
        items: [
          {
            icon: locked ? '🔒' : '🌀',
            label: locked ? 'Ver requisito' : `Entrar no Mundo ${P.w}`,
            action: () => {
              if (Math.hypot(townHero.x - P.x, townHero.y - (P.y + 30)) < 75) {
                runTownAction({ k: 'por', w: P.w });
              } else {
                townHero.gm = false;
                townHero.tx = P.x;
                townHero.ty = P.y + 34;
                townInput.pendingAction = { k: 'por', w: P.w };
              }
            },
          },
          {
            icon: '🗺',
            label: 'Ver fases no mapa',
            action: () => openWorldSheet(P.w),
          },
        ],
      };
    }
  }

  // 4. Quick Travel Spot
  if (Math.hypot(p2.x - TOWN_QUICK_TRAVEL_SPOT.x, p2.y - TOWN_QUICK_TRAVEL_SPOT.y + 20) < 40) {
    const targetWorld = Math.min(10, maxUnlockedWorld);
    return {
      header: { title: 'Atalho rápido', subtitle: `Mundo ${targetWorld}` },
      items: [
        {
          icon: '⚡',
          label: `Ir pro Mundo ${targetWorld}`,
          action: () => {
            if (Math.hypot(townHero.x - TOWN_QUICK_TRAVEL_SPOT.x, townHero.y - TOWN_QUICK_TRAVEL_SPOT.y) < 60) {
              runTownAction({ k: 'quick' });
            } else {
              townHero.gm = false;
              townHero.tx = TOWN_QUICK_TRAVEL_SPOT.x;
              townHero.ty = TOWN_QUICK_TRAVEL_SPOT.y + 20;
              townInput.pendingAction = { k: 'quick' };
            }
          },
        },
        {
          icon: '🗺',
          label: 'Mapa dos mundos',
          action: () => openWorldSheet(targetWorld),
        },
      ],
    };
  }

  // 5. Town Door (Taverna / Casa)
  for (const k in TOWN_DOORS) {
    const D = TOWN_DOORS[k];
    if (Math.abs(p2.x - D.x) < 30 && p2.y < D.y + 6 && p2.y > D.y - 60) {
      return {
        header: { title: D.n, subtitle: 'Interior' },
        items: [
          {
            icon: '🚪',
            label: `Entrar em ${D.n}`,
            action: () => {
              if (Math.hypot(townHero.x - D.x, townHero.y - D.y - 14) < 44) {
                runTownAction({ k: 'door', d: k });
              } else {
                townHero.gm = false;
                townHero.tx = D.x;
                townHero.ty = D.y + 16;
                townInput.pendingAction = { k: 'door', d: k };
              }
            },
          },
        ],
      };
    }
  }

  // 6. Empty ground
  const items: ContextMenuItem[] = [
    {
      icon: '👣',
      label: 'Andar até aqui',
      action: () => walkToPoint(p2.x, p2.y),
    },
  ];
  if (session.save.mount) {
    items.push({
      icon: '🧞',
      label: session.save.mountOn ? 'Descer do tapete' : 'Subir no tapete',
      action: toggleMount,
    });
  }
  appendQuickHubActions(items, true);

  return {
    header: { title: 'Reino de Valdoria', subtitle: 'Ações rápidas' },
    items,
  };
}

/** Resolves the target under world coordinates `p2` and opens the floating context menu at `(clientX, clientY)`. */
export function openTownContextMenu(clientX: number, clientY: number, p2: Vec2): void {
  const { header, items } = hubLocation.room
    ? buildRoomContextMenu(p2)
    : hubLocation.zone
      ? buildZoneContextMenu(p2)
      : buildMainTownContextMenu(p2);
  openContextMenu(clientX, clientY, header, items);
}
