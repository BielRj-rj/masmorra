// @ts-nocheck
/*
 * Transitional runtime extracted from original jogo/index.html.
 * Phase 2 progressively moves subsystems into strictly typed TypeScript modules:
 * - Extracted: data/*, world/town-*.ts, world/open-world-layout.ts, render/*, ui/dom.ts, game/loop.ts,
 *   game/world-progress.ts, net/api.ts
 * - Shared state lives in render/view.ts, game/clock.ts, game/session.ts and game/current-run.ts,
 *   so extracted modules can import it instead of reaching into this closure.
 * - Next: render/, world/, combat/, ai/, ui/
 */
import { clamp, distanceBetween, TAU } from '@shared/math';
import { FXN, LPC_MANIFEST, PRD } from '../data/assets';
import { abLvOf, ATR, ATP, atEff, atFx, NAMES, xpFor, XPK } from '../data/classes';
import {
  CMUL,
  COLS,
  icoH,
  IKIND,
  INAME,
  ISTAT,
  itemImg,
  itxt,
  ITYPE,
  ival,
  pixelate,
  PRIM,
  RNAME,
  SETN,
  SLOTS,
} from '../data/items';
import { createFixedStepController } from './loop';
import { dirOfA, drawGlow } from '../render/glow';
import { getElement, setHtml, setText, setWidth } from '../ui/dom';
import { ABILITY_CARDS, ABILITY_EVOLUTIONS, ICON_PATHS, ORBITING_ABILITIES, ACTIVE_SKILLS_BY_CLASS, createStatCard, SUBCLASSES_BY_CLASS, SUBCLASS_UNLOCK_LEVEL, findActiveSkill } from '../data/abilities';
import { ENEMY_PARTICLE_COLORS, ENEMY_STATS, ENEMY_NAMES, PHASE_SPAWN_TABLES, RANGED_ENEMY_ATTACKS } from '../data/enemies';
import { CLASS_BASE_STATS, CHEST_TIERS, KEY_RARITY_FILTERS, KEY_RARITY_NAMES, FURNITURE_CATALOG, DUNGEON_MODES, DAILY_QUESTS, RARITY_PRICES, scaledCoinReward, TALENT_TREES, TALENT_TREE_COLORS, PERMANENT_UPGRADES, upgradeCost, questRewardXp, characterSlotPrice } from '../data/progression';
import { CLASS_DESCRIPTIONS, CLASS_ORDER, CLASS_ROLES, CLASS_STAT_BARS, ICON_CLASS_ORDER, ITEM_ICON_SVGS, SLOT_ICONS, SLOT_NAMES } from '../data/heroes';
import { STORY_CHAPTERS, TUTORIAL_STEP_HINTS, TUTORIAL_STEP_NPCS, WORLD_THEMES } from '../data/story';
import { DIALOGUE_THEMES, INTERIOR_RESIDENTS, NPC_SERVICE_TABS, ZONE_SCOUT } from '../data/npcs';
import { TOWN_NPC_POSITIONS, TOWN_ARCH, TOWN_BANNER_XS, TOWN_BARN, TOWN_BOX_COLLIDERS, TOWN_ELLIPSE_COLLIDERS, TOWN_DOCK, TOWN_DOORS, TOWN_FARM, TOWN_GUILD_HALL, TOWN_HEIGHT, TOWN_HOUSES, TOWN_EAST_HOUSES, TOWN_DECOR_EXCLUSION_ZONES, TOWN_LAKE, TOWN_STREET_LAMPS, TOWN_WINDMILL, TOWN_OBELISK, TOWN_PET_SHOP, TOWN_GUARD_POST, TOWN_QUICK_TRAVEL_SPOT, TOWN_ROADS, TOWN_SEA_POLYGON, TOWN_SPAWN, TOWN_WIDTH, TOWN_WELL, TOWN_MIN_X, TOWN_WAYPOINT_GRAPH, isOnDock, relocateBox, relocationOffset, WORLD_PORTALS } from '../world/town-layout';
import { DUNGEON_SIZE, OPEN_ZONE_HEIGHT, OPEN_ZONE_WIDTH, OPEN_WORLD_COLUMNS, OPEN_WORLD_ROWS } from '../world/open-world-layout';
import { view } from '../render/view';
import { notifyHeroDefeated, onHeroDefeated } from '../combat/hero-defeat';
import { clock } from './clock';
import { session } from './session';
import { currentRun } from './current-run';
import { hubLocation } from '../world/hub-location';
import { loadedImages, drawPropSprite, drawEffectFrame, drawEffectFrameOn, drawPropSpriteOn, spriteSheetState } from '../render/sprites';
import { drawSpeechBubble, fillRadialGlow, hexToRgb, drawOutlinedLabel, drawGroundShadow } from '../render/canvas-shapes';
import { nightDarkness, drawNightOverlay } from '../render/lighting';
import { phasesInWorld, bestPhaseReached } from './world-progress';
import { townCamera, townChunkCache, driftingClouds, fireflies, townHero, townWalkers, townScene, townInput } from '../world/town-state';
import { isInsidePolygon, isInSea, isDecorationBlocked, isOnPavement } from '../world/town-collision';
import { drawPlazaArch, drawArenaFloor, drawBarn, drawQuestBoard, drawFlyingCarpet, drawHomeGarden, drawCastle, drawDockFront, drawFence, drawForge, drawForgeFront, drawFountain, drawGuildHall, drawGuildHallFront, drawHouse, drawTownHouse, drawKiroCamp, drawKiroFront, drawLake, drawStreetLamp, drawArcaneTower, drawArcaneTowerFront, drawWindmill, drawObelisk, drawPetShop, drawPlazaFloor, drawWorldPortal, drawGuardPost, drawQuickTravelCircle, drawArenaWall, drawArenaWallFront, drawScarecrow, drawShip, drawMarketStall, drawMarketStallFront, drawTree, drawWell, drawWorkshop, drawWorkshopFront, traceLakeOutline, drawPortalOpening, drawAmbientLife, drawTownOutskirts, townLightSources, stepTownWalker, zoneLightSources } from '../world/town-render';
import { randomUnit, mulberry32 } from './random';
import { gameContext, gameCanvas } from '../render/game-canvas';
import { fillWorldCircle, drawWorldGlow } from '../render/world-shapes';
import { topLayerQueue, flushTopLayer } from '../render/top-layer';
import { spawnParticleBurst, spawnSpriteEffect } from './run-effects';
import { clearSavedRun, loadSavedRun, persistSave, persistRun, onSavePersisted } from './save-storage';
import { getClassSave, addChestKeys, addToInventory, getCharacterLevel, getChestKeys, getCraftingMaterials } from './character-save';
import { createItem, rollItemRarity } from './item-factory';
import { getQuestCounter, incrementQuestCounter, getQuestCounters } from './quest-counters';
import { showBanner, renderPhaseDots } from '../ui/run-hud';
import { baseEnemyLevel, currentEpisode, episodeOf, pickEnemyTypeForTier, pickEnemyType, spawnEnemy, createEnemy } from '../combat/enemy-spawning';
import { dungeonFloorPatterns, createBrickFloorPattern, buildThemedFloorPatterns } from '../world/dungeon-floors';
import { isInsideRoom, movePlayer, isWalkable } from '../world/level-collision';
import { buildExplorationLevel, buildCorridorLevel, decorateRoom, updatePacksAndCamps, planEnemyPack, populateExplorationLevel, spawnEnemyPack, pickSpawnPosition, startRoomWave } from '../world/dungeon-generation';
import { openWorldChunkCache, worldCounterSuffix, buildOpenWorld, scatterOpenWorldDecor, populateOpenWorld, placeSubAreaEntrances } from '../world/open-world';
import { drawHomeCamp, drawSubAreaEntrance, drawMonsterLair, drawFallenLog, drawLandmark, drawMushroom, drawOreVein, drawPond, drawRuinColumns, drawMinimapObjectives, openWorldRenderCache } from '../world/open-world-render';
import { enterSubArea, exitSubArea, updateSubAreaEntrances } from '../world/sub-areas';
import { isZoneBlocked, stepZoneMob, buildZoneMap, buildFirstZoneMap, showZoneTitle } from '../world/zone-map';
import { drawZoneCamp, drawPhaseCave, drawOpenWorldGate, drawZoneReturnPortal, renderZoneBackground } from '../world/zone-render';
import { kiroActiveWorld, firstWorldQuests, worldQuests, currentZoneQuests, zoneKillCount, isZoneQuestReady } from './zone-quests';
import { getResidentQuestState, isRoomBlocked, buildInteriorRoom, hasResidentQuestReady } from '../world/rooms';
import { drawBed, drawRoomFloorAndWalls, drawTavernTable } from '../world/room-render';
import { heroAttackRange, hasLineOfSight, findNearestEnemy, findNearestEnemies, isEnemyVisible } from '../combat/targeting';
import { explodeAt, damageEnemy, damageHero, killEnemy } from '../combat/damage';
import { launchHeroProjectile, launchEnemyProjectile } from '../combat/projectiles';
import { spawnExplosionEffect, drawImpactEffects, updateImpactEffects } from '../render/impact-effects';
import { AUTO_ABILITY_CASTERS, orbitingProjectileCount, orbitingProjectilePosition } from '../combat/auto-abilities';
import { castActiveSkill, getSkillLoadout, skillPowerMultiplier, updateActiveSkillEffects } from '../combat/active-skills';
import { updateBossAttacks, updateIdleEnemy, alertEnemyPack } from '../ai/enemy-ai';
import { offscreenSpawnPosition, displayedEnemyLevel } from '../combat/enemy-placement';
import { startHeroDash } from '../combat/hero-dash';
import { getSubclassAbility, subclassChapters, getUnlockedSubclass, getSubclassProgress } from './subclasses';
import { openExitPortal } from '../world/exit-portal';
import { getAttributeAllocation, unspentAttributePoints } from './attributes';
import { bestEpisodeReached, gainExperience } from './experience';
import { CLASS_UPGRADE_CARDS, SHARED_STAT_CARDS, canTakeCard, availableEvolutionCards, upgradeCardPool, cardRarity, rollCardRarity } from './upgrade-cards';
import { createRunHero } from './run-hero-factory';
import { applyTalents, talentPointsInBranch, unspentTalentPoints } from './talents';
import { forgeItems, equippedItemCount, highestEquippedRarity, equippedRarityTiers, itemDisplayName, itemSellPrice } from './equipment';
import { addDungeonKeys, refreshDungeonKeys, spendDungeonKey } from './dungeon-keys';
import { npcQuestLine, dailyQuestProgress, grantReward, currentNpcQuest, getDailyQuestState, questProgressKey, hasQuestReady, describeReward } from './npc-quests';
import { reputationDiscountFactor, formatHearts, reputationHearts } from './reputation';
import { isMounted, mountSpeedMultiplier } from './mount';
import { hasFurniture } from './furniture';
import { refreshAttributeBadge, showTownToast } from '../ui/notifications';
import { netSession } from '../net/net-session';
import { callServerApi, pingServer, pushSaveToServer, reloadForNewVersion } from '../net/server-api';
import { sendSocketMessage } from '../net/socket';
import { escapeHtml, escapeUserText } from '../ui/escape';
import { CHAT_CHANNEL_NAMES, renderChatLog, sendChatInput, renderChatFeed, receiveChatMessage, showPartyInvite } from '../ui/chat';
import { describePlayerLocation, refreshClanList, renderSocialPanel } from '../ui/social-panel';
import { showLoginForm } from '../ui/login';
import { heroDrawers, PROCEDURAL_HERO_DRAWERS, drawArcher, drawAssassin, drawBat, drawGolem, drawHealer, drawLich, drawMage, drawNecro, drawOgre, drawSkeleton, drawWarrior, drawBodyShadow } from '../render/procedural-sprites';
import { drawSparkles } from '../render/sparkles';
import { heldWeaponImages, drawHeldWeapon, drawSpriteSheetFrame, heldWeaponImage, equippedWeapon } from '../render/held-weapon';
import { chestKeyIconHtml, itemIconIndex, itemIconSvg } from '../ui/item-icons';
import { bossPortraits, worldMapBackgrounds, bossPortrait, renderWorldMapBackground } from '../render/world-map-art';
import { talentIconCache, renderTalentPanel, talentIcon } from '../ui/talent-panel';
import { renderHeroPanel } from '../ui/hero-panel';
import { renderEndlessRecords, renderShopPanel } from '../ui/shop-panel';
import { questTrackerHtml, questIcon, questRowHtml, renderContinueButton, rewardChipsHtml } from '../ui/quest-cards';
import { renderMountButton, dungeonMasterHtml, skillTrainerHtml, zaraDailyOffers } from '../ui/npc-services';
import { closeAttributePanel, attributePanelHtml, applyAttributeChangeToRun, openAttributePanel, renderAttributePanel } from '../ui/attribute-panel';
import { initCharacterRoster, currentCharacter, grantTesterGiftOnce, heroDisplayName } from './characters';
import { closeCharacterSelect, characterSelect } from '../ui/character-select';
import { tutorialPrompts, isTutorialActive, tutorialStep } from './tutorial';
import { attackInput, syncAttackButton, releaseJoystick, virtualJoystick, pressedKeys, resetInput } from './input-state';
import { exportDamageLog, finishRun, runStatsHtml } from './run-end';
import { phaseDisplayName, showNodeInfo, showWorldIntro } from '../ui/run-announcements';
import { frameTimers } from './frame-timers';
import { menuState, heroPreview } from '../ui/menu-state';
import { dialogueState } from '../ui/dialogue-state';
import { equipmentSheetCache, drawLpcSprite } from '../render/lpc-sprites';
import { resizeViewport } from '../render/viewport';
import { drawOpenWorldEntity, drawOpenWorldGround, openWorldGrassPattern, openWorldGroundChunk } from '../world/open-world-ground';
import { finishOpenWorldRun } from './open-world-run-end';
import { updateSkillButtons } from '../ui/skill-buttons';
import { subclassTrainerHtml } from '../ui/subclass-trainer';
import { startPhase } from './phase-start';
import { showOverlay } from '../ui/overlays';
import { showGameOverScreen } from '../ui/game-over';
import { chooseUpgradeCard, openLevelUpChoice } from '../ui/level-up';
import { renderEquipmentPanel, itemUpgradeCost } from '../ui/equipment-panel';
import { selectHeroSubTab } from '../ui/hero-tabs';
import { renderSelectedPhaseInfo } from '../ui/world-map-info';
import { renderGameModesPanel, drawGameModeBanners } from '../ui/game-modes-panel';
import { renderTownBackgroundArea, buildTownBackground, townBackgroundChunk } from '../world/town-background';
import { queueTownScenery } from '../world/town-scenery';
import { handleRoomPointerDown, handleZonePointerDown } from '../world/hub-pointer';
import { zaraShopHtml } from '../ui/zara-shop';
import { renderClassChoices, renderSelectedClassInfo } from '../ui/character-create';
import { showDialoguePortrait, restartDialogueStage, typeDialogueLine, finishTypingLine, showStoryPage } from '../ui/dialogue-box';
import { enterOnlineMode, connectRealtime } from '../net/online-mode';
import { queueRemotePlayersInTown } from '../render/remote-players';
import { drawHero, loadEquipmentSheet, drawTownHero } from '../render/hero-sprites';
import { clearPhase, continueRun, nextPhase, startRun } from './run-flow';
import { tickExploration, tickOpenWorld } from '../world/open-world-tick';
import { renderPauseStatsPanel, togglePause } from '../ui/pause-menu';
import { updateCombatHud } from '../ui/combat-hud';
import { renderWorldMap, drawFloatingIsland } from '../ui/world-map';
import { refreshMainMenu, checkDailyReward, navigateSidebar, openWorldSheet, setTab, returnToMainMenu } from '../ui/menu';
import { buyChest, playChestOpenAnimation } from '../ui/chest-opening';
import { TOWN_NPCS, drawTownNpc, isTownBlocked } from '../world/town-npcs';
import { closeDialogue, renderTownHud } from '../ui/town-hud';
import { openChoiceDialogue, drawDialogueStage, renderNpcDialogue, renderNpcQuestTab, showLockedWorldDialogue, openNpcDialogue, openStoryDialogue, openSimpleStoryDialogue } from '../ui/dialogue';
import { drawTutorialIndicator, startTutorialIntro, completeTutorialAtPortal, setTutorialStep, tryTutorialTalk, tutorialTarget } from './tutorial-flow';
import { queueHouseInterior, drawRoom, enterRoom, exitRoom, runRoomAction } from '../world/room-scene';
import { drawZone, enterZone, exitZone, runZoneAction } from '../world/zone-scene';
import { drawTown, runTownAction } from '../world/town-scene';
import { animateCharacterSelect, enterCharacter, renderCharacterList, openCharacterSelect, renderSelectedCharacterPreview } from '../ui/character-flow';
import { completeLogin, submitLoginForm, applyCloudSave } from '../net/auth-flow';
import { drawOpenWorldFloor } from '../world/open-world-floor';
import { drawEnemy } from '../render/enemy-render';
import { stepCombatSimulation } from './simulation-step';
import { drawCombatScene } from '../render/combat-scene';
import { renderMenuPortraits } from '../render/portraits';
import { runMainLoop, simulationClock } from './frame-loop';

export function startGame(): void {
{
view.ctx=gameContext;
onHeroDefeated(showGameOverScreen);

{const all=LPC_MANIFEST;let n=0;window.__ldT=all.length;for(const k of all){const im=new Image();im.onload=()=>{loadedImages[k]=im;if(++n===all.length){spriteSheetState.allLoaded=true;try{buildThemedFloorPatterns()}catch(e){console.error(e)};try{if(session.screen==='menu')refreshMainMenu()}catch(e){}}};let tr=0;im.onerror=()=>{if(tr<4){tr++;setTimeout(()=>{im.src='lpc/'+k+'.png?r='+tr},400*tr);return}console.error('lpc '+k);if(++n===all.length){spriteSheetState.allLoaded=true;try{buildThemedFloorPatterns()}catch(e){}}};im.src='lpc/'+k+'.png'}}

addEventListener('resize',resizeViewport);addEventListener('resize',()=>{if(session.screen==='menu'&&menuState.tab==='mapa')setTimeout(renderWorldMap,60)});resizeViewport();

/* ---------- save ---------- */
try{const s=JSON.parse(localStorage.getItem('masmorra.v1'));if(s){session.save=Object.assign(session.save,s);session.save.up=Object.assign({vida:0,dano:0,vel:0,ima:0},s.up)}}catch(e){}
if(!session.save.cl){session.save.cl={mago:{coins:session.save.coins||0,up:Object.assign({},session.save.up)}}}


/* ---------- util ---------- */
if(!CanvasRenderingContext2D.prototype.roundRect)CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h){this.rect(x,y,w,h)};

/* ---------- floor ---------- */

/* ---------- icons ---------- */

/* ---------- abilities & cards ---------- */

/* ---------- state ---------- */



/* ---------- enemies ---------- */

/* ---------- combat ---------- */





/* ---------- level ---------- */
for(let w=3;w<=10;w++){const nm=WORLD_THEMES[w][0],P=['Entrada','Trilha perdida','Acampamento inimigo','Ruínas antigas','Covil do guardião','Passagem escura','Santuário corrompido','Fortaleza','Portão final','Coração'];STORY_CHAPTERS[w]={t:`Mundo ${w}: ${nm}`,i:`O poder do Rei Lich se espalhou até o ${nm}. Os monstros daqui são mais fortes. Abra caminho até o fim.`,n:P.map(x=>`${x} · ${nm.split(' ')[0]}`),l:P.map((x,k)=>k===4?'Um guardião enorme bloqueia o caminho.':k===9?'O senhor deste mundo te espera.':'Cuidado: os inimigos aqui não perdoam.')}}
for(let w=1;w<=10;w++){if(!STORY_CHAPTERS[w]){const nm0=WORLD_THEMES[w][0];STORY_CHAPTERS[w]={t:`Mundo ${w}: ${nm0}`,i:'',n:[],l:[]}}const ST=STORY_CHAPTERS[w],nm=WORLD_THEMES[w][0].split(' ')[0];for(let k=ST.n.length;k<phasesInWorld(w);k++){ST.n.push(['Trilha','Ruínas','Covil','Passagem','Santuário','Fortaleza','Abismo','Torre'][k%8]+' '+(k+1)+' · '+nm);ST.l.push((k+1)%5===0?'Um guardião enorme bloqueia o caminho.':'Cuidado: os inimigos aqui não perdoam.')}if(phasesInWorld(w)>10){ST.n[9]=ST.n[9].replace('Coração','Portão '+10);ST.l[9]='Um guardião enorme bloqueia o caminho.';ST.n[phasesInWorld(w)-1]='Trono · '+nm;ST.l[phasesInWorld(w)-1]='O senhor deste mundo te espera.'}}

/* ===================== MUNDO ABERTO (Mundo 1) ===================== */

/* ---- mundo aberto: chão em blocos pré-desenhados ---- */



/* ---- lagos, ruínas, troncos ---- */


/* ===================== HABILIDADES ATIVAS ===================== */

/* ===================== SUBCLASSES (especialização) ===================== */
Object.assign(ABILITY_CARDS,{
 arcolongo:{n:'Arco longo',i:'arrow',un:'c',up:'c',d:'Flecha enorme e lenta que atravessa 3 inimigos.',u:()=>'+7 de dano'},
 pistola:{n:'Pistola',i:'star',un:'c',up:'c',d:'Tiros rápidos no inimigo mais perto.',u:L=>L===3||L===5?'+1 tiro e +3 de dano':'+3 de dano'},
 bestas:{n:'Bestas duplas',i:'arrow',un:'c',up:'c',d:'Duas bestas: atira em dois inimigos ao mesmo tempo.',u:L=>L===3||L===5?'+1 virote e +3 de dano':'+3 de dano'},
 chama:{n:'Bola de chamas',i:'flame',un:'c',up:'c',d:'Bola de fogo que explode no alvo.',u:()=>'+5 de dano e explosão maior'},
 cristal:{n:'Estilhaços de gelo',i:'snow',un:'c',up:'c',d:'3 estilhaços de gelo que deixam lento.',u:()=>'+3 de dano'},
 faisca:{n:'Faísca em cadeia',i:'bolt',un:'c',up:'c',d:'Raio que pula entre 3 inimigos.',u:()=>'+1 salto e +3 de dano'},
 escudada:{n:'Espada e escudo',i:'sword',un:'c',up:'c',d:'Golpe de espada e bloqueio com escudo.',u:()=>'+6 de dano'},
 machados:{n:'Machados duplos',i:'axe',un:'c',up:'c',d:'Giro com dois machados acertando tudo em volta.',u:()=>'+6 de dano e giro maior'},
 lanca:{n:'Lança',i:'sword',un:'c',up:'c',d:'Estocada longa em linha.',u:()=>'+7 de dano e mais alcance'},
 shuriken:{n:'Shurikens',i:'star',un:'c',up:'c',d:'Shurikens em leque.',u:L=>L%2?'+3 de dano':'+1 shuriken e +3 de dano'},
 garras:{n:'Garras sombrias',i:'sword',un:'c',up:'c',d:'Golpes rápidos de perto com muito crítico.',u:()=>'+4 de dano'},
 dardo:{n:'Dardos venenosos',i:'drop',un:'c',up:'c',d:'Dardos que envenenam e causam dano contínuo.',u:()=>'Veneno mais forte'},
 legiao:{n:'Legião',i:'book',un:'c',up:'c',d:'Invoca lacaios mais fortes e em maior número.',u:()=>'+1 lacaio e mais dano'},
 foice:{n:'Foice',i:'sword',un:'c',up:'c',d:'Golpe de foice em arco que rouba vida.',u:()=>'+6 de dano'},
 almas:{n:'Almas errantes',i:'orb',un:'c',up:'c',d:'Caveiras de alma voam nos inimigos.',u:L=>L%2?'+3 de dano':'+1 alma e +3 de dano'},
 bencaoluz:{n:'Luz curativa',i:'heart',un:'c',up:'c',d:'Luz sagrada que fere e cura bastante.',u:()=>'+3 de dano e mais cura'},
 martelo:{n:'Martelo sagrado',i:'stomp',un:'c',up:'c',d:'Martelo de luz que explode no alvo.',u:()=>'+6 de dano'},
 raizes:{n:'Raízes',i:'drop',un:'c',up:'c',d:'Raízes prendem e ferem 3 inimigos.',u:()=>'+1 alvo e +3 de dano'}});
Object.assign(AUTO_ABILITY_CASTERS,{
 arcolongo(L){const ts=findNearestEnemies(1+currentRun.player.proj,720);if(!ts.length)return .2;ts.forEach(t=>{const a=Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x);launchHeroProjectile({k:'big',x:currentRun.player.x,y:currentRun.player.y-8,vx:Math.cos(a)*900,vy:Math.sin(a)*900,a,r:7,dmg:26+7*L,pierce:3+currentRun.player.pierce,life:1})});return .95*currentRun.player.cd},
 pistola(L){const n=1+(L>=3)+(L>=5)+currentRun.player.proj,ts=findNearestEnemies(n,560);if(!ts.length)return .2;ts.forEach((t,i)=>{const a=Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x);launchHeroProjectile({k:'knife',x:currentRun.player.x+Math.cos(a)*14,y:currentRun.player.y-10+Math.sin(a)*14,vx:Math.cos(a)*820,vy:Math.sin(a)*820,a,r:4,dmg:7+3*L,pierce:currentRun.player.pierce,life:.8});currentRun.effects.push({k:'ring',x:currentRun.player.x+Math.cos(a)*18,y:currentRun.player.y-10+Math.sin(a)*18,R:8,t:.08,m:.08,c:'#ffd76b',fill:true})});return .3*currentRun.player.cd},
 bestas(L){const n=2+(L>=3)+(L>=5)+currentRun.player.proj,ts=findNearestEnemies(n,620);if(!ts.length)return .2;for(let i=0;i<n;i++){const t=ts[i%ts.length],ox=i%2?9:-9,a=Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x-ox);launchHeroProjectile({k:'arrow',x:currentRun.player.x+ox,y:currentRun.player.y-8,vx:Math.cos(a)*700,vy:Math.sin(a)*700,a,r:5,dmg:9+3*L,pierce:currentRun.player.pierce,life:1})}return .6*currentRun.player.cd},
 chama(L){const t=findNearestEnemy(currentRun.player.x,currentRun.player.y,560);if(!t)return .2;for(let i=0;i<1+currentRun.player.proj;i++){const a=Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x)+(i?(randomUnit()-.5)*.4:0);launchHeroProjectile({k:'fire',x:currentRun.player.x,y:currentRun.player.y-10,vx:Math.cos(a)*420,vy:Math.sin(a)*420,r:8,dmg:15+5*L,R:(50+6*L)*currentRun.player.area,pierce:0,life:1.3})}return .95*currentRun.player.cd},
 cristal(L){const t=findNearestEnemy(currentRun.player.x,currentRun.player.y,560);if(!t)return .2;const a0=Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x),n=3+currentRun.player.proj;for(let i=0;i<n;i++){const a=a0+(i-(n-1)/2)*.18;launchHeroProjectile({k:'knife',ice:1,x:currentRun.player.x,y:currentRun.player.y-10,vx:Math.cos(a)*560,vy:Math.sin(a)*560,a,r:5,dmg:8+3*L,pierce:currentRun.player.pierce,life:1,slow:1})}return .7*currentRun.player.cd},
 faisca(L){let cur=findNearestEnemy(currentRun.player.x,currentRun.player.y,360);if(!cur)return .2;const hs=new Set(),pts=[[currentRun.player.x,currentRun.player.y-12]],n=3+Math.floor(L/2)+currentRun.player.proj;for(let i=0;i<n&&cur;i++){damageEnemy(cur,10+3*L,2);hs.add(cur);pts.push([cur.x,cur.y]);cur=findNearestEnemy(cur.x,cur.y,170,hs)}currentRun.effects.push({k:'bolt',pts,t:.18,m:.18});return .85*currentRun.player.cd},
 escudada(L){const r=AUTO_ABILITY_CASTERS.espada(L);currentRun.player.shield=Math.min(currentRun.player.maxHp*.3,(currentRun.player.shield||0)+2+L);return r},
 machados(L){const Rr=(90+8*L)*currentRun.player.area;for(const e of currentRun.enemies)if(!e.dead&&distanceBetween(e,currentRun.player)<Rr+e.r)damageEnemy(e,17+6*L,5);currentRun.effects.push({k:'slash',x:currentRun.player.x,y:currentRun.player.y,a:clock.time*8,R:Rr,arc:TAU,t:.2,m:.2});return 1.05*currentRun.player.cd},
 lanca(L){const t=findNearestEnemy(currentRun.player.x,currentRun.player.y,260);const a=t?Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x):currentRun.player.fa,len=(200+15*L)*currentRun.player.area,dx=Math.cos(a),dy=Math.sin(a);for(const e of currentRun.enemies){if(e.dead)continue;const rx=e.x-currentRun.player.x,ry=e.y-currentRun.player.y,tt=rx*dx+ry*dy;if(tt>0&&tt<len&&Math.abs(rx*dy-ry*dx)<22+e.r)damageEnemy(e,22+7*L,8)}for(let j=1;j<=6;j++)currentRun.effects.push({k:'ring',x:currentRun.player.x+dx*len*j/6,y:currentRun.player.y+dy*len*j/6,R:10,t:.15,m:.15,c:'#e8e0d0',fill:true});return .85*currentRun.player.cd},
 shuriken(L){const t=findNearestEnemy(currentRun.player.x,currentRun.player.y,560);if(!t)return .2;const a0=Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x),n=3+Math.floor(L/2)+currentRun.player.proj;for(let i=0;i<n;i++){const a=a0+(i-(n-1)/2)*.22;launchHeroProjectile({k:'knife',x:currentRun.player.x,y:currentRun.player.y-8,vx:Math.cos(a)*560,vy:Math.sin(a)*560,a,r:5,dmg:7+3*L,pierce:currentRun.player.pierce+1,life:1})}return .6*currentRun.player.cd},
 garras(L){const ts=findNearestEnemies(2,150);if(!ts.length)return .15;ts.forEach(t=>{damageEnemy(t,(13+4*L)*(randomUnit()<.35?1.8:1),3);const a=Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x);currentRun.effects.push({k:'slash',x:currentRun.player.x,y:currentRun.player.y,a,R:60,arc:1.6,t:.14,m:.14})});return .38*currentRun.player.cd},
 dardo(L){const ts=findNearestEnemies(2+currentRun.player.proj,560);if(!ts.length)return .2;ts.forEach(t=>{const a=Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x);launchHeroProjectile({k:'knife',poison:5+2*L,x:currentRun.player.x,y:currentRun.player.y-8,vx:Math.cos(a)*600,vy:Math.sin(a)*600,a,r:4,dmg:5+2*L,pierce:currentRun.player.pierce,life:1})});return .65*currentRun.player.cd},
 legiao(L){currentRun.player.minMul=Math.max(currentRun.player.minMul||1,1.35);currentRun.player.minExtra=Math.max(currentRun.player.minExtra||0,2);return AUTO_ABILITY_CASTERS.invocar(L)},
 foice(L){const t=findNearestEnemy(currentRun.player.x,currentRun.player.y,220);const a=t?Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x):currentRun.player.fa,Rr=(105+6*L)*currentRun.player.area;let n=0;for(const e of currentRun.enemies){if(e.dead)continue;const d=distanceBetween(e,currentRun.player);if(d>Rr+e.r)continue;let da=Math.atan2(e.y-currentRun.player.y,e.x-currentRun.player.x)-a;da=Math.atan2(Math.sin(da),Math.cos(da));if(Math.abs(da)<1.5){damageEnemy(e,17+6*L,5);n++}}currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+n*1.5);currentRun.effects.push({k:'slash',x:currentRun.player.x,y:currentRun.player.y,a,R:Rr,arc:3,t:.2,m:.2});return .9*currentRun.player.cd},
 almas(L){const n=2+Math.floor(L/2)+currentRun.player.proj,ts=findNearestEnemies(n,600);if(!ts.length)return .2;for(let i=0;i<n;i++){const t=ts[i%ts.length],a=Math.atan2(t.y-currentRun.player.y,t.x-currentRun.player.x)+(i-(n-1)/2)*.15;launchHeroProjectile({k:'holy',x:currentRun.player.x,y:currentRun.player.y-10,vx:Math.cos(a)*460,vy:Math.sin(a)*460,r:6,dmg:10+3*L,pierce:currentRun.player.pierce,life:1.3})}return .8*currentRun.player.cd},
 bencaoluz(L){const r=AUTO_ABILITY_CASTERS.luz(L);currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+.6+L*.3);return r},
 martelo(L){const t=findNearestEnemy(currentRun.player.x,currentRun.player.y,480);if(!t)return .2;explodeAt(t.x,t.y,(60+6*L)*currentRun.player.area,20+6*L,'#fff3a0');return 1.1*currentRun.player.cd},
 raizes(L){const ts=findNearestEnemies(3+Math.floor(L/2)+currentRun.player.proj,420);if(!ts.length)return .2;ts.forEach(t=>{damageEnemy(t,9+3*L,0);t.stun=Math.max(t.stun||0,.9);currentRun.effects.push({k:'ring',x:t.x,y:t.y,R:22,t:.4,m:.4,c:'#7ddf6a',fill:true})});return 1.1*currentRun.player.cd}});

/* ===================== MINAS E MASMORRAS DENTRO DO MUNDO ===================== */
ENEMY_STATS.ore={r:16,hp:30,spd:0,dmg:0,xp:0};ENEMY_NAMES.ore='Veio de minério';

buildCorridorLevel();view.camera.x=currentRun.levelMap.rooms[0].x+currentRun.levelMap.rooms[0].w/2;view.camera.y=currentRun.levelMap.rooms[0].y+currentRun.levelMap.rooms[0].h/2;
/* ---------- flow ---------- */


/* ---------- level up ---------- */
getElement('cards').addEventListener('click',e=>{const b=e.target.closest('.card');if(b)chooseUpgradeCard(+b.dataset.i)});

/* ---------- input ---------- */
addEventListener('keydown',e=>{pressedKeys[e.key.toLowerCase()]=true;if(session.screen==='levelup'&&'123'.includes(e.key))chooseUpgradeCard(+e.key-1);if((e.key==='Escape'||e.key==='p')&&(session.screen==='play'||session.screen==='pause'))togglePause()});
addEventListener('keyup',e=>{pressedKeys[e.key.toLowerCase()]=false});
addEventListener('keydown',e=>{if(e.key!=='Escape'||session.screen==='play'||session.screen==='pause')return;const on=id=>{const el=getElement(id);return el&&el.classList.contains('on')};const press=id=>{const el=getElement(id);if(el&&el.getClientRects().length){el.click();return true}return false};
 if(on('chatp')){getElement('chatp').classList.remove('on');return}if(on('socp')){getElement('socp').classList.remove('on');return}if(on('tdlg')&&press('tdclose'))return;if(on('psheet')&&press('psclose'))return;press('tabback')});
addEventListener('keydown',e=>{if(e.key===' '||e.key==='Shift'){e.preventDefault();startHeroDash()}});
getElement('dash').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();startHeroDash()});
{const ab=getElement('atkb');ab.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{ab.setPointerCapture(e.pointerId)}catch(_){}attackInput.ids.add(e.pointerId);syncAttackButton()});const up=e=>{attackInput.ids.delete(e.pointerId);syncAttackButton()};ab.addEventListener('pointerup',up);ab.addEventListener('pointercancel',up);ab.addEventListener('lostpointercapture',up);ab.addEventListener('contextmenu',e=>e.preventDefault())}
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='j'||k==='k'||k==='enter'&&session.screen==='play'){attackInput.k=true;syncAttackButton()}});addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='j'||k==='k'||k==='enter'){attackInput.k=false;syncAttackButton()}});
['sk1','sk2','sk3'].forEach((id,i)=>{getElement(id).dataset.key='QER'[i];getElement(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();castActiveSkill(i)})});addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(k==='q')castActiveSkill(0);if(k==='e'&&session.screen==='play')castActiveSkill(1);if(k==='r'&&session.screen==='play')castActiveSkill(2)});
gameCanvas.addEventListener('pointerdown',e=>{if(session.screen==='map'){session.screen='play';return}if(session.screen!=='play')return;if(currentRun.isExploration&&view.minimapBounds){const r=gameCanvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(x>view.minimapBounds.x&&x<view.minimapBounds.x+view.minimapBounds.w&&y>view.minimapBounds.y&&y<view.minimapBounds.y+view.minimapBounds.h){session.screen='map';resetInput();return}}virtualJoystick.on=true;virtualJoystick.id=e.pointerId;virtualJoystick.ox=virtualJoystick.x=e.clientX;virtualJoystick.oy=virtualJoystick.y=e.clientY;try{gameCanvas.setPointerCapture(e.pointerId)}catch(_){}});
gameCanvas.addEventListener('pointermove',e=>{if(virtualJoystick.on&&e.pointerId===virtualJoystick.id){virtualJoystick.x=e.clientX;virtualJoystick.y=e.clientY}});
gameCanvas.addEventListener('pointerup',releaseJoystick);gameCanvas.addEventListener('pointercancel',releaseJoystick);gameCanvas.addEventListener('lostpointercapture',releaseJoystick);
addEventListener('pointerup',releaseJoystick);addEventListener('pointercancel',releaseJoystick);
addEventListener('blur',resetInput);

document.querySelectorAll('.ptabs button').forEach(b=>b.onclick=()=>{menuState.pauseStatsTab=b.dataset.p;renderPauseStatsPanel()});
setInterval(()=>{try{if(session.screen==='play'&&getElement('pause').classList.contains('show')&&currentRun.player&&menuState.pauseStatsTab==='st')renderPauseStatsPanel()}catch(e){}},700);
getElement('pbtn').onclick=togglePause;getElement('resume').onclick=togglePause;
getElement('quit').onclick=()=>{session.screen='play';showGameOverScreen()};
getElement('lobby').onclick=()=>{clearSavedRun();currentRun.player=null;session.screen='menu';getElement('hud').style.display='none';currentRun.enemies=[];currentRun.projectiles=[];currentRun.enemyProjectiles=[];currentRun.pickups=[];showOverlay('menu');refreshMainMenu()};
getElement('next').onclick=nextPhase;getElement('again').onclick=startRun;getElement('tomenu').onclick=returnToMainMenu;getElement('tomenu2').onclick=returnToMainMenu;
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();if(session.screen==='play')persistRun();else if(session.screen==='levelup'||session.screen==='pause')persistRun()}});
addEventListener('pagehide',()=>{if(session.screen==='play'||session.screen==='levelup'||session.screen==='pause')persistRun()});
getElement('cont').onclick=continueRun;

/* ---------- update ---------- */


/* ---------- sprites ---------- */
for(const c in PROCEDURAL_HERO_DRAWERS)heroDrawers[c]=(f,mov,t)=>{view.ctx.save();view.ctx.translate(0,13);const ok=drawHero(c,2,false,0,.72);view.ctx.restore();if(!ok)PROCEDURAL_HERO_DRAWERS[c](f,mov,t)};

/* ---------- draw ---------- */

/* ---------- HUD ---------- */

// Writing identical values still invalidates style/layout; skip no-op DOM writes.

/* ---------- menu ---------- */
getElement('eq').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const o=getClassSave(),a=b.dataset.a;
 if(a==='shop'){setTab('loja');return}
 if(a==='pick'){menuState.selectedItemId=b.dataset.u&&menuState.selectedItemId!==b.dataset.u?b.dataset.u:null;renderEquipmentPanel();return}
 if(a==='sell'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it&&o.eq[it.s]!==it.u){o.inv=o.inv.filter(i=>i!==it);o.coins+=8*(it.c+1);menuState.selectedItemId=null}}
 if(a==='buy'&&o.coins>=60){o.coins-=60;const ni=createItem(SLOTS[randomUnit()*3|0],rollItemRarity(1));if(addToInventory(ni))menuState.selectedItemId=ni.u}
 else if(a==='eq'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it&&(!it.cl||it.cl===session.heroClass))o.eq[it.s]=it.u}
 else if(a==='uneq'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it&&o.eq[it.s]===it.u)delete o.eq[it.s]}
 else if(a==='up'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it){const cost=itemUpgradeCost(it);if(it.p<5&&o.coins>=cost){o.coins-=cost;it.p++}}}
 else if(a==='forge'){forgeItems(b.dataset.k)}
 persistSave();refreshMainMenu()});

document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>setTab(b.dataset.t));
document.querySelectorAll('.subt button').forEach(b=>b.onclick=()=>selectHeroSubTab(b.dataset.h));document.querySelectorAll('#show .gs').forEach(g=>g.onclick=()=>selectHeroSubTab('equip'));getElement('avatar').onclick=()=>setTab('heroi');
document.addEventListener('click',e=>{const pl=e.target.closest('.plus');if(pl){setTab(pl.dataset.go);return}const b=e.target.closest('.sbtn');if(b)navigateSidebar(b.dataset.go);if(e.target.closest('#mmclose')||e.target.closest('#mmplay'))getElement('mapmodal').classList.remove('on')});
getElement('map').addEventListener('click',e=>{const g=e.target.closest('.node');if(!g)return;const n=+g.dataset.n;if(menuState.isWorldLocked||n>Math.min(bestPhaseReached(session.world)+1,phasesInWorld())){showNodeInfo('Fase bloqueada');return}menuState.selectedNode=n;renderWorldMap();renderSelectedPhaseInfo()});
/* ícones de talento em pixel art */

getElement('tal').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const o=getClassSave();o.tal=o.tal||{};if(b.id==='talreset'){o.tal={};persistSave();refreshMainMenu();return}const k=b.dataset.t;let n,bi,idx;TALENT_TREES.forEach(([,ns],j)=>ns.forEach((x,i)=>{if(x[0]===k){n=x;bi=j;idx=i}}));if(!n)return;const r=o.tal[k]||0;if(r<n[3]&&unspentTalentPoints(session.heroClass)>0&&talentPointsInBranch(session.heroClass,bi,idx)>=idx*3){o.tal[k]=r+1;persistSave();refreshMainMenu()}});
getElement('chests').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;buyChest(+b.dataset.ch)});
getElement('modes').addEventListener('click',e=>{const b=e.target.closest('button.mbtn');if(!b)return;const m=b.dataset.m;if(m!=='inf'&&!spendDungeonKey())return;startRun(m,+b.dataset.b||0)});
getElement('shop').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.k,c=upgradeCost(getClassSave().up[k]);if(getClassSave().coins>=c&&getClassSave().up[k]<5){getClassSave().coins-=c;getClassSave().up[k]++;persistSave();refreshMainMenu()}});
document.querySelectorAll('.cls').forEach(b=>b.onclick=()=>{session.heroClass=b.dataset.c;refreshMainMenu()});
getElement('wprev').onclick=()=>{if(session.world>1){session.world--;menuState.selectedNode=null;refreshMainMenu()}};getElement('wnext').onclick=()=>{if(session.world<10){session.world++;menuState.selectedNode=null;refreshMainMenu()}};
getElement('play').onclick=()=>{if(menuState.isWorldLocked)return;startRun('hist')};
setInterval(()=>{if(session.screen==='menu'&&menuState.tab==='masm')renderGameModesPanel()},30000);

{const sh=document.getElementById('show');if(sh){sh.addEventListener('pointerdown',e=>{if(e.target.closest('.gs'))return;heroPreview.drag={x:e.clientX}});addEventListener('pointermove',e=>{if(!heroPreview.drag)return;const dx=e.clientX-heroPreview.drag.x;if(Math.abs(dx)>40){const ord=[2,3,1,0];heroPreview.facing=ord[(ord.indexOf(heroPreview.facing)+(dx>0?1:3))%4];heroPreview.drag.x=e.clientX}});addEventListener('pointerup',()=>{heroPreview.drag=null;heroPreview.turnTimer=0})}}
/* ===================== REINO ===================== */

// colisões (círculos) e caixas

/* ----- missões ----- */
/* ----- diálogo ----- */

getElement('tdclose').onclick=closeDialogue;getElement('tdlg').addEventListener('click',e=>{if(e.target.id==='tdlg'){closeDialogue();return}const a=e.target.closest('[data-a]');if(a){TOWN_NPCS[dialogueState.npcId].act[+a.dataset.a][1]();return}const b=e.target.closest('[data-q]');if(!b||b.disabled)return;const q=b.dataset.q,id=dialogueState.npcId;
 if(id==='capitao'){const D=getDailyQuestState();if(q==='dall'){if(D.got.every(x=>x)&&!D.all){D.all=1;session.save.repCap=(session.save.repCap||0)+1;grantReward({c:300,k:[0,1,0]});showTownToast('Bônus do dia pego!')}}else{const i=+q.slice(1);if(!D.got[i]&&dailyQuestProgress(i)>=DAILY_QUESTS[i].n){D.got[i]=1;grantReward(DAILY_QUESTS[i].r);showTownToast('Recompensa: '+describeReward(DAILY_QUESTS[i].r))}}}
 else{const{i,m}=currentNpcQuest(id);if(m&&m.v()>=m.n){session.save.qi[questProgressKey(id)]=i+1;if(m.prog){session.save.prog=session.save.prog||{};const ww=m.w||1;session.save.prog[ww]=Math.max(session.save.prog[ww]||0,m.prog);if(m.prog>=phasesInWorld(ww)&&ww<10&&(session.save.mundo||1)<ww+1)session.save.mundo=ww+1}grantReward(m.r);showTownToast('Recompensa: '+describeReward(m.r))}}
 persistSave();renderNpcDialogue();renderTownHud()});
/* ----- HUD do reino ----- */
setInterval(()=>{try{if(session.screen==='menu'&&menuState.tab==='mapa'&&!hubLocation.room&&!hubLocation.zone&&isTutorialActive())renderTownHud()}catch(e){}},700);
/* ----- fundo estático ----- *//* ===== bairro leste do reino ===== */


/* ----- desenhos ----- */


/* ----- loop ----- */
/* ===== noite, tapete voador, amizade ===== */
// tapete
// amizade

getElement('tmount').onclick=()=>{session.save.mountOn=session.save.mountOn?0:1;renderMountButton();showTownToast(session.save.mountOn?'🧞 No tapete!':'Desceu do tapete')};
/* ===== ambientação do reino ===== */
for(const H of TOWN_HOUSES)TOWN_BOX_COLLIDERS.push([H.x-H.w/2-4,H.y-H.h-20,H.x+H.w/2+4,H.y+4]);
TOWN_BOX_COLLIDERS.push([566,500,694,572]);
{const pool=['arqueiro','curandeiro','guerreiro','necromante','assassino','mago'].filter(c=>c!==session.heroClass),NM=['Lia','Bruno','Kael','Duda','Rafa'],SAY=['Alguém pro Mundo 2?','Peguei um lendário!!','Esse Golem é chato demais','Bora arena?','O Borin cobrou caro hein','Cadê chave rara?','Partiu masmorra','Lich me matou de novo 😭','Alguém faz as diárias comigo?'];
 const WP=[[480,540],[360,600],[600,600],[480,770],[260,770],[700,770],[480,1000],[330,1000],[630,1000],[480,1300],[300,1300],[660,1300],[380,770],[580,770],[1150,770],[1150,1000],[1150,1300],[1150,660]];
 for(let i=0;i<4;i++){const ni=[3,6,9,0][i],p=WP[ni];townWalkers.push({spr:pool[i%pool.length],n:NM[i],x:p[0],y:p[1],tx:p[0],ty:p[1],ni,wait:1+i*1.5,dir:2,wt:0,mv:false,say:'',sayT:0,nextSay:12+i*9,WP,SAY})}
 townWalkers.push({spr:'npc_guarda',n:'Guarda',x:120,y:450,tx:120,ty:450,wait:0,dir:3,wt:0,patrol:[[100,450],[380,450]],pi:0,g:1,sayT:0});
 townWalkers.push({spr:'npc_guarda',n:'Guarda',x:860,y:450,tx:860,ty:450,wait:2,dir:1,wt:0,patrol:[[860,450],[580,450]],pi:0,g:1,sayT:0})}
/* ===== REINO v2: mapa maior, praça dos portais, lago, fazenda, porto ===== */
/* ---- planta do reino v3: tudo de frente pra rua ---- */
WORLD_PORTALS.length=0;{const pt=a=>[TOWN_OBELISK.x+Math.cos(a)*560,TOWN_OBELISK.y+Math.sin(a)*300],A0=242*Math.PI/180,A1=-62*Math.PI/180,N=600,acc=[0];for(let i=1;i<=N;i++){const p0=pt(A0+(A1-A0)*(i-1)/N),p1=pt(A0+(A1-A0)*i/N);acc.push(acc[i-1]+Math.hypot(p1[0]-p0[0],p1[1]-p0[1]))}for(let k=0;k<10;k++){const tg=acc[N]*k/9;let i=0;while(i<N&&acc[i]<tg)i++;const p=pt(A0+(A1-A0)*i/N);WORLD_PORTALS.push({w:k+1,x:Math.round(p[0]),y:Math.round(p[1])})}}
TOWN_QUICK_TRAVEL_SPOT.x=-99999;TOWN_QUICK_TRAVEL_SPOT.y=-99999;
// ruas: R2 y=900, R3 y=1450, R6 y=2000 (prédios sempre ao norte da rua)
// relocações (desenho original -> lugar novo)
TOWN_HOUSES[0].x=-650;TOWN_HOUSES[0].y=1400;TOWN_HOUSES[0].w=150;TOWN_HOUSES[0].h=70;
TOWN_HOUSES[1].x=-250;TOWN_HOUSES[1].y=1400;TOWN_HOUSES[1].w=170;TOWN_HOUSES[1].h=80;TOWN_HOUSES[1].roof='#2f6a8a';TOWN_HOUSES[1].wall='#d8c09a';
TOWN_GUILD_HALL.x=1250;TOWN_GUILD_HALL.y=1360;TOWN_PET_SHOP.x=1830;TOWN_PET_SHOP.y=1370;
TOWN_EAST_HOUSES[0].x=820;TOWN_EAST_HOUSES[0].y=1390;TOWN_EAST_HOUSES[1].x=150;TOWN_EAST_HOUSES[1].y=1940;
TOWN_LAKE.x=1590;TOWN_LAKE.y=600;TOWN_LAKE.rx=235;TOWN_LAKE.ry=98;
TOWN_WELL.x=-20;TOWN_WELL.y=1400;
TOWN_BOX_COLLIDERS.length=0;
TOWN_BOX_COLLIDERS.push([TOWN_MIN_X,0,TOWN_WIDTH,410]);
TOWN_BOX_COLLIDERS.push(relocateBox('forge',[66,560,234,728]),relocateBox('stall',[724,570,896,694]),relocateBox('magic',[90,880,250,1016]),relocateBox('rack',[690,860,890,1014]),relocateBox('board',[282,795,338,815]),relocateBox('work',[566,505,694,572]));
for(const b of[[160,1218,250,1240],[240,1272,272,1292],[166,1262,196,1282]])TOWN_BOX_COLLIDERS.push(relocateBox('kiro',b));
for(const H of TOWN_HOUSES)TOWN_BOX_COLLIDERS.push([H.x-H.w/2-4,H.y-H.h-20,H.x+H.w/2+4,H.y+4]);
for(const H of TOWN_EAST_HOUSES)TOWN_BOX_COLLIDERS.push([H.x-H.w/2-4,H.y-H.h-20,H.x+H.w/2+4,H.y+4]);
TOWN_BOX_COLLIDERS.push([TOWN_GUILD_HALL.x-85,TOWN_GUILD_HALL.y-85,TOWN_GUILD_HALL.x+85,TOWN_GUILD_HALL.y+25],[TOWN_PET_SHOP.x-75,TOWN_PET_SHOP.y-85,TOWN_PET_SHOP.x+75,TOWN_PET_SHOP.y+5]);
TOWN_BOX_COLLIDERS.push([TOWN_GUARD_POST.x-48,TOWN_GUARD_POST.y-46,TOWN_GUARD_POST.x+48,TOWN_GUARD_POST.y+2],[TOWN_WELL.x-28,TOWN_WELL.y-28,TOWN_WELL.x+28,TOWN_WELL.y+6],[TOWN_WINDMILL.x-46,TOWN_WINDMILL.y-60,TOWN_WINDMILL.x+46,TOWN_WINDMILL.y+4],[TOWN_BARN.x-90,TOWN_BARN.y-70,TOWN_BARN.x+90,TOWN_BARN.y+4],[TOWN_ARCH.x-74,TOWN_ARCH.y-18,TOWN_ARCH.x-42,TOWN_ARCH.y+4],[TOWN_ARCH.x+42,TOWN_ARCH.y-18,TOWN_ARCH.x+74,TOWN_ARCH.y+4]);

for(const k in TOWN_NPC_POSITIONS){TOWN_NPCS[k].x=TOWN_NPC_POSITIONS[k][0];TOWN_NPCS[k].y=TOWN_NPC_POSITIONS[k][1]}
TOWN_NPCS.kiro.hi=['Bem-vindo à Praça dos Portais! Cada portal leva a um mundo diferente.','O portal do Mundo 1 fica à esquerda da entrada. Os outros abrem conforme você liberta os mundos.','Cuidado com a Gangue dos Ogros. Se ver o ☠ no mapa, pense duas vezes.'];
TOWN_NPCS.rei.hi=['Valdoria precisa de você, herói. Siga a avenida até a Praça dos Portais, lá no sul.','Cada mundo libertado devolve um pedaço do reino. Não desista!'];
TOWN_STREET_LAMPS.length=0;for(const x of[-900,-450,-30,300,660,1050,1420,1880]){TOWN_STREET_LAMPS.push([x,946],[x,1496])}for(const x of[-400,-60,300,660,1050,1400])TOWN_STREET_LAMPS.push([x,2046]);for(const y of[1180,1730])TOWN_STREET_LAMPS.push([430,y],[530,y]);for(const y of[1150,1750])TOWN_STREET_LAMPS.push([1640,y]);TOWN_STREET_LAMPS.push([370,606],[590,606]);
TOWN_BANNER_XS.length=0;TOWN_BANNER_XS.push(-1000,-820,-640,-460,-280,-100,1010,1190,1370,1550,1730,1910);
// caminhantes pelas ruas
{const WP2=[[480,560],[330,700],[630,700],[480,900],[-250,900],[-650,900],[880,900],[1200,900],[1590,900],[480,1450],[-250,1450],[-700,1450],[820,1450],[1250,1450],[1590,1450],[480,2000],[150,2000],[820,2000]];
 const E={0:[1,2],1:[0,3],2:[0,3],3:[1,2,4,6,9],4:[3,5],5:[4],6:[3,7],7:[6,8],8:[7,14],9:[3,10,12,15],10:[9,11],11:[10],12:[9,13],13:[12,14],14:[13,8],15:[9,16,17],16:[15],17:[15]};
 for(const k in TOWN_WAYPOINT_GRAPH)delete TOWN_WAYPOINT_GRAPH[k];Object.assign(TOWN_WAYPOINT_GRAPH,E);
 townWalkers.forEach((w,i)=>{if(w.WP){w.WP=WP2;w.ni=[3,6,9,10][i%4];const p=WP2[w.ni];w.x=w.tx=p[0];w.y=w.ty=p[1]}})}
townWalkers.push({spr:'npc_tonho',n:'Fazendeiro',x:-400,y:1740,tx:-400,ty:1740,wait:1,dir:2,wt:0,patrol:[[-480,1740],[-260,1740],[-260,1620],[-480,1620]],pi:0,sayT:0});
townWalkers.push({spr:'npc_bardo',n:'Marujo',x:1590,y:2160,tx:1590,ty:2160,wait:3,dir:0,wt:0,patrol:[[1590,2160],[1590,2400],[1650,2416],[1590,2400]],pi:0,sayT:0});
townWalkers.push({spr:'npc_guarda',n:'Guarda',x:420,y:2170,tx:420,ty:2170,wait:2,dir:2,wt:0,patrol:[[420,2170],[540,2170]],pi:0,g:1,sayT:0});
for(const f of fireflies){f.x=TOWN_MIN_X+Math.random()*(TOWN_WIDTH-TOWN_MIN_X);f.y=450+Math.random()*(TOWN_HEIGHT-500)}for(const c of driftingClouds){c.x=TOWN_MIN_X+Math.random()*(TOWN_WIDTH-TOWN_MIN_X);c.y=Math.random()*TOWN_HEIGHT}


/* ---- lago ---- */
TOWN_LAKE.rx=235;TOWN_LAKE.ry=98;TOWN_LAKE.y=540;

/* ---- posto da guarda ---- */


/* ---- arco e praça dos portais ---- */

/* ---- portais com formato de cada mundo ---- */

/* ---- fazenda ---- */

/* ---- porto ---- */

/* ---- desenhos extra no fundo estático ---- */

for(const c in ACTIVE_SKILLS_BY_CLASS)for(const sk of ACTIVE_SKILLS_BY_CLASS[c])sk[5]*=3;


/* ===================== ZONA ABERTA DO MUNDO ===================== */


TOWN_NPCS.zona={n:ZONE_SCOUT.n,r:ZONE_SCOUT.r,spr:ZONE_SCOUT.spr,x:-999,y:-999,dir:2,hi1:['Além daquele portão é tudo aberto. Ande, explore, e volte aqui pra me contar o que fez.','Cuidado com a Gangue dos Ogros. Se ver o ☠ no mapa, pense duas vezes.','O covil do Rei Lich fica no norte. Fique mais forte antes de ir.'],hi:['O acampamento é seguro. Lá fora, cada caverna é uma fase. A seta amarela mostra a próxima.','Os monstros por aqui guardam as cavernas. Quanto mais fundo, mais fortes.','Caverna com caveira é chefão. Vá preparado.']};


/* ===================== INTERIORES (taverna e casa) ===================== */
TOWN_DOORS.taverna.x=TOWN_HOUSES[0].x;TOWN_DOORS.taverna.y=TOWN_HOUSES[0].y+8;TOWN_DOORS.casa.x=TOWN_HOUSES[1].x;TOWN_DOORS.casa.y=TOWN_HOUSES[1].y+8;
/* ----- missões com escolha ----- */

getElement('tdact').addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(!b||!dialogueState.story)return;e.stopPropagation();const f=dialogueState.story.choices[+b.dataset.ch][1];dialogueState.story=null;getElement('tdlg').classList.remove('on');f()},true);

if(session.save.tod!=null&&Date.now()<(session.save.todU||0))window.__hour=session.save.tod;
/* ===== lote 3: loja da Zara, móveis, masmorras do Gruk ===== */
FURNITURE_CATALOG.forEach(f=>f[2]*=3);


getElement('psclose').onclick=()=>{getElement('psheet').classList.remove('on');renderTownHud()};
getElement('tabback').onclick=()=>setTab('mapa');getElement('tbHero').onclick=()=>{setTab('heroi');selectHeroSubTab('heroi')};getElement('tbBag').onclick=()=>{setTab('heroi');selectHeroSubTab('equip')};
getElement('qplay').onclick=()=>{const r=loadSavedRun();if(r&&r.cls===session.heroClass){continueRun();return}if(hubLocation.zone){if(hubLocation.zone.gate){session.world=1;startRun('open');return}const b=bestPhaseReached(hubLocation.zone.w);menuState.selectedNode=Math.min(b+1,hubLocation.zone.n);session.world=hubLocation.zone.w;startRun('hist');return}{const w=Math.min(10,Math.max(1,session.save.mundo||1));session.world=w;startRun('open')}};
getElement('tprompt').onclick=()=>{try{const q=JSON.parse(getElement('tprompt').dataset.k);hubLocation.room?runRoomAction(q):hubLocation.zone?runZoneAction(q):runTownAction(q)}catch(e){console.error(e)}};
{const c=getElement('town');const w2=e=>{const r=c.getBoundingClientRect(),v=c._v;if(!v)return null;return{x:(e.clientX-r.left)*v.dpr/v.Z+v.camX-v.vw/2,y:(e.clientY-r.top)*v.dpr/v.Z+v.camY-v.vh/2}};
 const TJ={on:false,id:null,ox:0,oy:0,x:0,y:0,t:0,mv:false,p2:null},jb=getElement('tjoy'),jk=getElement('tjoyk');
 const tjShow=v=>{jb.style.display=v?'block':'none'};
 c.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){const p2=w2(e);TJ.on=true;TJ.id=e.pointerId;TJ.ox=TJ.x=e.clientX;TJ.oy=TJ.y=e.clientY;TJ.t=performance.now();TJ.mv=false;TJ.p2=p2;townInput.pendingAction=null;try{c.setPointerCapture(e.pointerId)}catch(_){}jb.style.left=(e.clientX-55)+'px';jb.style.top=(e.clientY-55)+'px';jk.style.transform='translate(0px,0px)';return}tapAt(e,w2(e),true)});
 c.addEventListener('pointermove',e=>{if(!TJ.on||e.pointerId!==TJ.id)return;TJ.x=e.clientX;TJ.y=e.clientY;const dx=TJ.x-TJ.ox,dy=TJ.y-TJ.oy,d=Math.hypot(dx,dy);if(d>10&&!TJ.mv){TJ.mv=true;tjShow(true)}const m=Math.min(d,45),a=Math.atan2(dy,dx);jk.style.transform=`translate(${Math.cos(a)*m}px,${Math.sin(a)*m}px)`});
 const tjEnd=e=>{if(!TJ.on||e.pointerId!==TJ.id)return;TJ.on=false;tjShow(false);if(!TJ.mv&&performance.now()-TJ.t<350&&TJ.p2){tapAt(e,TJ.p2,false)}else{townHero.tx=townHero.x;townHero.ty=townHero.y}};
 c.addEventListener('pointerup',tjEnd);c.addEventListener('pointercancel',tjEnd);
 (function tjTick(){if(TJ.on&&TJ.mv){const dx=TJ.x-TJ.ox,dy=TJ.y-TJ.oy,d=Math.hypot(dx,dy);if(d>10){townHero.tx=townHero.x+dx/d*40;townHero.ty=townHero.y+dy/d*40}}requestAnimationFrame(tjTick)})();
 function tapAt(e,p2,ground){if(!p2)return;townInput.isPointerHeld=!!ground;if(ground)try{c.setPointerCapture(e.pointerId)}catch(_){}townInput.pendingAction=null;if(hubLocation.room){handleRoomPointerDown(p2);return}if(hubLocation.zone){handleZonePointerDown(p2);return}
  for(const id in TOWN_NPCS){const N=TOWN_NPCS[id];if(Math.abs(p2.x-N.x)<26&&p2.y<N.y+30&&p2.y>N.y-62){let tx=N.x,ty=N.y+46;if(isTownBlocked(tx,ty)){const a=Math.atan2(townHero.y-N.y,townHero.x-N.x);tx=N.x+Math.cos(a)*44;ty=N.y+Math.max(12,Math.sin(a)*44)}townHero.tx=tx;townHero.ty=ty;townInput.pendingAction={k:'npc',id};return}}
  for(const P of WORLD_PORTALS){if(Math.abs(p2.x-P.x)<50&&p2.y<P.y+40&&p2.y>P.y-140){townHero.tx=P.x;townHero.ty=P.y+34;townInput.pendingAction={k:'por',w:P.w};return}}
  for(const w of townWalkers){if(Math.abs(p2.x-w.x)<18&&p2.y<w.y+6&&p2.y>w.y-56){if(w.SAY){w.say=['E aí!','Bora jogar junto?','Boa sorte lá fora!','Vi o Golem ali no Mundo 1...'][Math.random()*4|0];w.sayT=3}else{w.say='Circulando!';w.sayT=2}return}}
  for(const k in TOWN_DOORS){const D=TOWN_DOORS[k];if(Math.abs(p2.x-D.x)<30&&p2.y<D.y+6&&p2.y>D.y-60){townHero.tx=D.x;townHero.ty=D.y+16;townInput.pendingAction={k:'door',d:k};return}}
  if(Math.hypot(p2.x-TOWN_QUICK_TRAVEL_SPOT.x,p2.y-TOWN_QUICK_TRAVEL_SPOT.y+20)<40){townHero.tx=TOWN_QUICK_TRAVEL_SPOT.x;townHero.ty=TOWN_QUICK_TRAVEL_SPOT.y+20;townInput.pendingAction={k:'quick'};return}
  if(ground){townHero.tx=p2.x;townHero.ty=p2.y}}
 c.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!townInput.isPointerHeld||townInput.pendingAction)return;const p2=w2(e);if(p2){townHero.tx=p2.x;townHero.ty=p2.y}});
 const up=e=>{if(e.pointerType!=='touch')townInput.isPointerHeld=false};c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up)}
addEventListener('keydown',e=>{if(session.screen!=='menu'||menuState.tab!=='mapa'||getElement('tdlg').classList.contains('on'))return;const k=e.key.toLowerCase(),M={w:[0,-1],arrowup:[0,-1],s:[0,1],arrowdown:[0,1],a:[-1,0],arrowleft:[-1,0],d:[1,0],arrowright:[1,0]}[k];if(M){townInput.pendingAction=null;e.preventDefault()}if(k==='e'||k===' '||k==='enter'){const b=getElement('tprompt');if(!b.hidden)b.click()}});
// Held keys steer every frame (diagonals included) instead of nudging the target once per OS key-repeat.

(function townKeyTick(){const free=session.screen==='menu'&&menuState.tab==='mapa'&&!getElement('tdlg').classList.contains('on')&&!getElement('psheet').classList.contains('on');const vx=free?(pressedKeys.d||pressedKeys.arrowright?1:0)-(pressedKeys.a||pressedKeys.arrowleft?1:0):0,vy=free?(pressedKeys.s||pressedKeys.arrowdown?1:0)-(pressedKeys.w||pressedKeys.arrowup?1:0):0;if(vx||vy){const l=Math.hypot(vx,vy);townHero.tx=townHero.x+vx/l*40;townHero.ty=townHero.y+vy/l*40;townInput.isKeyboardWalking=true}else if(townInput.isKeyboardWalking){townInput.isKeyboardWalking=false;townHero.tx=townHero.x;townHero.ty=townHero.y}requestAnimationFrame(townKeyTick)})();

/* ===================== PERSONAGENS ===================== */

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-at]');if(!b)return;e.stopPropagation();if(unspentAttributePoints(session.heroClass)<=0)return;getAttributeAllocation(session.heroClass)[b.dataset.at]++;applyAttributeChangeToRun(b.dataset.at);persistSave();try{renderHeroPanel()}catch(_){}try{renderAttributePanel()}catch(_){}refreshAttributeBadge()},true);
setInterval(refreshAttributeBadge,1000);setInterval(()=>{try{updateSkillButtons()}catch(e){}},300);
getElement('atx').onclick=closeAttributePanel;getElement('atok').onclick=closeAttributePanel;getElement('atHud').onclick=e=>{e.stopPropagation();openAttributePanel()};getElement('atTown').onclick=e=>{e.stopPropagation();openAttributePanel()};
setInterval(()=>{try{if(getElement('cc').classList.contains('on')&&characterSelect.mode==='select'){const c=characterSelect.pickedClass||(session.save.chars[0]||{}).cls;if(!c)return;const cv=getElement('csbig'),g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,220,220);g.imageSmoothingEnabled=false;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(110,200,46,10,0,0,TAU);g.fill();const ox=view.ctx;view.ctx=g;g.save();g.translate(110,204);const f=((performance.now()/120)|0)%8+1;if(!drawHero(c,2,false,f,3.1))drawLpcSprite(c,2,false,f,3.1);g.restore();view.ctx=ox}}catch(e){}},120);
getElement('ccls').addEventListener('click',e=>{const b=e.target.closest('[data-cc]');if(!b||b.disabled)return;characterSelect.selectedClass=b.dataset.cc;renderClassChoices();renderSelectedClassInfo()});
getElement('ccgo').onclick=()=>{const nm=(getElement('ccname').value||'').replace(/\s+/g,' ').trim().slice(0,14);if(nm.length<2){getElement('ccnote').textContent='Dê um nome ao seu herói (2 a 14 letras).';getElement('ccnote').classList.add('err');getElement('ccname').focus();return}getElement('ccnote').classList.remove('err');if(session.save.chars.some(h=>h.cls===characterSelect.selectedClass))return;const n=session.save.chars.length;if(n>0){const pr=characterSlotPrice(n),o=getClassSave(session.heroClass);if(o.coins<pr){getElement('ccnote').textContent='Moedas insuficientes.';return}o.coins-=pr}session.save.chars.push({id:characterSelect.selectedClass,name:nm,cls:characterSelect.selectedClass});if(!session.save.gift1)try{grantTesterGiftOnce()}catch(e){}persistSave();enterCharacter(characterSelect.selectedClass)};
getElement('ccback').onclick=()=>{if(session.save.chars.length)openCharacterSelect('select');else closeCharacterSelect()};
getElement('chlist').addEventListener('click',e=>{const b=e.target.closest('.chc');if(!b)return;if(b.dataset.new){openCharacterSelect('create');return}characterSelect.pickedClass=b.dataset.pk;renderCharacterList()});
getElement('chgo').onclick=()=>{if(characterSelect.pickedClass)enterCharacter(characterSelect.pickedClass)};
getElement('ccsw').onclick=()=>openCharacterSelect('select');

/* ===================== TUTORIAL / HISTÓRIA ===================== */

getElement('tdact').addEventListener('click',e=>{if(!e.target.closest('[data-s]')||!dialogueState.story)return;e.stopPropagation();if(e.isTrusted!==false&&finishTypingLine())return;dialogueState.story.i++;if(dialogueState.story.i<dialogueState.story.pages.length){showStoryPage();return}const d=dialogueState.story.done;dialogueState.story=null;getElement('tdlg').classList.remove('on');if(d)d()},true);

/* ===== diálogo v2: digitação, abas e serviços ===== */

/* ===== palco do diálogo ===== */




getElement('tdtabs').addEventListener('click',e=>{const b=e.target.closest('[data-tb]');if(!b)return;dialogueState.tab=b.dataset.tb;renderNpcDialogue()});
getElement('tdq').addEventListener('click',e=>{const b=e.target.closest('[data-sv]');if(!b||b.disabled)return;const o=getClassSave(),a=b.dataset.sv;
 if(a==='forge'){const ni=forgeItems(b.dataset.k);if(ni){typeDialogueLine(['Pronto! Saiu quentinho da bigorna.','Isso sim é trabalho de ferreiro!','Ficou bonito, hein? Cuidado que corta.'][Math.random()*3|0]);showTownToast(`🔥 Novo: ${INAME[session.heroClass][ni.s]} ${COLS[ni.c][0]}`)}}
 if(a==='sell'){const L=o.inv.filter(i=>i.c===0&&!Object.values(o.eq).includes(i.u));o.inv=o.inv.filter(i=>!L.includes(i));o.coins+=L.length*8;typeDialogueLine('Ferro velho também vale alguma coisa. Toma aqui.')}
 if(a==='up'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it){const cost=itemUpgradeCost(it);if(it.p<5&&o.coins>=cost){o.coins-=cost;it.p++;typeDialogueLine(`+${it.p}! Bati até brilhar.`)}}}
 if(a==='bau'){const i=+b.dataset.i;closeDialogue();buyChest(i,Math.round(CHEST_TIERS[i][1]*reputationDiscountFactor('mercador')));return}
 if(a==='buymt'&&o.coins>=1500){o.coins-=1500;session.save.mount=1;session.save.mountOn=1;typeDialogueLine('Esse tapete é do oriente! Voa baixinho, mas voa rápido.');showTownToast('🧞 Tapete voador comprado!');renderMountButton()}
 if(a==='mt'){session.save.mountOn=session.save.mountOn?0:1;renderMountButton()}
 if(a==='sellore'){const M=getCraftingMaterials();o.coins+=M.ore*8;M.ore=0;typeDialogueLine('Negócio fechado! Volta com mais.')}
 if(a==='sellgem'){const M=getCraftingMaterials();o.coins+=M.gem*40;M.gem=0;typeDialogueLine('Cristais lindos! Pago bem.')}
 if(a==='forge1'||a==='forge2'){const M=getCraftingMaterials(),hi=a==='forge2';if(M.ore>=(hi?25:10)&&(!hi||M.gem>=3)){M.ore-=hi?25:10;if(hi)M.gem-=3;const it=createItem(SLOTS[randomUnit()*3|0],hi?Math.max(2,rollItemRarity(2)):Math.max(1,rollItemRarity(1)));if(addToInventory(it)){typeDialogueLine('Saiu da bigorna agora! Material de primeira.');showTownToast(`⚒ ${INAME[session.heroClass][it.s]} ${COLS[it.c][0]}`)}}}
 if(a==='subpick'){const d=SUBCLASSES_BY_CLASS[session.heroClass].find(x=>x.id===b.dataset.k);if(d&&!o.sub&&getCharacterLevel(session.heroClass)>=SUBCLASS_UNLOCK_LEVEL){o.sub={id:d.id,st:'quest',ch:0,b:getQuestCounter(subclassChapters(d)[0].k)};typeDialogueLine(`O caminho do ${d.n}! São 5 capítulos. ${subclassChapters(d)[0].s}`);showTownToast('📜 '+subclassChapters(d)[0].t)}}
 if(a==='subok'){const d=SUBCLASSES_BY_CLASS[session.heroClass].find(x=>x.id===(o.sub||{}).id);const C=d?subclassChapters(d):[],cc=C[o.sub?o.sub.ch||0:0];if(d&&o.sub.st==='quest'&&cc&&getQuestCounter(cc.k)-o.sub.b>=cc.n&&(o.sub.ch||0)<C.length-1){o.sub.ch=(o.sub.ch||0)+1;o.sub.b=getQuestCounter(C[o.sub.ch].k);typeDialogueLine(C[o.sub.ch].s);showTownToast('📜 '+C[o.sub.ch].t)}else if(d&&o.sub.st==='quest'&&cc&&getQuestCounter(cc.k)-o.sub.b>=cc.n){o.sub.st='done';typeDialogueLine(`De hoje em diante você é ${d.n}. Sua arma agora é: ${d.w}.`);showZoneTitle(`⚔ ${d.n} ⚔`);showTownToast(`Nova arma: ${d.w}`)}}
 if(a==='skbuy'){const d=findActiveSkill(b.dataset.k),so=getSkillLoadout();if(d&&!so.own.includes(d[0])&&o.coins>=d[5]&&getCharacterLevel(session.heroClass)>=d[6]){o.coins-=d[5];so.own.push(d[0]);const fr=so.eq.indexOf(null);if(fr>=0)so.eq[fr]=d[0];typeDialogueLine(`${d[1]}! Use com sabedoria.`);showTownToast(`${d[2]} Nova habilidade: ${d[1]}`)}}
 if(a==='skeq'){const so=getSkillLoadout(),k2=b.dataset.k;const fr=so.eq.indexOf(null);if(fr>=0)so.eq[fr]=k2;else{so.eq[2]=so.eq[1];so.eq[1]=so.eq[0];so.eq[0]=k2}}
 if(a==='skun'){const so=getSkillLoadout(),i=so.eq.indexOf(b.dataset.k);if(i>=0&&so.eq.filter(Boolean).length>1)so.eq[i]=null}
 if(a==='zbuy'){const Z=zaraDailyOffers(),x=Z.L[+b.dataset.i],pr=Math.round(RARITY_PRICES[x.it.c]*reputationDiscountFactor('mercador'));if(!x.sold&&o.coins>=pr){if(addToInventory(x.it)){o.coins-=pr;x.sold=1;typeDialogueLine('Ótima escolha! Já tá na sua mochila.');showTownToast(`🛒 ${INAME[session.heroClass][x.it.s]} ${COLS[x.it.c][0]}`)}else typeDialogueLine('Sua mochila tá cheia, herói!')}}
 if(a==='zsell'){const it=o.inv.find(i=>i.u===b.dataset.u);if(it&&!Object.values(o.eq).includes(it.u)){o.inv=o.inv.filter(i=>i!==it);o.coins+=itemSellPrice(it);typeDialogueLine(['Negócio fechado!','Isso eu revendo fácil.','Pago bem por coisa boa.'][Math.random()*3|0])}}
 if(a==='furn'){const F=FURNITURE_CATALOG.find(f=>f[0]===b.dataset.k),pr=Math.round(F[2]*reputationDiscountFactor('mercador'));if(F&&!hasFurniture(F[0])&&o.coins>=pr){o.coins-=pr;session.save.furn=session.save.furn||{};session.save.furn[F[0]]=1;typeDialogueLine('Vou mandar entregar na sua casa hoje mesmo!');showTownToast(`🏠 ${F[1]} foi pra sua casa`)}}
 if(a==='msm'){const m=b.dataset.m,mode=m.startsWith('boss')?'boss':m,bb=m==='boss5'?5:m==='boss10'?10:0;if(mode!=='inf'&&!spendDungeonKey())return;closeDialogue();startRun(mode,bb);return}
 if(a==='go'){closeDialogue();const t2=b.dataset.t;setTab(t2==='tal'?'heroi':t2);if(t2==='tal')selectHeroSubTab('tal');return}
 persistSave();refreshMainMenu();renderNpcDialogue()});
getElement('tdsay').onclick=()=>{if(finishTypingLine())return;if(dialogueState.story){getElement('tdact').querySelector('[data-s]')?.click()}};



initCharacterRoster();try{grantTesterGiftOnce()}catch(e){console.error(e)}if(session.save.lastCls&&session.save.chars.some(h=>h.cls===session.save.lastCls))session.heroClass=session.save.lastCls;
refreshMainMenu();if(!session.save.chars.length)openCharacterSelect('create');else openCharacterSelect('select');

/* ---------- loop (Fixed Timestep Accumulator) ---------- */

requestAnimationFrame(runMainLoop);
/* ===== modo online (só quando o jogo roda pelo servidor do PC) ===== */
setInterval(()=>{if(netSession.on)pingServer()},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&netSession.on)try{pingServer()}catch(e){}});
onSavePersisted(()=>{if(netSession.on&&netSession.token){clearTimeout(netSession.st);netSession.st=setTimeout(pushSaveToServer,1500)}});
addEventListener('pagehide',()=>{if(netSession.token)pushSaveToServer()});
getElement('lgin').onclick=()=>submitLoginForm(false);getElement('lgnew').onclick=()=>submitLoginForm(true);getElement('lgp').addEventListener('keydown',e=>{if(e.key==='Enter')submitLoginForm(false)});
window.netAfterBoot=async()=>{if(!netSession.on)return;let t=null;try{t=localStorage.getItem('masmorra.tok')}catch(e){}if(t){netSession.token=t;try{const j=await callServerApi('/api/me');completeLogin({token:t,user:j.user,save:j.save});return}catch(e){netSession.token=null}}showLoginForm()};
pingServer().then(ok=>{netSession.on=ok;if(ok)document.body.classList.add('online')});
/* tempo real (usa ticket efêmero /api/ws-ticket com fallback ?token=) */

setInterval(()=>{if(!netSession.ws||netSession.ws.readyState!==1||!session.heroClass||!session.save.chars||!session.save.chars.length)return;const town=session.screen!=='play'&&menuState.tab==='mapa'&&!hubLocation.room&&!hubLocation.zone&&!getElement('cc').classList.contains('on');const h=currentCharacter();sendSocketMessage({t:'pos',x:Math.round(townHero.x),y:Math.round(townHero.y),dir:townHero.dir|0,mv:!!(town&&townHero.mv),cls:session.heroClass,name:h?h.name:NAMES[session.heroClass],lv:getCharacterLevel(session.heroClass),where:session.screen==='play'?'run':town?'town':'menu',w:session.world})},200);
/* chat */
setInterval(renderChatFeed,1500);
getElement('chsend').onclick=sendChatInput;getElement('chin').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')sendChatInput()});
document.querySelectorAll('#chatp [data-ch]').forEach(b=>b.onclick=()=>{netSession.ch=b.dataset.ch;renderChatLog()});
getElement('nbChat').onclick=e=>{e.stopPropagation();getElement('socp').classList.remove('on');getElement('chatp').classList.toggle('on');renderChatLog();if(getElement('chatp').classList.contains('on'))setTimeout(()=>getElement('chin').focus(),50)};
getElement('chx').onclick=()=>getElement('chatp').classList.remove('on');
/* grupo, clã e quem está online */
getElement('nbSoc').onclick=e=>{e.stopPropagation();getElement('chatp').classList.remove('on');const o=getElement('socp').classList.toggle('on');if(o){refreshClanList()}};
getElement('socx').onclick=()=>getElement('socp').classList.remove('on');
setInterval(()=>{const show=netSession.token&&session.screen!=='play'&&menuState.tab==='mapa'&&!getElement('cc').classList.contains('on');getElement('netbar').hidden=!show;getElement('chfeed').hidden=!show},500);

/* ===== tela de abertura ===== */
(function(){const bt=getElement('boot');if(!bt)return;const cv=getElement('bootcv'),g=cv.getContext('2d');let W=0,H=0,D=1,t0=performance.now(),run=true,ready=false;
 const rs=()=>{D=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;cv.style.width=W+'px';cv.style.height=H+'px'};rs();addEventListener('resize',rs);
 const rnd=mulberry32(777),ST=[];for(let i=0;i<170;i++)ST.push([rnd(),rnd()*.62,rnd()*1.6+.4,rnd()*6]);
 const EM=[];for(let i=0;i<60;i++)EM.push([rnd(),rnd(),rnd()*.6+.2,rnd()*6,rnd()<.5]);
 const mtn=(seed,base,amp,n)=>{const r=mulberry32(seed),P=[];for(let i=0;i<=n;i++)P.push([i/n,base-amp*(.4+r()*.6)*(i%2?1:.55)]);return P};
 const M1=mtn(11,.6,.2,12),M2=mtn(23,.66,.14,16),M3=mtn(37,.72,.09,22);
 function draw(now){if(!run)return;const T2=(now-t0)/1000;g.setTransform(D,0,0,D,0,0);
  // céu
  let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#07041e');gr.addColorStop(.45,'#22125e');gr.addColorStop(.72,'#6a2a78');gr.addColorStop(1,'#1a0c2a');g.fillStyle=gr;g.fillRect(0,0,W,H);
  for(const s of ST){const a=.35+.65*Math.abs(Math.sin(T2*1.3+s[3]));g.globalAlpha=a;g.fillStyle='#fff';g.fillRect(s[0]*W,s[1]*H,s[2],s[2])}g.globalAlpha=1;
  // lua
  const mx=W*.82,my=H*.3,mr=Math.min(W,H)*.09;gr=g.createRadialGradient(mx,my,mr*.5,mx,my,mr*4);gr.addColorStop(0,'rgba(255,240,200,.35)');gr.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=gr;g.fillRect(mx-mr*4,my-mr*4,mr*8,mr*8);g.fillStyle='#fff3d6';g.beginPath();g.arc(mx,my,mr,0,TAU);g.fill();g.fillStyle='rgba(200,180,150,.35)';for(const[a,b,c]of[[-.3,-.2,.22],[.25,.1,.16],[-.05,.35,.12],[.35,-.35,.1]]){g.beginPath();g.arc(mx+a*mr,my+b*mr,c*mr,0,TAU);g.fill()}
  // nuvens finas
  g.fillStyle='rgba(180,140,220,.12)';for(let i=0;i<4;i++){const x=((T2*8*(i+1)+i*300)%(W+400))-200,y=H*(.12+i*.07);g.beginPath();g.ellipse(x,y,160,10,0,0,TAU);g.fill()}
  // montanhas
  const mt=(P,c,dx)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,H);for(const q of P)g.lineTo(q[0]*W+dx,q[1]*H);g.lineTo(W,H);g.fill()};mt(M1,'#1c0f48',Math.sin(T2*.1)*6);mt(M2,'#140a38',0);
  // castelo
  const cx=W/2,cb=H*.64,S2=Math.min(W/5.1,H/9.2);g.save();g.translate(cx,cb);g.scale(S2,S2);g.fillStyle='#0d0826';
  const tower=(x,w,h,roof)=>{g.fillRect(x-w/2,-h,w,h);for(let k=0;k<3;k++)g.fillRect(x-w/2+k*w/2.5,-h-.12,w/5,.12);if(roof){g.beginPath();g.moveTo(x-w/2-.06,-h);g.lineTo(x,-h-roof);g.lineTo(x+w/2+.06,-h);g.fill()}};
  g.fillRect(-2.2,-1.1,4.4,1.1);for(let k=-2.2;k<2.2;k+=.3)g.fillRect(k,-1.22,.16,.14);tower(-2.2,.6,1.9,.8);tower(2.2,.6,1.9,.8);tower(-1.1,.5,1.6,.6);tower(1.1,.5,1.6,.6);tower(0,.9,2.5,1.1);
  for(const[x,y,w,h,f]of[[0,-1.9,.16,.28,1],[-.2,-1.4,.1,.2,2],[.2,-1.4,.1,.2,3],[-2.2,-1.5,.1,.2,4],[2.2,-1.5,.1,.2,5],[-1.1,-1.2,.1,.18,6],[1.1,-1.2,.1,.18,7],[-1.6,-.7,.1,.16,8],[1.6,-.7,.1,.16,9]]){const fl=.75+.25*Math.sin(T2*7+f*2.3);g.fillStyle=`rgba(255,200,90,${fl})`;g.fillRect(x-w/2,y,w,h)}
  g.fillStyle='rgba(120,90,200,.10)';for(let yy=-2.4;yy<0;yy+=.16)g.fillRect(-2.5,yy,5,.02);g.fillStyle='rgba(255,220,160,.10)';g.fillRect(.3,-2.5,.15,2.5);g.fillRect(2.35,-1.9,.12,1.9);g.fillRect(1.25,-1.6,.1,1.6);
  g.save();g.globalCompositeOperation='lighter';for(const[x,y]of[[0,-1.76],[-.2,-1.3],[.2,-1.3],[-2.2,-1.4],[2.2,-1.4],[-1.1,-1.11],[1.1,-1.11]]){const gw=g.createRadialGradient(x,y,0,x,y,.45);gw.addColorStop(0,'rgba(255,190,90,.35)');gw.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=gw;g.fillRect(x-.45,y-.45,.9,.9)}g.restore();
  g.fillStyle='#0d0826';g.beginPath();g.arc(0,-.02,.28,Math.PI,0);g.fill();g.fillStyle='rgba(255,170,70,.55)';g.beginPath();g.arc(0,-.02,.2,Math.PI,0);g.fill();
  for(const sd of[-1,1]){const x=sd*2.2,y=-2.7,w=Math.sin(T2*3+sd);g.strokeStyle='#0d0826';g.lineWidth=.03;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-.4);g.stroke();g.fillStyle='#a8202a';g.beginPath();g.moveTo(x,y-.4);g.quadraticCurveTo(x+.15,y-.36+w*.03,x+.3,y-.33);g.lineTo(x,y-.25);g.fill()}
  g.restore();
  for(let i=0;i<3;i++){const fy=H*(.56+i*.07),fx=Math.sin(T2*.15+i)*40;const fg=g.createLinearGradient(0,fy-30,0,fy+30);fg.addColorStop(0,'rgba(150,110,230,0)');fg.addColorStop(.5,`rgba(150,110,230,${.16-i*.03})`);fg.addColorStop(1,'rgba(150,110,230,0)');g.fillStyle=fg;g.fillRect(fx-60,fy-30,W+120,60)}
  mt(M3,'#0b0620',0);
  {const pine=(x,y,h)=>{g.fillStyle='#07041a';for(let k=0;k<4;k++){const w=h*(.5-k*.08),yy=y-k*h*.22;g.beginPath();g.moveTo(x-w/2,yy);g.lineTo(x,yy-h*.42);g.lineTo(x+w/2,yy);g.fill()}g.fillRect(x-h*.03,y,h*.06,h*.12)};const r2=mulberry32(91);for(let i=0;i<9;i++){const side=i%2?1:-1,x=W/2+side*(W*.3+r2()*W*.25),y=H*(.78+r2()*.08),h=H*(.12+r2()*.08);pine(x,y,h)}}
  {const gx=W/2;g.fillStyle='rgba(200,170,255,.10)';g.beginPath();g.moveTo(gx-W*.03,H*.64);g.lineTo(gx+W*.03,H*.64);g.lineTo(gx+W*.16,H*.84);g.lineTo(gx-W*.16,H*.84);g.fill()}
  // portal
  const px=W/2,py=H*.83,pr=Math.min(W*.13,H*.09);g.save();g.globalCompositeOperation='lighter';gr=g.createRadialGradient(px,py-pr,0,px,py-pr,pr*3);gr.addColorStop(0,'rgba(190,140,255,.55)');gr.addColorStop(1,'rgba(120,60,255,0)');g.fillStyle=gr;g.fillRect(px-pr*3,py-pr*4,pr*6,pr*6);
  for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*.16+Math.sin(T2*.6+i)*.03;g.strokeStyle=`rgba(200,170,255,${.07+.04*Math.sin(T2*2+i)})`;g.lineWidth=pr*.35;g.beginPath();g.moveTo(px,py-pr);g.lineTo(px+Math.cos(a)*H,py-pr+Math.sin(a)*H);g.stroke()}g.restore();
  g.save();g.translate(px,py-pr*.95);g.fillStyle='#1a1236';g.beginPath();g.ellipse(0,0,pr*.82,pr*1.12,0,0,TAU);g.fill();g.beginPath();g.ellipse(0,0,pr*.62,pr*.92,0,0,TAU);g.clip();gr=g.createRadialGradient(0,0,2,0,0,pr);gr.addColorStop(0,'#ffffff');gr.addColorStop(.3,'#c9a7ff');gr.addColorStop(.7,'#6a3ad8');gr.addColorStop(1,'#1a0c50');g.fillStyle=gr;g.fillRect(-pr,-pr*1.2,pr*2,pr*2.4);g.globalCompositeOperation='lighter';g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=2;for(let k=0;k<6;k++){g.beginPath();g.ellipse(0,0,pr*.1*(k+1),pr*.16*(k+1),0,T2*2+k,T2*2+k+3.6);g.stroke()}g.restore();
  for(let k=0;k<7;k++){const a=-Math.PI*.95+k/6*Math.PI*.9,bx=px+Math.cos(a)*pr*.98,by=py-pr*.95+Math.sin(a)*pr*1.28;g.fillStyle='#4a3a6a';g.beginPath();g.moveTo(bx,by-pr*.12);g.lineTo(bx+pr*.08,by);g.lineTo(bx,by+pr*.12);g.lineTo(bx-pr*.08,by);g.fill();g.fillStyle=`rgba(201,167,255,${.6+.4*Math.sin(T2*3+k)})`;g.fillRect(bx-1.5,by-pr*.05,3,pr*.1)}
  // chão
  gr=g.createLinearGradient(0,H*.8,0,H);gr.addColorStop(0,'#120a24');gr.addColorStop(1,'#06030e');g.fillStyle=gr;g.beginPath();g.moveTo(0,H);g.lineTo(0,H*.84);g.quadraticCurveTo(W/2,H*.78,W,H*.84);g.lineTo(W,H);g.fill();
  for(const sd of[-1,1]){const tx=px+sd*pr*2.3,ty=H*.86;g.fillStyle='#120a20';g.fillRect(tx-3,ty-pr*.9,6,pr*.9);g.fillStyle='#3a2a1a';g.fillRect(tx-6,ty-pr*.95,12,6);const fl=Math.sin(T2*12+sd)*2;g.save();g.globalCompositeOperation='lighter';const tg=g.createRadialGradient(tx,ty-pr*1.05,0,tx,ty-pr*1.05,pr*1.1);tg.addColorStop(0,'rgba(255,170,70,.55)');tg.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=tg;g.fillRect(tx-pr*1.1,ty-pr*2.2,pr*2.2,pr*2.2);g.fillStyle='#ffb347';g.beginPath();g.ellipse(tx,ty-pr*1.02,5,10+fl,0,0,TAU);g.fill();g.fillStyle='#fff3c0';g.beginPath();g.ellipse(tx,ty-pr*.99,2.5,5+fl*.5,0,0,TAU);g.fill();g.restore()}
  // heróis de costas olhando o portal
  if(typeof spriteSheetState.allLoaded!=='undefined'&&spriteSheetState.allLoaded){const hs=Math.max(1.6,Math.min(3,H/300)),ox=view.ctx;view.ctx=g;const HC=[['guerreiro',-1],['mago',0],['arqueiro',1]];for(const[c,i]of HC){const hx=px+i*pr*1.25,hy=H*.9-(i?0:pr*.1);g.save();g.translate(hx,hy);g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(0,0,14*hs,4*hs,0,0,TAU);g.fill();try{if(!drawHero(c,0,false,0,hs))drawLpcSprite(c,0,false,0,hs)}catch(e){}g.restore()}view.ctx=ox}
  // brasas e vaga-lumes
  g.save();g.globalCompositeOperation='lighter';for(const e of EM){const y=(e[1]-T2*e[2]*.08)%1,yy=(y<0?y+1:y)*H,xx=e[0]*W+Math.sin(T2+e[3])*14;g.fillStyle=e[4]?`rgba(255,170,80,${.5+.5*Math.sin(T2*4+e[3])})`:`rgba(190,160,255,${.5+.5*Math.sin(T2*3+e[3])})`;g.beginPath();g.arc(xx,yy,e[4]?1.6:2.2,0,TAU);g.fill()}g.restore();
  // vinheta
  gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=gr;g.fillRect(0,0,W,H);
  // progresso
  const tot=window.__ldT||1,got=Math.min(tot,Object.keys(loadedImages).length),pc=spriteSheetState.allLoaded?1:got/tot;getElement('bootfill').style.width=Math.round(pc*100)+'%';
  if(!getElement('bootfill'))return;if(!ready){getElement('boottxt').textContent=pc<1?`Carregando o reino… ${Math.round(pc*100)}%`:'Pronto!';if(pc>=1&&T2>1.2){ready=true;bt.classList.add('ready')}}
  requestAnimationFrame(draw)}
 requestAnimationFrame(draw);
 // The title screen must start the game once; a lingering listener would rerun the login flow on every Enter/Space.
 let started=false;
 const onBootKey=e=>{if(e.key==='Enter'||e.key===' ')go()};
 const go=()=>{if(!ready||started)return;started=true;removeEventListener('keydown',onBootKey);bt.classList.add('out');setTimeout(()=>{run=false;bt.remove()},650);try{window.netAfterBoot&&window.netAfterBoot()}catch(e){}};
 bt.addEventListener('pointerup',go);addEventListener('keydown',onBootKey);
})();

}
}
