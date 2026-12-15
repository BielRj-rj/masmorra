/**
 * Slash commands typed in the chat (`/mute`, `/ban`, `/role`…). Every command
 * names the permission it needs; the table below is also what `/ajuda` lists,
 * so a player only ever sees the commands their role can run.
 */

import type { AccountRole, AdminDebugAction } from '@shared/types';
import { describeBan, describeSanctionEnd, type AccountAuthority } from './account-authority';
import { normalizeUsername } from './crypto';
import { isAccountRole, outranks, type Permission } from './permissions';

/** What a command may do to the world around it; the realtime hub provides it. */
export interface CommandHost {
  authority: AccountAuthority;
  now(): number;
  accountExists(username: string): boolean;
  /** Private system line to the player who typed the command. */
  reply(text: string): void;
  /** Closes the player's connection after telling them why. Returns false if they were offline. */
  kick(username: string, reason: string): boolean;
  announce(text: string): void;
  /** Debug action applied by the commanding admin's own client. */
  sendDebugAction(action: AdminDebugAction): void;
}

interface CommandContext {
  actor: string;
  args: string[];
  host: CommandHost;
}

interface ChatCommand {
  name: string;
  usage: string;
  description: string;
  permission?: Permission;
  run(ctx: CommandContext): void;
}

const MAX_MUTE_MINUTES = 7 * 24 * 60;
const MAX_BAN_HOURS = 365 * 24;
const MAX_AUDIT_LINES = 30;
const MAX_GIVE_AMOUNT = 1_000_000;
const MAX_GIVE_ITEMS = 10;
const GIVE_KINDS: Record<string, 'coins' | 'xp' | 'item'> = { moedas: 'coins', xp: 'xp', item: 'item' };

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

function parseBoundedInteger(raw: string | undefined, min: number, max: number): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return value >= min && value <= max ? value : null;
}

function restOf(args: string[], from: number): string {
  return args.slice(from).join(' ').trim();
}

/**
 * Checks that the target account exists, is someone else and ranks below the actor.
 * Replies with the reason and returns null otherwise.
 */
function resolveTarget(ctx: CommandContext, rawName: string | undefined): string | null {
  const { host, actor } = ctx;
  const target = normalizeUsername(rawName);
  if (!target) return null;
  if (!host.accountExists(target)) {
    host.reply(`A conta ${target} não existe.`);
    return null;
  }
  if (target === actor) {
    host.reply('Você não pode usar isso em você mesmo.');
    return null;
  }
  if (!outranks(host.authority.roleOf(actor), host.authority.roleOf(target))) {
    host.reply(`Sem permissão para agir sobre ${target}.`);
    return null;
  }
  return target;
}

function replyUsage(ctx: CommandContext, command: ChatCommand): void {
  ctx.host.reply(`Uso: ${command.usage}`);
}

const COMMANDS: ChatCommand[] = [
  {
    name: 'ajuda',
    usage: '/ajuda',
    description: 'mostra os comandos que você pode usar',
    run({ actor, host }) {
      const lines = ['/w <nome> <mensagem> — sussurro privado'];
      for (const command of COMMANDS) {
        if (!command.permission || host.authority.can(actor, command.permission)) {
          lines.push(`${command.usage} — ${command.description}`);
        }
      }
      host.reply(`Comandos (${host.authority.roleOf(actor)}):`);
      for (const line of lines) host.reply(line);
    },
  },
  {
    name: 'mute',
    usage: '/mute <nome> <minutos> [motivo]',
    description: 'silencia o jogador no chat',
    permission: 'chat.mute',
    run(ctx) {
      const minutes = parseBoundedInteger(ctx.args[1], 1, MAX_MUTE_MINUTES);
      if (!ctx.args[0] || minutes === null) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      const reason = restOf(ctx.args, 2) || 'sem motivo';
      const sanction = { until: ctx.host.now() + minutes * MINUTE_MS, reason, by: ctx.actor, at: ctx.host.now() };
      ctx.host.authority.mute(target, sanction);
      ctx.host.authority.record({ actor: ctx.actor, action: 'mute', target, detail: `${minutes} min: ${reason}` });
      ctx.host.reply(`${target} silenciado ${describeSanctionEnd(sanction)}.`);
    },
  },
  {
    name: 'unmute',
    usage: '/unmute <nome>',
    description: 'tira o silêncio',
    permission: 'chat.mute',
    run(ctx) {
      if (!ctx.args[0]) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      ctx.host.authority.unmute(target);
      ctx.host.authority.record({ actor: ctx.actor, action: 'unmute', target });
      ctx.host.reply(`${target} pode falar de novo.`);
    },
  },
  {
    name: 'kick',
    usage: '/kick <nome> [motivo]',
    description: 'derruba a conexão do jogador',
    permission: 'player.kick',
    run(ctx) {
      if (!ctx.args[0]) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      const reason = restOf(ctx.args, 1) || 'sem motivo';
      if (!ctx.host.kick(target, `Você foi desconectado por ${ctx.actor}. Motivo: ${reason}`)) {
        ctx.host.reply(`${target} não está online.`);
        return;
      }
      ctx.host.authority.record({ actor: ctx.actor, action: 'kick', target, detail: reason });
      ctx.host.reply(`${target} foi desconectado.`);
    },
  },
  {
    name: 'ban',
    usage: '/ban <nome> <horas|perm> <motivo>',
    description: 'bloqueia o login do jogador',
    permission: 'account.ban',
    run(ctx) {
      const permanent = ctx.args[1] === 'perm';
      const hours = permanent ? null : parseBoundedInteger(ctx.args[1], 1, MAX_BAN_HOURS);
      const reason = restOf(ctx.args, 2);
      if (!ctx.args[0] || (!permanent && hours === null) || !reason) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      const now = ctx.host.now();
      const ban = { until: hours === null ? null : now + hours * HOUR_MS, reason, by: ctx.actor, at: now };
      ctx.host.authority.ban(target, ban);
      ctx.host.kick(target, describeBan(ban));
      ctx.host.authority.record({ actor: ctx.actor, action: 'ban', target, detail: `${permanent ? 'perm' : `${hours} h`}: ${reason}` });
      ctx.host.reply(`${target} banido ${describeSanctionEnd(ban)}.`);
    },
  },
  {
    name: 'unban',
    usage: '/unban <nome>',
    description: 'libera o login de novo',
    permission: 'account.ban',
    run(ctx) {
      if (!ctx.args[0]) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      ctx.host.authority.unban(target);
      ctx.host.authority.record({ actor: ctx.actor, action: 'unban', target });
      ctx.host.reply(`${target} pode entrar de novo.`);
    },
  },
  {
    name: 'role',
    usage: '/role <nome> <player|mod|admin>',
    description: 'muda o cargo da conta',
    permission: 'account.role.set',
    run(ctx) {
      const role = ctx.args[1];
      if (!ctx.args[0] || !isAccountRole(role)) return replyUsage(ctx, this);
      const target = resolveTarget(ctx, ctx.args[0]);
      if (!target) return;
      const previous: AccountRole = ctx.host.authority.roleOf(target);
      ctx.host.authority.setRole(target, role);
      ctx.host.authority.record({ actor: ctx.actor, action: 'role', target, detail: `${previous} → ${role}` });
      ctx.host.reply(`${target} agora é ${role}.`);
    },
  },
  {
    name: 'announce',
    usage: '/announce <texto>',
    description: 'aviso para todos online',
    permission: 'server.announce',
    run(ctx) {
      const text = restOf(ctx.args, 0);
      if (!text) return replyUsage(ctx, this);
      ctx.host.announce(`📢 ${text}`);
      ctx.host.authority.record({ actor: ctx.actor, action: 'announce', detail: text });
    },
  },
  {
    name: 'audit',
    usage: `/audit [quantidade até ${MAX_AUDIT_LINES}]`,
    description: 'últimas ações da moderação',
    permission: 'audit.read',
    run(ctx) {
      const limit = parseBoundedInteger(ctx.args[0], 1, MAX_AUDIT_LINES) ?? 10;
      const entries = ctx.host.authority.recentAudit(limit);
      if (!entries.length) return ctx.host.reply('Nenhuma ação registrada ainda.');
      for (const entry of entries) {
        const when = new Date(entry.at).toLocaleString('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
        const target = entry.target ? ` ${entry.target}` : '';
        const detail = entry.detail ? ` (${entry.detail})` : '';
        ctx.host.reply(`${when} · ${entry.actor} ${entry.action}${target}${detail}`);
      }
    },
  },
  {
    name: 'tp',
    usage: '/tp <x> <y>',
    description: 'teleporta você (teste)',
    permission: 'debug.tools',
    run(ctx) {
      const x = Number(ctx.args[0]);
      const y = Number(ctx.args[1]);
      if (ctx.args.length < 2 || !Number.isFinite(x) || !Number.isFinite(y)) return replyUsage(ctx, this);
      ctx.host.sendDebugAction({ action: 'tp', x, y });
      ctx.host.authority.record({ actor: ctx.actor, action: 'tp', detail: `${x}, ${y}` });
    },
  },
  {
    name: 'god',
    usage: '/god',
    description: 'liga ou desliga a invencibilidade (teste)',
    permission: 'debug.tools',
    run(ctx) {
      ctx.host.sendDebugAction({ action: 'god' });
      ctx.host.authority.record({ actor: ctx.actor, action: 'god' });
    },
  },
  {
    name: 'give',
    usage: '/give <moedas|xp|item> <quantidade>',
    description: 'dá recursos para você (teste)',
    permission: 'debug.tools',
    run(ctx) {
      const kind = GIVE_KINDS[ctx.args[0] ?? ''];
      const max = kind === 'item' ? MAX_GIVE_ITEMS : MAX_GIVE_AMOUNT;
      const amount = parseBoundedInteger(ctx.args[1] ?? '1', 1, max);
      if (!kind || amount === null) return replyUsage(ctx, this);
      ctx.host.sendDebugAction({ action: 'give', kind, amount });
      ctx.host.authority.record({ actor: ctx.actor, action: 'give', detail: `${amount} ${ctx.args[0]}` });
    },
  },
  {
    name: 'limbo',
    usage: '/limbo',
    description: 'entra no Mundo 0 · Limbo dos Portais (teste)',
    permission: 'debug.tools',
    run(ctx) {
      ctx.host.sendDebugAction({ action: 'limbo' });
      ctx.host.authority.record({ actor: ctx.actor, action: 'limbo' });
    },
  },
];

const COMMANDS_BY_NAME = new Map(COMMANDS.map((command) => [command.name, command]));
COMMANDS_BY_NAME.set('help', COMMANDS_BY_NAME.get('ajuda')!);

export function isChatCommand(text: string): boolean {
  return text.startsWith('/');
}

/** Runs a `/command` typed by `actor`. Permission is checked here, on the server, every time. */
export function runChatCommand(text: string, actor: string, host: CommandHost): void {
  const [rawName = '', ...args] = text.slice(1).trim().split(/\s+/);
  const command = COMMANDS_BY_NAME.get(rawName.toLowerCase());
  if (!command) {
    host.reply(`Comando desconhecido: /${rawName}. Digite /ajuda.`);
    return;
  }
  if (command.permission && !host.authority.can(actor, command.permission)) {
    host.reply(`Sem permissão para usar /${command.name}.`);
    return;
  }
  command.run({ actor, args, host });
}
