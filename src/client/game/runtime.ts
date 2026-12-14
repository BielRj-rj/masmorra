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

function drawOpenFloor(now){if(!loadedImages.m_grass)return;const vw=view.width/2/view.zoom+120,vh=view.height/2/view.zoom+120;drawOpenWorldGround(view.camera.x-vw,view.camera.y-vh,view.camera.x+vw,view.camera.y+vh);for(const o of currentRun.levelMap.ponds||[])if(Math.abs(o.x-view.camera.x)<vw+o.rx&&Math.abs(o.y-view.camera.y)<vh+o.ry)drawPond(o,now);for(const o of currentRun.levelMap.mush||[])if(Math.abs(o.x-view.camera.x)<vw&&Math.abs(o.y-view.camera.y)<vh)drawMushroom(o);for(const en of currentRun.levelMap.ents||[])if(Math.abs(en.x-view.camera.x)<vw+100&&Math.abs(en.y-view.camera.y)<vh+100)drawSubAreaEntrance(en,now);for(const o of currentRun.levelMap.lairs||[])if(Math.abs(o.x-view.camera.x)<vw+100&&Math.abs(o.y-view.camera.y)<vh+100)drawMonsterLair(o);for(const o of currentRun.levelMap.marks||[])if(Math.abs(o.x-view.camera.x)<vw+140&&Math.abs(o.y-view.camera.y)<vh+140)drawLandmark(o);
 // caminho de terra do acampamento ao covil
 view.ctx.strokeStyle='rgba(120,86,50,.55)';view.ctx.lineWidth=70;view.ctx.lineCap='round';view.ctx.beginPath();view.ctx.moveTo(currentRun.levelMap.home.x,currentRun.levelMap.home.y+60);view.ctx.quadraticCurveTo((currentRun.levelMap.home.x+currentRun.levelMap.bossC.x)/2+300,(currentRun.levelMap.home.y+currentRun.levelMap.bossC.y)/2,currentRun.levelMap.bossC.x,currentRun.levelMap.bossC.y+150);view.ctx.stroke();view.ctx.strokeStyle='rgba(150,110,66,.45)';view.ctx.lineWidth=50;view.ctx.stroke();
 // acampamento (saída)
 const h=currentRun.levelMap.home;view.ctx.fillStyle='rgba(110,80,45,.55)';view.ctx.beginPath();view.ctx.ellipse(h.x,h.y,240,130,0,0,TAU);view.ctx.fill();view.ctx.fillStyle='rgba(140,104,62,.4)';view.ctx.beginPath();view.ctx.ellipse(h.x,h.y,200,100,0,0,TAU);view.ctx.fill();const k=currentRun.levelMap.homeT/1.6;view.ctx.save();view.ctx.translate(h.x,h.y);view.ctx.scale(1,.5);drawWorldGlow(0,0,90,'110,170,255',.35+Math.sin(now/300)*.1);view.ctx.strokeStyle='#9ad5ff';view.ctx.lineWidth=5;view.ctx.beginPath();view.ctx.arc(0,0,60,0,TAU);view.ctx.stroke();view.ctx.rotate(now/900);view.ctx.strokeStyle='rgba(255,255,255,.55)';view.ctx.lineWidth=3;for(let i=0;i<3;i++){view.ctx.rotate(TAU/3);view.ctx.beginPath();view.ctx.arc(0,0,40,0,1.6);view.ctx.stroke()}view.ctx.restore();if(k>0){view.ctx.save();view.ctx.translate(h.x,h.y);view.ctx.scale(1,.5);view.ctx.strokeStyle='#7dffb0';view.ctx.lineWidth=9;view.ctx.beginPath();view.ctx.arc(0,0,60,-Math.PI/2,-Math.PI/2+TAU*k);view.ctx.stroke();view.ctx.restore()}view.ctx.font="14px 'Fredoka',sans-serif";view.ctx.textAlign='center';view.ctx.lineWidth=3;view.ctx.strokeStyle='#0c0a2e';view.ctx.strokeText('VOLTAR AO REINO · fique no portal',h.x,h.y+56);view.ctx.fillStyle='#bfe3ff';view.ctx.fillText('VOLTAR AO REINO · fique no portal',h.x,h.y+56);drawHomeCamp(now);
 // covil do chefe
 const b=currentRun.levelMap.bossC;view.ctx.fillStyle='rgba(40,20,60,.55)';view.ctx.beginPath();view.ctx.ellipse(b.x,b.y,260,170,0,0,TAU);view.ctx.fill();view.ctx.save();view.ctx.translate(b.x,b.y);view.ctx.scale(1,.62);view.ctx.strokeStyle=`rgba(176,124,255,${.45+Math.sin(now/400)*.2})`;view.ctx.lineWidth=5;view.ctx.beginPath();view.ctx.arc(0,0,200,0,TAU);view.ctx.stroke();view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.arc(0,0,160,0,TAU);view.ctx.stroke();view.ctx.rotate(now/3000);for(let i=0;i<5;i++){view.ctx.beginPath();view.ctx.moveTo(Math.cos(i/5*TAU)*160,Math.sin(i/5*TAU)*160);view.ctx.lineTo(Math.cos((i+2)/5*TAU)*160,Math.sin((i+2)/5*TAU)*160);view.ctx.stroke()}view.ctx.restore();
 for(let i=0;i<10;i++){const a=i/10*TAU,x=b.x+Math.cos(a)*230,y=b.y+Math.sin(a)*150;view.ctx.fillStyle='#e8e0d0';view.ctx.beginPath();view.ctx.arc(x,y-6,7,0,TAU);view.ctx.fill();view.ctx.fillStyle='#1a1020';view.ctx.fillRect(x-4,y-8,3,3);view.ctx.fillRect(x+1,y-8,3,3)}if(!currentRun.levelMap.bossDown){view.ctx.font="18px 'Fredoka',sans-serif";view.ctx.fillStyle='#c9a7ff';view.ctx.fillText('COVIL DO REI LICH',b.x,b.y-190)}}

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
function update(dt){clock.time+=dt;
 let mx=(pressedKeys.d||pressedKeys.arrowright?1:0)-(pressedKeys.a||pressedKeys.arrowleft?1:0),my=(pressedKeys.s||pressedKeys.arrowdown?1:0)-(pressedKeys.w||pressedKeys.arrowup?1:0);
 if(virtualJoystick.on){const dx=virtualJoystick.x-virtualJoystick.ox,dy=virtualJoystick.y-virtualJoystick.oy,d=Math.hypot(dx,dy);if(d>6){const k=Math.min(1,d/50);mx=dx/d*k;my=dy/d*k}}
 const ml=Math.hypot(mx,my);if(ml>1){mx/=ml;my/=ml}
 currentRun.player.moving=ml>.05;if(currentRun.player.moving){currentRun.player.fa=Math.atan2(my,mx);if(Math.abs(mx)>.1)currentRun.player.face=mx<0?-1:1}
 movePlayer(mx*currentRun.player.spd*dt,my*currentRun.player.spd*dt);
 currentRun.player.dashCd-=dt;updateActiveSkillEffects(dt);if(currentRun.player.dashT>0){currentRun.player.dashT-=dt;if(currentRun.dashGhosts.length<12)currentRun.dashGhosts.push({x:currentRun.player.x,y:currentRun.player.y,t:.3,d:currentRun.player.ldir!=null?currentRun.player.ldir:2});movePlayer(Math.cos(currentRun.player.dashA)*currentRun.player.spd*3.4*dt,Math.sin(currentRun.player.dashA)*currentRun.player.spd*3.4*dt);if(currentRun.particles.length<450)currentRun.particles.push({x:currentRun.player.x,y:currentRun.player.y,vx:0,vy:0,t:.25,m:.25,c:'#f5b83d',s:5})}
 currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+currentRun.player.regen*dt);currentRun.player.hurt-=dt;
 currentRun.player.atkT=(currentRun.player.atkT||0)-dt;const BK=getSubclassAbility(currentRun.player.cls)||CLASS_BASE_STATS[currentRun.player.cls][4];for(const k in currentRun.player.ab){if(!AUTO_ABILITY_CASTERS[k]||!currentRun.player.ab[k])continue;currentRun.player.t[k]-=dt;if(k===BK&&!attackInput.on){if(currentRun.player.t[k]<0)currentRun.player.t[k]=0;continue}if(currentRun.player.t[k]<=0){currentRun.damageSource=k;const n0=currentRun.projectiles.length,z0=currentRun.hazardZones.length,m0=currentRun.delayedStrikes.length,mi0=currentRun.minions.length;currentRun.player.t[k]=AUTO_ABILITY_CASTERS[k](currentRun.player.ab[k]);if(currentRun.player.echo&&randomUnit()<.08*currentRun.player.echo)currentRun.player.t[k]*=.15;for(let i=n0;i<currentRun.projectiles.length;i++)currentRun.projectiles[i].src=k;for(let i=z0;i<currentRun.hazardZones.length;i++)currentRun.hazardZones[i].src=k;for(let i=m0;i<currentRun.delayedStrikes.length;i++)currentRun.delayedStrikes[i].src=k;for(let i=mi0;i<currentRun.minions.length;i++)currentRun.minions[i].src=k;currentRun.damageSource='';if(k===(getSubclassAbility(currentRun.player.cls)||CLASS_BASE_STATS[currentRun.player.cls][4])&&currentRun.player.t[k]>.25){const tg=findNearestEnemy(currentRun.player.x,currentRun.player.y,600);if(tg){currentRun.player.lookA=Math.atan2(tg.y-currentRun.player.y,tg.x-currentRun.player.x);currentRun.player.atkT=.45}}}}
 if(currentRun.player.spin>0){currentRun.player.spin-=dt;currentRun.player.spinTick-=dt;if(currentRun.player.spinTick<=0){currentRun.player.spinTick=.2;const L=currentRun.player.ab.redemoinho,Rr=(85+8*L)*currentRun.player.area;for(const e of currentRun.enemies)if(!e.dead&&distanceBetween(e,currentRun.player)<Rr+e.r)damageEnemy(e,8+4*L,3)}}
 for(const k in ORBITING_ABILITIES){if(!currentRun.player.ab[k])continue;currentRun.damageSource=k;const o=ORBITING_ABILITIES[k],L=currentRun.player.ab[k],n=orbitingProjectileCount(k);for(let i=0;i<n;i++){const[ox,oy]=orbitingProjectilePosition(k,i,n);for(const e of currentRun.enemies)if(!e.dead&&e.orbCd<=0&&Math.hypot(e.x-ox,e.y-oy)<e.r+10){damageEnemy(e,o.d(L)*(currentRun.player.evo[k]?o.ed:1),3);e.orbCd=.35}}}
 if(currentRun.player.ab.aura){currentRun.damageSource='aura';currentRun.player.auraT=(currentRun.player.auraT||0)-dt;if(currentRun.player.auraT<=0){currentRun.player.auraT=.5;const L=currentRun.player.ab.aura,ev=currentRun.player.evo.aura,Rr=(90+10*L)*currentRun.player.area*(ev?1.5:1);for(const e of currentRun.enemies)if(!e.dead&&distanceBetween(e,currentRun.player)<Rr+e.r)damageEnemy(e,(5+3*L)*(ev?2:1))}}
 for(const z of currentRun.hazardZones){currentRun.damageSource=z.src||'';z.t-=dt;if(z.k==='trap'){for(const e of currentRun.enemies)if(!e.dead&&Math.hypot(e.x-z.x,e.y-z.y)<e.r+16){for(const o of currentRun.enemies)if(!o.dead&&Math.hypot(o.x-z.x,o.y-z.y)<z.R+o.r)o.stun=1;explodeAt(z.x,z.y,z.R,z.dmg,'#d9a066');z.t=0;break}}else{z.tk-=dt;if(z.tk<=0){z.tk=z.tick;for(const e of currentRun.enemies)if(!e.dead&&Math.hypot(e.x-z.x,e.y-z.y)<z.R+e.r){if(z.k==='curse')e.slow=.6;damageEnemy(e,z.dmg)}}}}
 for(const m of currentRun.minions){currentRun.damageSource=m.src||'invocar';m.t-=dt;m.cd-=dt;const t=findNearestEnemy(m.x,m.y,360);let tx=currentRun.player.x,ty=currentRun.player.y,near=70;if(t){tx=t.x;ty=t.y;near=t.r+m.r+2}const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy)||1;if(d>near){m.x+=dx/d*150*dt;m.y+=dy/d*150*dt;m.f=dx<0?-1:1}else if(t&&m.cd<=0){damageEnemy(t,m.dmg,2);m.cd=.6}}
 currentRun.minions=currentRun.minions.filter(m=>{if(m.t<=0){spawnParticleBurst(m.x,m.y,'#9be07a',6);return false}return true});
 currentRun.hazardZones=currentRun.hazardZones.filter(z=>z.t>0);
 // spawning
 if(currentRun.clearTimer<=0){currentRun.spawnTimer-=dt;if(currentRun.spawnTimer<=0){currentRun.spawnTimer=Math.max(.3,.95-.05*currentRun.phase)*(session.world===2?.8:1)*(currentRun.isBossPhase?2.2:1);const b=1+Math.floor(currentRun.phase/3);const rm=currentRun.levelMap.rooms[currentRun.levelMap.cur];if(!currentRun.isExploration||rm.arenaOn)for(let i=0;i<b&&currentRun.enemies.filter(e=>!e.idle).length<Math.min(160,(currentRun.isBossPhase?8:10)+currentRun.phase*3)&&(currentRun.isBossPhase||rm.k<rm.q);i++){const[x,y]=pickSpawnPosition();spawnEnemy(pickEnemyType(),x,y,randomUnit()<.04+currentRun.phase*.006,currentRun.isExploration&&rm.arenaOn?Math.max(baseEnemyLevel()+(rm.dep||0)+1,currentRun.player.lvl-2):0);rm.k++}}}
 if(currentRun.isBossPhase&&!currentRun.bossSpawned){currentRun.bossTimer-=dt;if(currentRun.bossTimer<=0){currentRun.bossSpawned=true;const a=randomUnit()*TAU;const bm=currentRun.levelMap.rooms[0];currentRun.boss=spawnEnemy((session.mode==='boss'?currentRun.phase===5:currentRun.phase!==phasesInWorld())?'golem':'lich',bm.x+bm.w/2,bm.y+bm.h*.3);spawnSpriteEffect('circle',currentRun.boss.x,currentRun.boss.y,7,.9);spawnSpriteEffect('aura',currentRun.boss.x,currentRun.boss.y-30,5,.9);if(session.mode==='boss'){currentRun.boss.hp*=1.5;currentRun.boss.maxHp=currentRun.boss.hp}showBanner(currentRun.boss.type==='golem'?'Golem de pedra':'Rei Lich',currentRun.boss.type==='golem'?'Mini chefe':'Chefão');view.shake=10}}
 if(currentRun.isExploration&&currentRun.clearTimer<=0)tickExploration(dt);
 if(!currentRun.isExploration&&!currentRun.isBossPhase&&currentRun.clearTimer<=0){const m=currentRun.levelMap.rooms[currentRun.levelMap.cur];if(m.started&&!m.done&&m.k>=m.q&&!currentRun.enemies.some(e=>!e.dead)){m.done=true;for(const g of currentRun.pickups)g.pull=1;if(currentRun.levelMap.cur<currentRun.levelMap.rooms.length-1){currentRun.levelMap.cors[currentRun.levelMap.cur].open=true;showBanner('Sala limpa!','O portão abriu')}else openExitPortal()}
  const nx=currentRun.levelMap.rooms[currentRun.levelMap.cur+1];if(nx&&m.done&&currentRun.player.y<nx.y+nx.h-30)startRoomWave(currentRun.levelMap.cur+1);
  const cm=currentRun.levelMap.rooms[currentRun.levelMap.cur];if(currentRun.levelMap.cur>0&&!cm.sealed&&currentRun.player.y<cm.y+cm.h-90){cm.sealed=true;currentRun.levelMap.cors[currentRun.levelMap.cur-1].open=false}}
 if(currentRun.exitPortal){currentRun.exitPortal.t+=dt;const dpo=Math.hypot(currentRun.player.x-currentRun.exitPortal.x,currentRun.player.y-currentRun.exitPortal.y);if(currentRun.exitPortal.mineExit&&dpo>90)currentRun.exitPortal.armed=1;if(dpo<34&&(!currentRun.exitPortal.mineExit||currentRun.exitPortal.armed)){clearPhase();return}}
 // enemies
 if(currentRun.player.stackT>0)currentRun.player.stackT-=dt;else currentRun.player.stack=0;currentRun.damageLogSeconds+=dt;
 for(const e of currentRun.enemies){if(e.dead)continue;if(currentRun.levelMap.open&&e.idle&&Math.abs(e.x-currentRun.player.x)+Math.abs(e.y-currentRun.player.y)>1500)continue;if(e.spT>0)e.spT-=dt;e.moving=Math.abs(e.x-(e.px||e.x))+Math.abs(e.y-(e.py||e.y))>.3;e.px=e.x;e.py=e.y;if(e.burn>0){e.burn-=dt;const bd=e.burnD*dt;currentRun.damageBySource.brasas=(currentRun.damageBySource.brasas||0)+bd;e.hp-=bd;if(randomUnit()<dt*6)currentRun.particles.length<300&&currentRun.particles.push({x:e.x+(randomUnit()-.5)*e.r,y:e.y-e.r,vx:0,vy:-40,t:.4,m:.4,c:'#ff8a3c',s:3});if(e.hp<=0){killEnemy(e);continue}}e.hitCd-=dt;e.flash-=dt;e.orbCd-=dt;e.thorn-=dt;e.slow-=dt;
  const dx=currentRun.player.x-e.x,dy=currentRun.player.y-e.y,d=Math.hypot(dx,dy)||1;
  const ox=e.x,oy=e.y;e.alert=(e.alert||0)-dt;
  if(!e.idle&&!e.boss&&e.hx!=null&&Math.hypot(e.x-e.hx,e.y-e.hy)>700&&d>260){e.idle=true;e.calm=3;e.hp=e.maxHp;e.wx=e.hx;e.wy=e.hy;e.wt=3}if(e.calm>0)e.calm-=dt;
  if(e.stun>0)e.stun-=dt;else if(e.idle&&updateIdleEnemy(e,d,dt)){}else{if(e.sv==null){e.sv=.82+randomUnit()*.36;e.fo=(randomUnit()-.5)*1.1;e.ph=randomUnit()*TAU}let ux=dx/d,uy=dy/d,sp=e.spd*(e.slow>0?.5:1)*e.sv*(e.boss?1:(.8+.38*Math.max(0,Math.sin(clock.time*2.6+e.ph))));if(!e.boss&&!RANGED_ENEMY_ATTACKS[e.type]&&d>70){const fa=e.fo*Math.min(1,(d-70)/220)+Math.sin(clock.time*1.3+e.ph)*.18,c=Math.cos(fa),s2=Math.sin(fa);[ux,uy]=[ux*c-uy*s2,ux*s2+uy*c]}if(randomUnit()<dt*.25)e.fo=(randomUnit()-.5)*1.1;
   if(e.type==='snake'){const w=Math.sin(clock.time*9+e.id)*.9,c=Math.cos(w),s=Math.sin(w);[ux,uy]=[ux*c-uy*s,ux*s+uy*c]}
   if(e.type==='bat'||e.type==='bee'){const w=Math.sin(clock.time*4+e.id)*.7,c=Math.cos(w),s=Math.sin(w);[ux,uy]=[ux*c-uy*s,ux*s+uy*c]}
   if(!e.boss&&!RANGED_ENEMY_ATTACKS[e.type]&&e.dmg>0){const reach=e.r+currentRun.player.r+14;if(e.sl==null)e.sl=(e.id*2.399)%TAU;e.ac=(e.ac==null?randomUnit()*.8:e.ac)-dt;
    if(e.wu>0){e.wu-=dt;sp=0;e.wa=e.wa+Math.atan2(Math.sin(Math.atan2(dy,dx)-e.wa),Math.cos(Math.atan2(dy,dx)-e.wa))*Math.min(1,dt*2.5);if(e.wu<=0){let da=Math.atan2(dy,dx)-e.wa;da=Math.atan2(Math.sin(da),Math.cos(da));e.kx+=Math.cos(e.wa)*170;e.ky+=Math.sin(e.wa)*170;e.sw=.2;if(d<reach+18&&Math.abs(da)<1.15)damageHero(e.dmg);else if(currentRun.damageNumbers.length<80&&d<reach+60)currentRun.damageNumbers.push({x:currentRun.player.x,y:currentRun.player.y-40,t:.6,v:'esquivou',c:0});e.ac=1.15+randomUnit()*.7}}
    else if(d<reach+4){if(e.ac<=0){e.wu=e.elite?.62:.48;e.wa=Math.atan2(dy,dx);sp=0}else{const sg=(e.id%2?1:-1);ux=-dy/d*sg;uy=dx/d*sg;sp=e.spd*.3}}
    else if(d<240){const tx=currentRun.player.x+Math.cos(e.sl)*(reach-4),ty=currentRun.player.y+Math.sin(e.sl)*(reach-4),qx=tx-e.x,qy=ty-e.y,qd=Math.hypot(qx,qy)||1;const w=Math.min(1,(240-d)/140);ux=ux*(1-w)+qx/qd*w;uy=uy*(1-w)+qy/qd*w;const nn=Math.hypot(ux,uy)||1;ux/=nn;uy/=nn;if(qd<6&&d<reach+10){sp=0}}
    if(e.sw>0)e.sw-=dt}
   e.at=(e.at||0)-dt;{const RG=RANGED_ENEMY_ATTACKS[e.type];if(RG){if(RG.turret)sp=0;else if(d<RG.near){ux=-ux;uy=-uy}else if(d<RG.far){const sg=(e.id%2?1:-1)*(Math.sin(clock.time*.8+(e.ph||0))>0?1:-1);ux=-dy/d*sg;uy=dx/d*sg;sp*=.45}e.atk-=dt;if(e.atk<=0&&d<RG.far+160&&isEnemyVisible(e)){e.atk=RG.cd*(.85+randomUnit()*.3);const ld=currentRun.player.moving?Math.min(90,currentRun.player.spd*d/RG.sp*.6):0,a=Math.atan2(dy+Math.sin(currentRun.player.fa)*ld,dx+Math.cos(currentRun.player.fa)*ld),n=RG.n||1;for(let i=0;i<n;i++)launchEnemyProjectile(e.x,e.y-16,a+(i-(n-1)/2)*(RG.turret?.45:.22),RG.sp,RG.k==='arrow'?6:7,e.dmg,RG.k);e.at=.5}}}
   if(e.boss){updateBossAttacks(e,dt,dx,dy);if(e.wind>0||e.tele>0||e.chg>0){e.wind-=dt;sp=0}}
   e.x+=ux*sp*dt;e.y+=uy*sp*dt}
  e.x+=e.kx*dt;e.y+=e.ky*dt;e.kx*=.86;e.ky*=.86;
  if(d<e.r+currentRun.player.r&&e.dmg>0){if(e.boss&&e.hitCd<=0){damageHero(e.dmg);e.hitCd=.7}if(currentRun.player.ab.espinhos&&e.thorn<=0){currentRun.damageSource='espinhos';damageEnemy(e,(6+6*currentRun.player.ab.espinhos)*(currentRun.player.evo.espinhos?3:1));e.thorn=.4}}
  if(currentRun.isExploration){if(!isWalkable(e.x,e.y,e.r)){if(isWalkable(e.x,oy,e.r))e.y=oy;else if(isWalkable(ox,e.y,e.r))e.x=ox;else if(isWalkable(ox,oy,e.r)){e.x=ox;e.y=oy}}}else{const m=currentRun.levelMap.rooms[currentRun.levelMap.cur];e.x=clamp(e.x,m.x+e.r,m.x+m.w-e.r);e.y=clamp(e.y,m.y+e.r+6,m.y+m.h-e.r*.6)}}
 for(let i=0;i<currentRun.enemies.length;i++){const a=currentRun.enemies[i];if(a.dead)continue;if(currentRun.levelMap.open&&Math.abs(a.x-currentRun.player.x)+Math.abs(a.y-currentRun.player.y)>1100)continue;for(let j=i+1;j<currentRun.enemies.length;j++){const b=currentRun.enemies[j];if(b.dead)continue;const dx=b.x-a.x,dy=b.y-a.y,rr=a.r+b.r;if(Math.abs(dx)>rr||Math.abs(dy)>rr)continue;const d=Math.hypot(dx,dy)||.01;if(d<rr){const o=(rr-d)/2,nx=dx/d*o,ny=dy/d*o;if(a.boss){b.x+=nx*2;b.y+=ny*2}else if(b.boss){a.x-=nx*2;a.y-=ny*2}else{a.x-=nx;a.y-=ny;b.x+=nx;b.y+=ny}}}}
 currentRun.enemies=currentRun.enemies.filter(e=>!e.dead);
 // projectiles
 for(const o of currentRun.projectiles){currentRun.damageSource=o.src||'';o.age+=dt;o.life-=dt;
  if(o.k==='axe'){if(!o.back&&o.age>.45){o.back=true;o.hit.clear()}if(o.back){const a=Math.atan2(currentRun.player.y-o.y,currentRun.player.x-o.x);o.vx=Math.cos(a)*460;o.vy=Math.sin(a)*460;if(Math.hypot(currentRun.player.x-o.x,currentRun.player.y-o.y)<20)o.life=0}}
  o.x+=o.vx*dt;o.y+=o.vy*dt;if(currentRun.isExploration&&!isWalkable(o.x,o.y,0,1)){o.life=0;if(o.k!=='fire')spawnParticleBurst(o.x,o.y,'#9a8f84',3)}
  for(const e of currentRun.enemies){if(e.dead||o.hit.has(e)||o.life<=0)continue;if(Math.hypot(e.x-o.x,e.y-o.y)<e.r+o.r){if(o.k==='fire'){explodeAt(o.x,o.y,o.R,o.dmg);o.life=0;o.done=1;break}damageEnemy(e,o.dmg,o.k==='mis'?2:4);if(o.k==='mis')currentRun.impactEffects.push({k:'pop',x:o.x,y:o.y,t:.3,m:.3,rgb:'170,130,255',a:randomUnit()*6});if(o.slow)e.slow=2;if(o.poison){e.burn=3;e.burnD=o.poison}if(o.heal)currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+o.heal);o.hit.add(e);o.pierce--;if(o.pierce<0)o.life=0}}
  if(o.life<=0&&o.k==='fire'&&!o.done){o.done=1;explodeAt(o.x,o.y,o.R,o.dmg)}}
 currentRun.projectiles=currentRun.projectiles.filter(o=>o.life>0);
 for(const o of currentRun.enemyProjectiles){o.t-=dt;o.x+=o.vx*dt;o.y+=o.vy*dt;if(currentRun.isExploration&&!isWalkable(o.x,o.y,0,1))o.t=0;if(Math.hypot(o.x-currentRun.player.x,o.y-currentRun.player.y)<o.r+currentRun.player.r-2){damageHero(o.dmg);o.t=0}}
 currentRun.enemyProjectiles=currentRun.enemyProjectiles.filter(o=>o.t>0);
 for(const w of currentRun.telegraphs){w.t-=dt;if(w.f){w.x=w.f.x;w.y=w.f.y;if(w.f.dead)w.t=-1}if(w.t<=0&&w.t>-1){if(Math.hypot(currentRun.player.x-w.x,currentRun.player.y-w.y)<w.R+currentRun.player.r)damageHero(w.dmg);currentRun.effects.push({k:'ring',x:w.x,y:w.y,R:w.R,t:.3,m:.3,c:'#ff5a4a',fill:true});if(w.R>90){for(let i=0;i<7;i++){const an=i/7*TAU;spawnSpriteEffect('rock',w.x+Math.cos(an)*w.R*.6,w.y+Math.sin(an)*w.R*.5,2.6,.6)}spawnSpriteEffect('rock',w.x,w.y-8,3.2,.6)}else spawnSpriteEffect('rock',w.x,w.y-8,Math.min(3.4,w.R/17),.6);spawnParticleBurst(w.x,w.y,'#9a8f84',12);if(w.sh)for(let i=0;i<w.sh;i++)launchEnemyProjectile(w.x,w.y,i/w.sh*TAU+randomUnit(),190,7,9,'shard');if(w.sw)for(let i=0;i<w.sw;i++)currentRun.shockwaves.push({x:w.x,y:w.y,r:20,dl:i*.4,hit:0});view.shake=Math.min(12,view.shake+5)}}
 currentRun.telegraphs=currentRun.telegraphs.filter(w=>w.t>0);
 for(const s2 of currentRun.shockwaves){if(s2.dl>0){s2.dl-=dt;continue}s2.r+=230*dt;if(!s2.hit&&currentRun.player.dashT<=0&&Math.abs(Math.hypot(currentRun.player.x-s2.x,currentRun.player.y-s2.y)-s2.r)<16){damageHero(18);s2.hit=1}}currentRun.shockwaves=currentRun.shockwaves.filter(s2=>s2.r<620);
 for(const b of currentRun.boulders)b.t-=dt;currentRun.boulders=currentRun.boulders.filter(b=>b.t>0);
 for(const m of currentRun.delayedStrikes){m.t-=dt;if(m.t<=0){currentRun.damageSource=m.src||'';explodeAt(m.x,m.y,m.R,m.dmg,m.holy?'#fff3a0':'#ff7b2a');view.shake=Math.min(12,view.shake+3)}}
 currentRun.delayedStrikes=currentRun.delayedStrikes.filter(m=>m.t>0);
 // gems
 for(const g of currentRun.pickups){const dx=currentRun.player.x-g.x,dy=currentRun.player.y-g.y,d=Math.hypot(dx,dy);if(d<currentRun.player.magnet||g.pull){g.pull=1;const s=Math.min(d,(560)*dt);g.x+=dx/(d||1)*s;g.y+=dy/(d||1)*s}
  if(d<currentRun.player.r+8){g.got=1;if(g.k==='item'){addToInventory(g.it);currentRun.damageNumbers.push({x:currentRun.player.x,y:currentRun.player.y-30,t:1.6,v:INAME[session.heroClass][g.it.s]+' '+COLS[g.it.c][0]+'!',c:1});spawnParticleBurst(currentRun.player.x,currentRun.player.y,COLS[g.it.c][1],14)}else if(g.k==='chest'){currentRun.luckyChests++;currentRun.coins+=15;getClassSave().coins+=15;if(randomUnit()<.4)addToInventory(createItem(SLOTS[randomUnit()*3|0],rollItemRarity(1)));spawnParticleBurst(currentRun.player.x,currentRun.player.y,'#f5b83d',16)}else if(g.k==='heal'){currentRun.player.hp=Math.min(currentRun.player.maxHp,currentRun.player.hp+g.v);currentRun.damageNumbers.push({x:currentRun.player.x,y:currentRun.player.y-24,t:.8,v:'+'+g.v,c:0,h:1})}else if(g.k==='ore'||g.k==='gem'){getCraftingMaterials()[g.k]++;incrementQuestCounter(g.k);currentRun.damageNumbers.push({x:currentRun.player.x,y:currentRun.player.y-30,t:.9,v:g.k==='gem'?'+1 cristal':'+1 minério',c:g.k==='gem'?1:0})}else if(g.k==='xp'){gainExperience(g.v*currentRun.player.xpMul)}else{const v=Math.floor(g.v*(currentRun.player.coinMul||1)+randomUnit());currentRun.coins+=v;getClassSave().coins+=v}}}
 currentRun.pickups=currentRun.pickups.filter(g=>!g.got);
 if(currentRun.pickups.length>350)currentRun.pickups.splice(0,currentRun.pickups.length-350);

 for(const f of currentRun.effects)f.t-=dt;currentRun.effects=currentRun.effects.filter(f=>f.t>0);updateImpactEffects(dt);
 for(const q of currentRun.particles){q.t-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vx*=.92;q.vy*=.92}currentRun.particles=currentRun.particles.filter(q=>q.t>0);
 for(const n of currentRun.damageNumbers){n.t-=dt;n.y-=30*dt}currentRun.damageNumbers=currentRun.damageNumbers.filter(n=>n.t>0);
 view.shake*=.88;
 if(currentRun.pendingLevelUps>0&&session.screen==='play')openLevelUpChoice()}


/* ---------- sprites ---------- */
for(const c in PROCEDURAL_HERO_DRAWERS)heroDrawers[c]=(f,mov,t)=>{view.ctx.save();view.ctx.translate(0,13);const ok=drawHero(c,2,false,0,.72);view.ctx.restore();if(!ok)PROCEDURAL_HERO_DRAWERS[c](f,mov,t)};
function drawEnemy(e){view.ctx.save();view.ctx.translate(e.x,e.y);if(e.type==='ore'){drawOreVein(e);view.ctx.restore();return}if(e.moving&&!e.boss){const ph=clock.time*11+(e.ph||0);view.ctx.translate(0,-Math.abs(Math.sin(ph))*2.2);view.ctx.rotate(Math.sin(ph)*.05)}
 const sp=e.spT>0?1-e.spT/.45:1;if(sp<1){view.ctx.globalAlpha=sp;view.ctx.translate(0,(1-sp)*18)}
 const LSC={esq:1,arq:1,garq:1,skmago:1,ogro:1.35,golem:2,lich:1.8},CRE={slime:['c_slime',32,32],snake:['c_snake',32,32],eye:['c_eyeball',32,38],bee:['c_bee',32,32],ghost:['c_ghost',40,46],flor:['c_man_eater_flower',60,76],bat:['bat',32,32]},edir=currentRun.player?dirOfA(Math.atan2(currentRun.player.y-e.y,currentRun.player.x-e.x)):2,fly=e.type==='bat'||e.type==='bee'||e.type==='ghost'||e.type==='eye';
 // shadow
 view.ctx.fillStyle='rgba(0,0,0,.32)';view.ctx.beginPath();view.ctx.ellipse(0,1,e.r*(fly?.7:1),e.r*(fly?.25:.36),0,0,TAU);view.ctx.fill();
 // elite / boss aura
 if(e.elite||e.boss){const k=.5+Math.sin(clock.time*5+e.id)*.5,col=e.boss?'229,72,77':'255,170,40';view.ctx.save();view.ctx.scale(1,.42);view.ctx.rotate(clock.time*1.4);view.ctx.strokeStyle=`rgba(${col},${.55+k*.3})`;view.ctx.lineWidth=3;view.ctx.setLineDash([10,7]);view.ctx.beginPath();view.ctx.arc(0,0,e.r*1.35,0,TAU);view.ctx.stroke();view.ctx.setLineDash([]);view.ctx.restore();
  const g=view.ctx.createRadialGradient(0,-e.r*.6,0,0,-e.r*.6,e.r*2);g.addColorStop(0,`rgba(${col},${.16+k*.12})`);g.addColorStop(1,`rgba(${col},0)`);view.ctx.fillStyle=g;view.ctx.fillRect(-e.r*2,-e.r*2.6,e.r*4,e.r*4);
  if(randomUnit()<.25&&currentRun.particles.length<300)currentRun.particles.push({x:e.x+(randomUnit()-.5)*e.r*1.6,y:e.y-randomUnit()*e.r,vx:0,vy:-50,t:.6,m:.6,c:e.boss?'#ff6a5a':'#ffb347',s:3})}
 if(e.stun>0){view.ctx.fillStyle='#ffd23f';for(let i=0;i<3;i++){const a=clock.time*5+i*2.1;fillWorldCircle(Math.cos(a)*e.r*.8,-e.r*2-6+Math.sin(a)*3,2.5)}}
 // squash on hit / bob
 const hs=e.flash>0?1+e.flash*1.6:1,bob=fly?Math.sin(clock.time*6+e.id)*3:0;view.ctx.translate(0,bob-(fly?8:0));view.ctx.scale(hs,2-hs);

 e.hgt=LSC[e.type]?58*LSC[e.type]*(e.elite?1.4:1):CRE[e.type]?CRE[e.type][2]*(e.elite?1.5:1)*1.2:e.r*2.4;
 const drawIt=()=>{if(LSC[e.type]&&spriteSheetState.allLoaded){const ra=RANGED_ENEMY_ATTACKS[e.type]&&e.at>0,atk=(e.type==='golem'&&e.wind>0)||ra;drawLpcSprite(e.type,edir,atk,atk?(ra?1-e.at/.5:1-e.wind/(e.windM||1.1)):(e.idle&&!e.moving?0:1+((clock.time*9+e.id)|0)%8),LSC[e.type]*(e.elite?1.4:1));return true}
  if(CRE[e.type]&&loadedImages[CRE[e.type][0]]){const C=CRE[e.type],im=loadedImages[C[0]+(spriteSheetState.drawWhiteFlash?'_wh':'')]||loadedImages[C[0]];view.ctx.imageSmoothingEnabled=false;const fr=((clock.time*8+e.id)|0)%3,s2=(e.elite?1.5:1)*(e.small?.65:1)*(e.type==='flor'?1:1.25),sq=e.type==='slime'?1+Math.sin(clock.time*8+e.id)*.08:1;view.ctx.save();view.ctx.scale(1/sq,sq);view.ctx.drawImage(im,fr*C[1],edir*C[2],C[1],C[2],-C[1]/2*s2,(-C[2]+4)*s2,C[1]*s2,C[2]*s2);view.ctx.restore();return true}return false};
 if(e.type==='ghost')view.ctx.globalAlpha*=.8;
 if(!drawIt()){const f=currentRun.player&&currentRun.player.x<e.x?-1:1;view.ctx.scale(f,1);const VF={esq:()=>drawSkeleton(e,false),arq:()=>drawSkeleton(e,true),bat:()=>drawBat(e),ogro:()=>drawOgre(e),golem:()=>drawGolem(e),lich:()=>drawLich(e)};(VF[e.type]||(()=>{view.ctx.fillStyle=ENEMY_PARTICLE_COLORS[e.type]||'#fff';fillWorldCircle(0,-e.r,e.r)}))()}
 if(e.flash>0){const a0=view.ctx.globalAlpha;view.ctx.globalAlpha=Math.min(1,e.flash*10)*.85;spriteSheetState.drawWhiteFlash=true;drawIt();spriteSheetState.drawWhiteFlash=false;view.ctx.globalAlpha=a0}
 if(e.slow>0){view.ctx.fillStyle='rgba(155,231,255,.8)';for(let i=0;i<4;i++){const a=clock.time*3+i*1.6;view.ctx.fillRect(Math.cos(a)*e.r-2,-e.r+Math.sin(a*1.3)*e.r*.8-2,4,4)}}
 // ranged charge glow
 if(RANGED_ENEMY_ATTACKS[e.type]&&e.at>0){const k=1-e.at/.5,col=e.type==='skmago'?'255,120,40':e.type==='eye'?'190,110,255':e.type==='flor'?'125,255,106':'255,230,150';const g=view.ctx.createRadialGradient(0,-e.r*1.4,0,0,-e.r*1.4,10+k*14);g.addColorStop(0,`rgba(${col},${.9*k})`);g.addColorStop(1,`rgba(${col},0)`);view.ctx.fillStyle=g;view.ctx.fillRect(-30,-e.r*1.4-30,60,60)}
 view.ctx.restore();
 if(e.idle&&!e.boss&&((clock.time+e.id*.37)%3)<1.2){const q=((clock.time+e.id*.37)%3)/1.2;view.ctx.globalAlpha=1-q;view.ctx.font="12px 'Fredoka',sans-serif";view.ctx.fillStyle='#cfe8ff';view.ctx.textAlign='center';view.ctx.fillText('z',e.x+8+q*8,e.y-e.r*2.2-q*14);view.ctx.globalAlpha=1}
 if(e.boss){view.ctx.font="16px 'Fredoka',sans-serif";view.ctx.textAlign='center';view.ctx.lineWidth=4;view.ctx.strokeStyle='#000';const nm=e.type==='golem'?'Golem de pedra':'Rei Lich';view.ctx.strokeText(nm,e.x,e.y-e.r-40);view.ctx.fillStyle='#ffd1f0';view.ctx.fillText(nm,e.x,e.y-e.r-40);const w=e.r*2.4;view.ctx.fillStyle='#000a';view.ctx.fillRect(e.x-w/2,e.y-e.r-32,w,6);view.ctx.fillStyle='#a24bd6';view.ctx.fillRect(e.x-w/2,e.y-e.r-32,w*Math.max(0,e.hp/e.maxHp),6)}
 if(e.elite){const w=Math.max(30,e.r*2),y0=e.y-(e.hgt||e.r*2.4)-8;view.ctx.fillStyle='#0c0a2e';view.ctx.fillRect(e.x-w/2-1,y0-1,w+2,6);view.ctx.fillStyle='#e5484d';view.ctx.fillRect(e.x-w/2,y0,w*Math.max(0,e.hp/e.maxHp),4);view.ctx.fillStyle='#ffd23f';view.ctx.beginPath();view.ctx.moveTo(e.x-7,y0-3);view.ctx.lineTo(e.x-7,y0-10);view.ctx.lineTo(e.x-3.5,y0-6);view.ctx.lineTo(e.x,y0-12);view.ctx.lineTo(e.x+3.5,y0-6);view.ctx.lineTo(e.x+7,y0-10);view.ctx.lineTo(e.x+7,y0-3);view.ctx.fill();view.ctx.strokeStyle='#5a3a00';view.ctx.lineWidth=1;view.ctx.stroke()}}

/* ---------- draw ---------- */
function draw(now){view.ctx=gameContext;view.ctx.setTransform(view.pixelRatio,0,0,view.pixelRatio,0,0);view.ctx.fillStyle=currentRun.levelMap&&!currentRun.levelMap.open?'#1c1f2a':'#0b0807';view.ctx.fillRect(0,0,view.width,view.height);if(currentRun.levelMap&&!currentRun.levelMap.open){for(let i=0;i<6;i++){const q=now/9000+i*1.9,px=view.width*(.5+.55*Math.sin(q*1.1+i*2.3)),py=view.height*(.5+.5*Math.cos(q*.8+i*1.4)),rr=Math.max(view.width,view.height)*.45;const rg=view.ctx.createRadialGradient(px,py,0,px,py,rr);rg.addColorStop(0,'rgba(150,160,185,.16)');rg.addColorStop(1,'rgba(150,160,185,0)');view.ctx.fillStyle=rg;view.ctx.fillRect(px-rr,py-rr,rr*2,rr*2)}}
 if(currentRun.player){view.camera.x+=(currentRun.player.x-view.camera.x)*.15;view.camera.y+=(currentRun.player.y-view.camera.y)*.15;if(currentRun.levelMap&&currentRun.levelMap.open&&!currentRun.subArea){const hw=view.width/2/view.zoom,hh=view.height/2/view.zoom,MW=OPEN_WORLD_COLUMNS*OPEN_ZONE_WIDTH,MH=OPEN_WORLD_ROWS*OPEN_ZONE_HEIGHT;if(MW>hw*2)view.camera.x=Math.max(hw-20,Math.min(MW-hw+20,view.camera.x));if(MH>hh*2)view.camera.y=Math.max(hh-40,Math.min(MH-hh+10,view.camera.y))}}else{const m=currentRun.levelMap.rooms[0];view.camera.x=m.x+m.w/2+Math.cos(now/5000)*120;view.camera.y=m.y+m.h/2+Math.sin(now/5000)*90}
 const sx=(randomUnit()-.5)*view.shake,sy=(randomUnit()-.5)*view.shake;view.ctx.translate(view.width/2+sx,view.height/2+sy);view.ctx.scale(view.zoom,view.zoom);view.ctx.translate(-view.camera.x,-view.camera.y);
 const vw=view.width/2/view.zoom+90,vh=view.height/2/view.zoom+90,x0=view.camera.x-vw,x1=view.camera.x+vw,y0=view.camera.y-vh,y1=view.camera.y+vh,inV=(x,y,m)=>x>x0-m&&x<x1+m&&y>y0-m&&y<y1+m;
 const wc=session.world===2?'#1d2734':'#2a201b',wt=session.world===2?'#3b4b5e':'#4a3a2e',RS=[...currentRun.levelMap.rooms,...currentRun.levelMap.cors];
 if(currentRun.levelMap.open)drawOpenFloor(now);else{view.ctx.fillStyle=wc;for(const m of RS)view.ctx.fillRect(m.x-26,m.y-70,m.w+52,m.h+96);
 if(loadedImages.walls){view.ctx.imageSmoothingEnabled=false;for(const m of currentRun.levelMap.rooms){if(m.y-70>y1||m.y<y0)continue;for(let xx=m.x-26;xx<m.x+m.w+26;xx+=32){const w=Math.min(32,m.x+m.w+26-xx);view.ctx.drawImage(loadedImages.walls,32,192,w,32,xx,m.y-64,w,32);view.ctx.drawImage(loadedImages.walls,32,224,w,32,xx,m.y-32,w,32)}if(session.world===2){view.ctx.fillStyle='rgba(90,150,230,.28)';view.ctx.fillRect(m.x-26,m.y-64,m.w+52,64)}}}
 else{view.ctx.fillStyle=wt;for(const m of currentRun.levelMap.rooms){view.ctx.fillRect(m.x-26,m.y-40,m.w+52,10);view.ctx.fillRect(m.x-26,m.y-24,m.w+52,4)}}
 if(loadedImages.walls){for(const c of currentRun.levelMap.cors){if(!c.hz)continue;for(let xx=c.x+40;xx<c.x+c.w-40;xx+=32){const w=Math.min(32,c.x+c.w-40-xx);view.ctx.drawImage(loadedImages.walls,32,192,w,32,xx,c.y-64,w,32);view.ctx.drawImage(loadedImages.walls,32,224,w,32,xx,c.y-32,w,32)}}}
 view.ctx.fillStyle=currentRun.levelMap.mine?'#3a2e26':dungeonFloorPatterns[session.world];for(const m of RS)view.ctx.fillRect(m.x,m.y,m.w,m.h);}
 if(currentRun.isExploration)for(const m of currentRun.levelMap.rooms){if(!m.arena)continue;const cx=m.x+m.w/2,cy=m.y+m.h/2,on=m.arenaOn,dn=m.done;view.ctx.strokeStyle=dn?'rgba(125,255,138,.35)':on?'rgba(255,90,74,.9)':`rgba(229,72,77,${.45+Math.sin(now/300)*.2})`;view.ctx.lineWidth=4;view.ctx.beginPath();view.ctx.arc(cx,cy,120,0,TAU);view.ctx.stroke();view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.arc(cx,cy,96,0,TAU);view.ctx.stroke();for(let i=0;i<5;i++){const a=i/5*TAU+now/2000;view.ctx.beginPath();view.ctx.moveTo(cx+Math.cos(a)*96,cy+Math.sin(a)*96);view.ctx.lineTo(cx+Math.cos(a+TAU*2/5)*96,cy+Math.sin(a+TAU*2/5)*96);view.ctx.stroke()}if(!dn){view.ctx.font="16px 'Fredoka',sans-serif";view.ctx.textAlign='center';view.ctx.fillStyle=on?'#ff5a4a':'#ffb3a8';view.ctx.fillText(on?'HORDA':'ARENA',cx,cy-130)}}
 if(!currentRun.levelMap.open){view.ctx.fillStyle='rgba(0,0,0,.3)';for(const m of currentRun.levelMap.rooms)view.ctx.fillRect(m.x,m.y,m.w,14)}
 for(const c of currentRun.levelMap.cors){if(c.open)continue;if(c.hz){for(const gx of[c.x+40,c.x+c.w-40]){view.ctx.fillStyle='#2b241f';view.ctx.fillRect(gx-5,c.y,10,c.h);view.ctx.fillStyle='#7a6f66';for(let yy=c.y+6;yy<c.y+c.h;yy+=16)view.ctx.fillRect(gx-3,yy,6,10)}continue}for(const gy of[c.y+c.h-40,c.y+40]){view.ctx.fillStyle='#2b241f';view.ctx.fillRect(c.x-4,gy-5,c.w+8,10);view.ctx.fillStyle='#7a6f66';for(let xx=c.x+6;xx<c.x+c.w;xx+=16){view.ctx.fillRect(xx,gy-30,5,34);view.ctx.beginPath();view.ctx.moveTo(xx-2,gy-30);view.ctx.lineTo(xx+2.5,gy-38);view.ctx.lineTo(xx+7,gy-30);view.ctx.fill()}}}
 for(const d of currentRun.levelMap.dec){if(!inV(d.x,d.y,30))continue;view.ctx.save();view.ctx.translate(d.x,d.y);view.ctx.rotate(d.a);view.ctx.scale(d.s,d.s);
  if(d.k==='bone'){view.ctx.fillStyle='#bdb49c';view.ctx.fillRect(-9,-1.5,18,3);fillWorldCircle(-9,-2,2.4);fillWorldCircle(-9,2,2.4);fillWorldCircle(9,-2,2.4);fillWorldCircle(9,2,2.4)}
  else if(d.k==='crack'){view.ctx.strokeStyle='rgba(0,0,0,.45)';view.ctx.lineWidth=1.6;view.ctx.beginPath();view.ctx.moveTo(-16,-4);view.ctx.lineTo(-4,2);view.ctx.lineTo(4,-3);view.ctx.lineTo(16,5);view.ctx.moveTo(-4,2);view.ctx.lineTo(-2,10);view.ctx.stroke()}
  else if(d.k==='grate'){view.ctx.fillStyle='#14100d';view.ctx.fillRect(-14,-14,28,28);view.ctx.strokeStyle='#4a4038';view.ctx.lineWidth=2;for(let i=-10;i<=10;i+=5){view.ctx.beginPath();view.ctx.moveTo(i,-14);view.ctx.lineTo(i,14);view.ctx.stroke()}}
  else{view.ctx.fillStyle=session.world===2?'rgba(120,180,220,.12)':'rgba(90,20,20,.3)';view.ctx.beginPath();view.ctx.ellipse(0,0,18,11,0,0,TAU);view.ctx.fill()}
  view.ctx.restore()}
 for(const t of currentRun.levelMap.tor){if(!inV(t.x,t.y,120))continue;const fl=1+Math.sin(now/90+t.x)*.08;const g=view.ctx.createRadialGradient(t.x,t.y,0,t.x,t.y,130*fl);g.addColorStop(0,session.world===2?'rgba(120,200,255,.22)':'rgba(255,170,70,.25)');g.addColorStop(1,'rgba(0,0,0,0)');view.ctx.fillStyle=g;view.ctx.fillRect(t.x-140,t.y-140,280,280);
  if(loadedImages.lights){view.ctx.imageSmoothingEnabled=false;view.ctx.drawImage(loadedImages.lights,64,0,32,64,t.x-16,t.y-46,32,64)}else{view.ctx.fillStyle='#3a2a20';view.ctx.fillRect(t.x-3,t.y-4,6,12);view.ctx.fillStyle=session.world===2?'#9be7ff':'#ffb347';view.ctx.beginPath();view.ctx.ellipse(t.x,t.y-8,4*fl,7*fl,0,0,TAU);view.ctx.fill();view.ctx.fillStyle='#fff3c4';fillWorldCircle(t.x,t.y-7,2)}}
 // floor-level fx
 for(const w of currentRun.telegraphs){const k=1-w.t/w.m;view.ctx.fillStyle=`rgba(229,72,77,${.12+k*.25})`;fillWorldCircle(w.x,w.y,w.R);view.ctx.strokeStyle='rgba(255,90,74,.8)';view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.arc(w.x,w.y,w.R*k,0,TAU);view.ctx.stroke();if(w.fall&&w.t<.5){const h=w.t/.5*260;drawEffectFrame('rockp',(clock.time*10)|0,w.x,w.y-h,2.6,clock.time*6)}}
 if(currentRun.boss&&currentRun.boss.tele>0){view.ctx.save();view.ctx.translate(currentRun.boss.x,currentRun.boss.y);view.ctx.rotate(currentRun.boss.chgA);const k=1-currentRun.boss.tele/.9;view.ctx.fillStyle=`rgba(229,72,77,${.15+k*.25})`;view.ctx.fillRect(0,-currentRun.boss.r*.8,700,currentRun.boss.r*1.6);view.ctx.strokeStyle='rgba(255,90,74,.85)';view.ctx.lineWidth=2;view.ctx.strokeRect(0,-currentRun.boss.r*.8,700*k,currentRun.boss.r*1.6);view.ctx.restore()}
 for(const s2 of currentRun.shockwaves){if(s2.dl>0)continue;const a=Math.max(0,1-s2.r/620);view.ctx.globalAlpha=a;view.ctx.strokeStyle='rgba(120,90,60,.55)';view.ctx.lineWidth=22;view.ctx.beginPath();view.ctx.arc(s2.x,s2.y,s2.r,0,TAU);view.ctx.stroke();view.ctx.strokeStyle='#d9b27a';view.ctx.lineWidth=4;view.ctx.beginPath();view.ctx.arc(s2.x,s2.y,s2.r,0,TAU);view.ctx.stroke();const n=Math.min(36,s2.r/22|0);for(let i=0;i<n;i++){const an=i/n*TAU;drawEffectFrame('rockp',i,s2.x+Math.cos(an)*s2.r,s2.y+Math.sin(an)*s2.r-6,1.4,0)}view.ctx.globalAlpha=1}
 for(const z of currentRun.hazardZones){if(!inV(z.x,z.y,z.R))continue;const a=Math.min(1,z.t,(z.m-z.t)*4);
  if(z.k==='poison'||z.k==='curse'){const cu=z.k==='curse',rgb=cu?'170,90,255':'120,255,90',dark=cu?'40,10,60':'20,50,10';view.ctx.save();view.ctx.globalAlpha=a;
   view.ctx.save();view.ctx.translate(z.x,z.y);view.ctx.scale(1,.55);const gr=view.ctx.createRadialGradient(0,0,z.R*.2,0,0,z.R);gr.addColorStop(0,`rgba(${dark},.55)`);gr.addColorStop(.75,`rgba(${dark},.35)`);gr.addColorStop(1,`rgba(${dark},0)`);view.ctx.fillStyle=gr;view.ctx.beginPath();view.ctx.arc(0,0,z.R,0,TAU);view.ctx.fill();view.ctx.restore();
   for(let i=0;i<6;i++){const q=now/900+i*1.05,rx=Math.cos(q)*z.R*.55,ry=Math.sin(q*1.3)*z.R*.3;drawWorldGlow(z.x+rx,z.y+ry,z.R*.45,rgb,.28)}
   if(cu){view.ctx.save();view.ctx.translate(z.x,z.y);view.ctx.scale(1,.55);view.ctx.rotate(clock.time*.8);view.ctx.globalCompositeOperation='lighter';view.ctx.strokeStyle=`rgba(${rgb},.6)`;view.ctx.lineWidth=3;view.ctx.beginPath();view.ctx.arc(0,0,z.R*.8,0,TAU);view.ctx.stroke();for(let i=0;i<5;i++){const an=i/5*TAU;view.ctx.beginPath();view.ctx.moveTo(Math.cos(an)*z.R*.8,Math.sin(an)*z.R*.8);view.ctx.lineTo(Math.cos(an+TAU*2/5)*z.R*.8,Math.sin(an+TAU*2/5)*z.R*.8);view.ctx.stroke()}view.ctx.restore()}
   else for(let i=0;i<4;i++){const an=i*1.7+z.x,rr=z.R*.45;drawEffectFrame('flamg',((clock.time*10+i*2)|0)%5,z.x+Math.cos(an)*rr,z.y+Math.sin(an)*rr*.5-10,1.6,0,.75)}
   for(let i=0;i<10;i++){const q=((clock.time*.8+i*.13+z.x*.01)%1+1)%1,an=i*2.39+z.y,rr=z.R*.8*((i*37)%10)/10,x=z.x+Math.cos(an)*rr,y=z.y+Math.sin(an)*rr*.5-q*40;view.ctx.globalAlpha=a*(1-q);view.ctx.strokeStyle=`rgba(${rgb},.9)`;view.ctx.lineWidth=1.5;view.ctx.beginPath();view.ctx.arc(x,y,2+q*4,0,TAU);view.ctx.stroke()}
   view.ctx.restore()}
  else if(z.k==='rain'){view.ctx.save();view.ctx.globalAlpha=a;view.ctx.save();view.ctx.translate(z.x,z.y);view.ctx.scale(1,.5);view.ctx.strokeStyle='rgba(255,230,160,.55)';view.ctx.lineWidth=3;view.ctx.setLineDash([12,8]);view.ctx.rotate(clock.time);view.ctx.beginPath();view.ctx.arc(0,0,z.R,0,TAU);view.ctx.stroke();view.ctx.setLineDash([]);view.ctx.restore();
   for(let i=0;i<10;i++){const q=(clock.time*2.2+i*.31)%1,an=i*2.39,rr=z.R*((i*41)%10)/10,x=z.x+Math.cos(an)*rr,y=z.y+Math.sin(an)*rr*.6;if(q<.75){const k=q/.75,ay=y-(1-k)*220;view.ctx.save();view.ctx.translate(x+(1-k)*40,ay);view.ctx.rotate(1.75);view.ctx.strokeStyle='#8a5a2e';view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.moveTo(-14,0);view.ctx.lineTo(8,0);view.ctx.stroke();view.ctx.fillStyle='#e6edf3';view.ctx.beginPath();view.ctx.moveTo(12,0);view.ctx.lineTo(6,-3.5);view.ctx.lineTo(6,3.5);view.ctx.fill();view.ctx.restore();drawWorldGlow(x+(1-k)*40,ay-8,10,'255,230,160',.4)}else{const k=(q-.75)/.25;view.ctx.globalAlpha=a*(1-k);view.ctx.fillStyle='#c9a77a';view.ctx.beginPath();view.ctx.ellipse(x,y,6+k*10,3+k*4,0,0,TAU);view.ctx.fill();view.ctx.globalAlpha=a}}view.ctx.restore()}
  else{const pu=.5+Math.sin(clock.time*6+z.x)*.5;drawWorldGlow(z.x,z.y,26,'255,80,60',.35+pu*.35);view.ctx.fillStyle='#1e1a1e';view.ctx.beginPath();view.ctx.ellipse(z.x,z.y,14,8,0,0,TAU);view.ctx.fill();view.ctx.strokeStyle='#c9d2db';view.ctx.lineWidth=2.2;for(let i=0;i<10;i++){const an=i/10*TAU;view.ctx.beginPath();view.ctx.moveTo(z.x+Math.cos(an)*9,z.y+Math.sin(an)*5);view.ctx.lineTo(z.x+Math.cos(an)*15,z.y+Math.sin(an)*9-5);view.ctx.stroke()}view.ctx.fillStyle='#ff5a4a';view.ctx.beginPath();view.ctx.arc(z.x,z.y-1,3,0,TAU);view.ctx.fill()}}
 for(const m of currentRun.delayedStrikes){const k=1-m.t/m.m;if(m.holy){view.ctx.save();view.ctx.globalCompositeOperation='lighter';const w=10+k*26,gr=view.ctx.createLinearGradient(m.x-w,0,m.x+w,0);gr.addColorStop(0,'rgba(255,240,150,0)');gr.addColorStop(.5,`rgba(255,250,210,${.25+k*.6})`);gr.addColorStop(1,'rgba(255,240,150,0)');view.ctx.fillStyle=gr;view.ctx.fillRect(m.x-w,m.y-520,w*2,520);view.ctx.restore();drawWorldGlow(m.x,m.y,m.R*(.6+k*.6),'255,230,120',.5+k*.4);view.ctx.save();view.ctx.translate(m.x,m.y);view.ctx.scale(1,.5);view.ctx.rotate(clock.time*2);view.ctx.strokeStyle=`rgba(255,240,170,${.5+k*.5})`;view.ctx.lineWidth=3;view.ctx.beginPath();view.ctx.arc(0,0,m.R,0,TAU);view.ctx.stroke();view.ctx.restore();continue}
  view.ctx.save();view.ctx.translate(m.x,m.y);view.ctx.scale(1,.5);view.ctx.fillStyle=`rgba(0,0,0,${.25+k*.35})`;view.ctx.beginPath();view.ctx.arc(0,0,m.R*(.3+k*.7),0,TAU);view.ctx.fill();view.ctx.strokeStyle=`rgba(255,110,40,${.4+k*.5})`;view.ctx.lineWidth=3;view.ctx.setLineDash([10,6]);view.ctx.rotate(-clock.time*2);view.ctx.beginPath();view.ctx.arc(0,0,m.R,0,TAU);view.ctx.stroke();view.ctx.setLineDash([]);view.ctx.restore();
  const mx=m.x+(1-k)*140,my=m.y-(1-k)*420;for(let i=1;i<6;i++){const u=i*.06;drawWorldGlow(mx+u*140*2.3,my-u*420*2.3,22-i*3,'255,120,30',.5-i*.07)}drawWorldGlow(mx,my,40,'255,150,50',.8);drawEffectFrame('fire',((clock.time*12)|0)%4,mx,my,4.2,Math.atan2(420,-140)+Math.PI/2)}
 for(const g of currentRun.pickups){if(!inV(g.x,g.y,10))continue;if(g.k==='item'){const cc=COLS[g.it.c][1],b=Math.sin(now/180)*2;{const gr=view.ctx.createLinearGradient(0,g.y-90,0,g.y);gr.addColorStop(0,cc+'00');gr.addColorStop(1,cc+'88');view.ctx.fillStyle=gr;view.ctx.fillRect(g.x-7,g.y-90,14,90)}view.ctx.fillStyle=cc+'55';fillWorldCircle(g.x,g.y,18);if(loadedImages.items){view.ctx.imageSmoothingEnabled=false;view.ctx.drawImage(loadedImages.items,itemIconIndex(session.heroClass,g.it.s)*16,g.it.c*16,16,16,g.x-17,g.y-22+b,34,34)}else{view.ctx.fillStyle=cc;view.ctx.fillRect(g.x-2.5,g.y-12,5,20)}continue}if(g.k==='ore'||g.k==='gem'){const b=Math.sin(now/200+g.x)*2;if(g.k==='gem'){drawWorldGlow(g.x,g.y-6,16,'90,200,255',.5);view.ctx.fillStyle='#5ad1ff';view.ctx.beginPath();view.ctx.moveTo(g.x,g.y-14+b);view.ctx.lineTo(g.x+6,g.y-6+b);view.ctx.lineTo(g.x,g.y+2+b);view.ctx.lineTo(g.x-6,g.y-6+b);view.ctx.fill()}else{view.ctx.fillStyle='#6d6a73';view.ctx.beginPath();view.ctx.arc(g.x,g.y-5+b,6,0,TAU);view.ctx.fill();view.ctx.fillStyle='#e8b04a';view.ctx.fillRect(g.x-3,g.y-8+b,3,3);view.ctx.fillRect(g.x+1,g.y-5+b,3,2)}continue}if(g.k==='chest'){const b=Math.sin(now/200)*2;view.ctx.fillStyle='rgba(245,184,61,.25)';fillWorldCircle(g.x,g.y,22);view.ctx.fillStyle='#6b4423';view.ctx.fillRect(g.x-13,g.y-8+b,26,17);view.ctx.fillStyle='#8a5a2e';view.ctx.fillRect(g.x-13,g.y-13+b,26,7);view.ctx.fillStyle='#f5b83d';view.ctx.fillRect(g.x-13,g.y-7+b,26,2.5);view.ctx.fillRect(g.x-2.5,g.y-9+b,5,7);continue}if(g.k==='heal'){view.ctx.fillStyle='rgba(229,72,77,.3)';fillWorldCircle(g.x,g.y,11);view.ctx.fillStyle='#e5484d';view.ctx.fillRect(g.x-7,g.y-2.5,14,5);view.ctx.fillRect(g.x-2.5,g.y-7,5,14);continue}if(g.k==='xp'){const big=g.v>=4;view.ctx.fillStyle=big?'#b08cff':'#5ad1ff';view.ctx.save();view.ctx.translate(g.x,g.y+Math.sin(now/200+g.x)*1.5);view.ctx.rotate(Math.PI/4);const s=big?6:4.2;view.ctx.fillRect(-s,-s,s*2,s*2);view.ctx.fillStyle='rgba(255,255,255,.6)';view.ctx.fillRect(-s,-s,s,s*.7);view.ctx.restore()}else{view.ctx.fillStyle='#a8701a';fillWorldCircle(g.x,g.y+1.5,5.5);view.ctx.fillStyle='#f5b83d';fillWorldCircle(g.x,g.y,5.5);view.ctx.fillStyle='#ffe08a';fillWorldCircle(g.x-1.5,g.y-1.5,2)}}
 {const m=currentRun.levelMap.rooms[currentRun.levelMap.cur],c=currentRun.levelMap.cors[currentRun.levelMap.cur];if(!currentRun.isExploration&&currentRun.player&&m&&m.done&&c&&c.open&&!currentRun.exitPortal){const tx=c.x+c.w/2,ty=c.y+c.h/2,dx=tx-currentRun.player.x,dy=ty-currentRun.player.y;if(Math.hypot(dx,dy)>90){const a=Math.atan2(dy,dx);view.ctx.save();view.ctx.translate(currentRun.player.x+Math.cos(a)*48,currentRun.player.y+Math.sin(a)*48);view.ctx.rotate(a);view.ctx.fillStyle='#f5b83d';view.ctx.beginPath();view.ctx.moveTo(12,0);view.ctx.lineTo(-6,-8);view.ctx.lineTo(-6,8);view.ctx.closePath();view.ctx.fill();view.ctx.restore()}}}
 if(currentRun.exitPortal){const q=currentRun.exitPortal,k=Math.min(1,q.t*2);view.ctx.save();view.ctx.translate(q.x,q.y);view.ctx.scale(k,k*.55);for(let i=0;i<3;i++){view.ctx.strokeStyle=['#5ad1ff','#b08cff','#e6f7ff'][i];view.ctx.lineWidth=6-i*1.5;view.ctx.beginPath();view.ctx.arc(0,0,34-i*9,now/300*(i%2?-1:1),now/300*(i%2?-1:1)+4.6);view.ctx.stroke()}view.ctx.fillStyle='rgba(90,209,255,.25)';fillWorldCircle(0,0,34);view.ctx.restore();
  if(currentRun.player){const dx=q.x-currentRun.player.x,dy=q.y-currentRun.player.y,d=Math.hypot(dx,dy);if(d>90){const a=Math.atan2(dy,dx);view.ctx.save();view.ctx.translate(currentRun.player.x+Math.cos(a)*48,currentRun.player.y+Math.sin(a)*48);view.ctx.rotate(a);view.ctx.fillStyle='#5ad1ff';view.ctx.beginPath();view.ctx.moveTo(12,0);view.ctx.lineTo(-6,-8);view.ctx.lineTo(-6,8);view.ctx.closePath();view.ctx.fill();view.ctx.restore()}}}
 // entities
 for(const c of currentRun.corpses){c.t-=1/60;if(c.t<=0)continue;const e=c.e,k=c.t/.4;view.ctx.save();view.ctx.globalAlpha=k;view.ctx.translate(e.x,e.y);view.ctx.scale(1+(1-k)*.4,k);view.ctx.translate(-e.x,-e.y);const f0=e.flash;e.flash=0;try{spriteSheetState.drawWhiteFlash=true;drawEnemy(e)}finally{spriteSheetState.drawWhiteFlash=false;e.flash=f0}view.ctx.restore()}currentRun.corpses=currentRun.corpses.filter(c=>c.t>0);
 const ents=currentRun.enemies.filter(e=>inV(e.x,e.y,60));if(currentRun.player)ents.push(currentRun.player);for(const m of currentRun.minions)ents.push(m);if(currentRun.isExploration&&currentRun.levelMap.props){for(const o of currentRun.levelMap.props)if(inV(o.x,o.y,120))ents.push({pr:o,y:o.y});for(const c of currentRun.levelMap.camps)if(inV(c.x,c.y,60))ents.push({cp:c,y:c.y})}if(currentRun.levelMap.open){for(const t of currentRun.levelMap.trees)if(inV(t.x,t.y,110))ents.push({tr:t,y:t.y});for(const t of currentRun.levelMap.totems)if(inV(t.x,t.y,80))ents.push({tm:t,y:t.y});if(currentRun.levelMap.hunter&&inV(currentRun.levelMap.hunter.x,currentRun.levelMap.hunter.y,80))ents.push({hu:currentRun.levelMap.hunter,y:currentRun.levelMap.hunter.y});for(const o of currentRun.levelMap.ruins||[])if(inV(o.x,o.y,200))ents.push({ru:o,y:o.y});for(const o of currentRun.levelMap.logs||[])if(inV(o.x,o.y,60))ents.push({lg:o,y:o.y})}ents.sort((a,b)=>a.y-b.y);
 for(const e of ents){if(e.ru){drawRuinColumns(e.ru);continue}if(e.lg){drawFallenLog(e.lg);continue}if(e.tr||e.tm||e.hu){drawOpenWorldEntity(e,now);continue}if(e.pr){drawPropSprite(e.pr.n,e.pr.x,e.pr.y,e.pr.s);continue}if(e.cp){const c=e.cp,free=!c.open&&!currentRun.enemies.some(o=>!o.dead&&o.pack===c.pk);if(free||!c.open){view.ctx.fillStyle=free?`rgba(245,184,61,${.25+Math.sin(now/200)*.12})`:'rgba(245,184,61,.12)';view.ctx.beginPath();view.ctx.ellipse(c.x,c.y-4,30,14,0,0,TAU);view.ctx.fill()}drawPropSprite(c.open?'chesto':'chest',c.x,c.y,1.5);continue}if(e.mn){view.ctx.save();view.ctx.translate(e.x,e.y);view.ctx.fillStyle='rgba(155,224,122,.35)';view.ctx.beginPath();view.ctx.ellipse(0,e.r*.9,e.r*1.1,e.r*.4,0,0,TAU);view.ctx.fill();if(e.t<2)view.ctx.globalAlpha=.5;if(!drawLpcSprite('minion',(e.f||1)<0?1:3,false,1+((clock.time*10+e.id)|0)%8,.85)){view.ctx.scale(e.f||1,1);drawSkeleton(e,false)}view.ctx.restore();continue}if(e===currentRun.player){for(const g of currentRun.dashGhosts){g.t-=.016;if(g.t<=0)continue;view.ctx.save();view.ctx.translate(g.x,g.y);view.ctx.globalAlpha=g.t*1.6;view.ctx.globalCompositeOperation='lighter';drawHero(currentRun.player.cls,g.d,false,1,1.05);view.ctx.restore()}currentRun.dashGhosts=currentRun.dashGhosts.filter(g=>g.t>0);view.ctx.save();view.ctx.translate(currentRun.player.x,currentRun.player.y);if(currentRun.player.skInv>0)view.ctx.globalAlpha=.32;if(currentRun.player.hurtK>0){currentRun.player.hurtK-=.016;const k=currentRun.player.hurtK/.18;view.ctx.scale(1+k*.12,1-k*.1);view.ctx.rotate((Math.random()-.5)*k*.2)}if(currentRun.player.hurt>0&&Math.floor(currentRun.player.hurt*30)%2)view.ctx.globalAlpha=.55;{const atk=(currentRun.player.atkT||0)>0,a=atk?currentRun.player.lookA:currentRun.player.fa,dir=(currentRun.player.moving||atk)?dirOfA(a):(currentRun.player.ldir!=null?currentRun.player.ldir:2);currentRun.player.ldir=dir;view.ctx.fillStyle='rgba(0,0,0,.3)';view.ctx.beginPath();view.ctx.ellipse(0,0,11,4.5,0,0,TAU);view.ctx.fill();if(!drawHero(currentRun.player.cls,dir,atk,atk?1-currentRun.player.atkT/.45:(currentRun.player.moving?1+((clock.time*11)|0)%8:0),1.05))(heroDrawers[currentRun.player.cls]||drawMage)(currentRun.player.face,currentRun.player.moving,clock.time);if(currentRun.player.hurt>.12){view.ctx.globalAlpha=1;drawWorldGlow(0,-22,40,'255,60,60',(currentRun.player.hurt-.12)*2.5)}}view.ctx.restore()}else drawEnemy(e)}
 if(currentRun.player){
  for(const k in ORBITING_ABILITIES){if(!currentRun.player.ab[k])continue;const n=orbitingProjectileCount(k);for(let i=0;i<n;i++){const[ox,oy,a]=orbitingProjectilePosition(k,i,n);if(k==='orbes'){drawWorldGlow(ox,oy,24,'170,120,255',.9);if(!drawEffectFrame('ballp',((clock.time*12+i)|0)%4,ox,oy,1.7,a+Math.PI)){view.ctx.fillStyle='#c9a7ff';fillWorldCircle(ox,oy,7)}drawWorldGlow(ox,oy,8,'255,255,255',.6)}else{view.ctx.save();view.ctx.translate(ox,oy);view.ctx.rotate(a+(ORBITING_ABILITIES[k].s>0?Math.PI/2:-Math.PI/2));const fl=Math.sin(clock.time*18+i)*4;if(k==='falcao'){drawWorldGlow(0,0,18,'255,210,120',.35);view.ctx.fillStyle='#7a5230';view.ctx.beginPath();view.ctx.moveTo(0,-6);view.ctx.lineTo(-14,2+fl);view.ctx.lineTo(0,3);view.ctx.lineTo(14,2+fl);view.ctx.closePath();view.ctx.fill();view.ctx.fillStyle='#e8d6b0';fillWorldCircle(0,-6,3.5);view.ctx.fillStyle='#f5b83d';view.ctx.fillRect(-1,-11,2,3)}else{view.ctx.fillStyle='rgba(255,243,160,.35)';fillWorldCircle(0,0,15);view.ctx.fillStyle='#fff';view.ctx.beginPath();view.ctx.moveTo(-3,0);view.ctx.lineTo(-13,-6+fl);view.ctx.lineTo(-9,4);view.ctx.closePath();view.ctx.fill();view.ctx.beginPath();view.ctx.moveTo(3,0);view.ctx.lineTo(13,-6+fl);view.ctx.lineTo(9,4);view.ctx.closePath();view.ctx.fill();view.ctx.fillStyle='#efe9dc';view.ctx.fillRect(-3,-3,6,9);view.ctx.fillStyle='#f1c9a0';fillWorldCircle(0,-6,3);view.ctx.strokeStyle='#f5b83d';view.ctx.lineWidth=1.5;view.ctx.beginPath();view.ctx.ellipse(0,-11,4,1.5,0,0,TAU);view.ctx.stroke()}view.ctx.restore()}}}
  if(currentRun.player.ab.aura){const Rr=(90+10*currentRun.player.ab.aura)*currentRun.player.area*(currentRun.player.evo.aura?1.5:1);view.ctx.save();view.ctx.translate(currentRun.player.x,currentRun.player.y);view.ctx.scale(1,.5);const gr=view.ctx.createRadialGradient(0,0,Rr*.3,0,0,Rr);gr.addColorStop(0,'rgba(255,220,120,0)');gr.addColorStop(.85,`rgba(255,220,120,${.18+Math.sin(now/300)*.06})`);gr.addColorStop(1,'rgba(255,220,120,0)');view.ctx.fillStyle=gr;view.ctx.beginPath();view.ctx.arc(0,0,Rr,0,TAU);view.ctx.fill();view.ctx.globalCompositeOperation='lighter';view.ctx.rotate(clock.time*.6);view.ctx.strokeStyle='rgba(255,230,150,.55)';view.ctx.lineWidth=3;view.ctx.beginPath();view.ctx.arc(0,0,Rr*.92,0,TAU);view.ctx.stroke();view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.arc(0,0,Rr*.78,0,TAU);view.ctx.stroke();for(let i=0;i<8;i++){const an=i/8*TAU;view.ctx.save();view.ctx.rotate(an);view.ctx.translate(Rr*.85,0);view.ctx.rotate(clock.time*2);view.ctx.strokeRect(-4,-4,8,8);view.ctx.restore()}view.ctx.restore();drawSparkles(currentRun.player.x,currentRun.player.y,Rr*.9,'255,220,120',6,1)}
  if(currentRun.player.shield>0){const cy=currentRun.player.y-24,gr=view.ctx.createRadialGradient(currentRun.player.x-8,cy-10,4,currentRun.player.x,cy,34);gr.addColorStop(0,'rgba(220,245,255,.45)');gr.addColorStop(.7,'rgba(125,200,255,.12)');gr.addColorStop(1,'rgba(125,200,255,.5)');view.ctx.fillStyle=gr;view.ctx.beginPath();view.ctx.arc(currentRun.player.x,cy,34,0,TAU);view.ctx.fill();view.ctx.save();view.ctx.globalCompositeOperation='lighter';view.ctx.strokeStyle=`rgba(160,220,255,${.6+Math.sin(clock.time*5)*.2})`;view.ctx.lineWidth=2.5;view.ctx.beginPath();view.ctx.arc(currentRun.player.x,cy,34,0,TAU);view.ctx.stroke();view.ctx.lineWidth=1.2;for(let i=0;i<6;i++){const an=i/6*TAU+clock.time;view.ctx.beginPath();view.ctx.arc(currentRun.player.x+Math.cos(an)*18,cy+Math.sin(an)*18,10,0,TAU);view.ctx.stroke()}view.ctx.restore()}
  if(currentRun.player.spin>0){const Rr=(85+8*currentRun.player.ab.redemoinho)*currentRun.player.area;view.ctx.save();view.ctx.globalCompositeOperation='lighter';for(let i=0;i<3;i++){view.ctx.strokeStyle=`rgba(200,230,255,${.35-i*.1})`;view.ctx.lineWidth=10-i*3;view.ctx.beginPath();view.ctx.arc(currentRun.player.x,currentRun.player.y-10,Rr*(.55+i*.15),clock.time*14+i,clock.time*14+i+4);view.ctx.stroke()}view.ctx.restore();drawEffectFrame('circslash',((clock.time*14)|0)%4,currentRun.player.x,currentRun.player.y-10,Rr/14,clock.time*10,.8);for(let i=0;i<3;i++){const a=clock.time*14+i*TAU/3;view.ctx.save();view.ctx.translate(currentRun.player.x,currentRun.player.y);view.ctx.rotate(a);view.ctx.fillStyle='#e6edf3';view.ctx.fillRect(14,-2,Rr-14,4);view.ctx.fillStyle='#f5b83d';view.ctx.fillRect(12,-5,3,10);view.ctx.restore()}}}
 for(const o of currentRun.projectiles){view.ctx.save();view.ctx.translate(o.x,o.y);
  if(o.k==='mis'){drawWorldGlow(0,0,26,'150,100,255',.9);const g2=view.ctx.createRadialGradient(0,0,0,0,0,9);g2.addColorStop(0,'#ffffff');g2.addColorStop(.45,'#d9c4ff');g2.addColorStop(1,'rgba(140,90,255,0)');view.ctx.fillStyle=g2;view.ctx.beginPath();view.ctx.arc(0,0,9,0,TAU);view.ctx.fill();view.ctx.strokeStyle='rgba(220,200,255,.8)';view.ctx.lineWidth=1.5;for(let j=0;j<2;j++){view.ctx.beginPath();view.ctx.arc(0,0,11,clock.time*9+j*Math.PI,clock.time*9+j*Math.PI+1.4);view.ctx.stroke()}if(randomUnit()<.8)currentRun.impactEffects.push({k:'tr',x:o.x+(randomUnit()-.5)*6,y:o.y+(randomUnit()-.5)*6,r:3.5,t:.35,m:.35,c:randomUnit()<.5?'#b48cff':'#7a5cff'})}
  else if(o.k==='bone'){drawWorldGlow(0,0,18,'125,255,106',.6);view.ctx.rotate(o.a);view.ctx.fillStyle='#e9e3cf';view.ctx.fillRect(-12,-2,22,4);view.ctx.beginPath();view.ctx.moveTo(14,0);view.ctx.lineTo(8,-4);view.ctx.lineTo(8,4);view.ctx.fill();fillWorldCircle(-12,-2.5,2.5);fillWorldCircle(-12,2.5,2.5)}
  else if(o.k==='knife'&&loadedImages.fx_kunai){view.ctx.rotate(o.a);drawEffectFrame('kunai',0,0,0,2.2,0)}else if(o.k==='knife'){view.ctx.rotate(o.a);view.ctx.fillStyle='#d9e0e8';view.ctx.beginPath();view.ctx.moveTo(9,0);view.ctx.lineTo(-3,-2.5);view.ctx.lineTo(-3,2.5);view.ctx.closePath();view.ctx.fill();view.ctx.fillStyle='#3a3d5c';view.ctx.fillRect(-8,-1.5,5,3)}
  else if(o.k==='arrow'||o.k==='big'){const s=o.k==='big'?2:1;view.ctx.rotate(o.a);view.ctx.save();view.ctx.globalCompositeOperation='lighter';const tg=view.ctx.createLinearGradient(-40*s,0,0,0);tg.addColorStop(0,'rgba(255,240,200,0)');tg.addColorStop(1,s>1?'rgba(255,230,140,.7)':'rgba(255,240,200,.45)');view.ctx.fillStyle=tg;view.ctx.fillRect(-40*s,-2*s,40*s,4*s);view.ctx.restore();view.ctx.scale(s,s);if(s>1){view.ctx.fillStyle='rgba(255,243,160,.35)';view.ctx.beginPath();view.ctx.ellipse(0,0,16,6,0,0,TAU);view.ctx.fill()}view.ctx.strokeStyle='#8a5a2e';view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.moveTo(-11,0);view.ctx.lineTo(7,0);view.ctx.stroke();view.ctx.fillStyle='#e6edf3';view.ctx.beginPath();view.ctx.moveTo(11,0);view.ctx.lineTo(5,-3.5);view.ctx.lineTo(5,3.5);view.ctx.fill();view.ctx.fillStyle='#c2364a';view.ctx.fillRect(-12,-3,4,2);view.ctx.fillRect(-12,1,4,2)}
  else if(o.k==='holy'){drawWorldGlow(0,0,22,'255,230,120',.85);drawWorldGlow(-o.vx*.04,-o.vy*.04,12,'255,230,120',.5);if(!drawEffectFrame('bally',(clock.time*12)|0,0,0,1.6,Math.atan2(o.vy,o.vx)+Math.PI/2)){view.ctx.fillStyle='#fff3a0';fillWorldCircle(0,0,6)}}
  else if(o.k==='fire'&&o.look==='arrow'){drawWorldGlow(Math.cos(o.a)*7,Math.sin(o.a)*7,18,'255,120,30',.8);view.ctx.rotate(o.a);view.ctx.strokeStyle='#8a5a2e';view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.moveTo(-11,0);view.ctx.lineTo(5,0);view.ctx.stroke();view.ctx.fillStyle='rgba(255,123,42,.4)';fillWorldCircle(7,0,8);view.ctx.fillStyle='#ff7b2a';fillWorldCircle(7,0,4.5)}
  else if(o.k==='fire'){drawWorldGlow(0,0,30,'255,120,30',.85);drawWorldGlow(-o.vx*.05,-o.vy*.05,16,'255,90,20',.5);if(!drawEffectFrame('fire',(clock.time*12)|0,0,0,2.3,Math.atan2(o.vy,o.vx)+Math.PI/2)){view.ctx.fillStyle='#ff7b2a';fillWorldCircle(0,0,9)}}
  else if(o.k==='wave'){view.ctx.rotate(o.a);view.ctx.globalAlpha=Math.min(1,o.life*3);drawEffectFrame('slashc',(o.age*10|0)%4,0,0,(o.r+8)/12,0);view.ctx.strokeStyle='#d8f3ff';view.ctx.lineWidth=5;view.ctx.beginPath();view.ctx.arc(-10,0,o.r+8,-1.1,1.1);view.ctx.stroke();view.ctx.strokeStyle='rgba(90,209,255,.5)';view.ctx.lineWidth=10;view.ctx.beginPath();view.ctx.arc(-16,0,o.r+8,-1,1);view.ctx.stroke()}
  else if(o.k==='axe'&&o.look==='shur'&&loadedImages.fx_bigshuri){drawEffectFrame('bigshuri',(o.age*12|0)%2,0,0,o.r/11,o.age*20)}else if(o.k==='axe'&&o.look==='shur'){view.ctx.rotate(o.age*20);const s=o.r/12;view.ctx.scale(s,s);view.ctx.fillStyle='#c9d2db';for(let i=0;i<4;i++){view.ctx.rotate(Math.PI/2);view.ctx.beginPath();view.ctx.moveTo(0,-3);view.ctx.lineTo(13,0);view.ctx.lineTo(0,3);view.ctx.fill()}view.ctx.fillStyle='#24263a';fillWorldCircle(0,0,3)}
  else if(o.k==='axe'){view.ctx.save();view.ctx.globalCompositeOperation='lighter';view.ctx.strokeStyle='rgba(220,235,255,.35)';view.ctx.lineWidth=6;view.ctx.beginPath();view.ctx.arc(0,0,o.r*1.1,o.age*18,o.age*18+2.2);view.ctx.stroke();view.ctx.restore();view.ctx.rotate(o.age*18);const s=o.r/13;view.ctx.scale(s,s);view.ctx.fillStyle='#6b4423';view.ctx.fillRect(-2,-12,4,24);view.ctx.fillStyle='#c9d2db';view.ctx.beginPath();view.ctx.moveTo(2,-12);view.ctx.quadraticCurveTo(14,-8,12,2);view.ctx.lineTo(2,-2);view.ctx.closePath();view.ctx.fill()}
  view.ctx.restore()}
 for(const o of currentRun.enemyProjectiles){if(o.k==='arrow'){view.ctx.save();view.ctx.translate(o.x,o.y);view.ctx.rotate(Math.atan2(o.vy,o.vx));view.ctx.strokeStyle='#c9a77a';view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.moveTo(-10,0);view.ctx.lineTo(6,0);view.ctx.stroke();view.ctx.fillStyle='#ddd';view.ctx.beginPath();view.ctx.moveTo(9,0);view.ctx.lineTo(4,-3);view.ctx.lineTo(4,3);view.ctx.fill();view.ctx.restore()}else if(o.k==='shard'||o.k==='rock'){drawEffectFrame('rockp',(clock.time*10+o.x)|0,o.x,o.y,o.k==='rock'?2.4:1.4,clock.time*8)}else if(o.k==='fire'){view.ctx.fillStyle='rgba(255,140,50,.3)';fillWorldCircle(o.x,o.y,13);drawEffectFrame('fire',(clock.time*12)|0,o.x,o.y,2,Math.atan2(o.vy,o.vx)+Math.PI/2)}else if(o.k==='seed'){drawEffectFrame('plantspike',(clock.time*10)|0,o.x,o.y,1.6,Math.atan2(o.vy,o.vx))}else if(o.k==='orb'||o.k==='skull'){view.ctx.fillStyle=o.k==='orb'?'rgba(190,110,255,.3)':'rgba(125,255,106,.28)';fillWorldCircle(o.x,o.y,13);drawEffectFrame(o.k==='orb'?'ballp':'ballg',(clock.time*12)|0,o.x,o.y,1.7,Math.atan2(o.vy,o.vx)+Math.PI/2)}else{const PC={orb:['rgba(190,110,255,.35)','#c27dff'],fire:['rgba(255,140,50,.35)','#ff8a2a'],seed:['rgba(150,230,90,.35)','#8fdc4a']}[o.k]||['rgba(125,255,106,.3)','#7dff6a'];view.ctx.fillStyle=PC[0];fillWorldCircle(o.x,o.y,12);view.ctx.fillStyle=PC[1];fillWorldCircle(o.x,o.y,7);view.ctx.fillStyle='#eaffe4';fillWorldCircle(o.x,o.y,3)}}
 for(const b of currentRun.boulders){const el=b.m-b.t;if(el<b.d)continue;const u=Math.min(1,(el-b.d)/(b.m-b.d)),x=b.x0+(b.x1-b.x0)*u,y=b.y0+(b.y1-b.y0)*u,h=Math.sin(u*Math.PI)*190;view.ctx.fillStyle=`rgba(0,0,0,${.15+u*.2})`;view.ctx.beginPath();view.ctx.ellipse(x,y,14+u*10,6+u*4,0,0,TAU);view.ctx.fill();drawEffectFrame('rockp',(clock.time*8)|0,x,y-h,3.4,clock.time*7)}
 drawImpactEffects();for(const f of currentRun.effects){const k=f.t/f.m;
  if(f.k==='spr'){drawEffectFrame(f.n,(1-k)*FXN[f.n],f.x,f.y,f.s,f.a);continue}
  if(f.k==='slash'){view.ctx.save();view.ctx.globalCompositeOperation='lighter';view.ctx.globalAlpha=k;view.ctx.strokeStyle='#fff';view.ctx.lineWidth=9*k+2;view.ctx.lineCap='round';view.ctx.beginPath();view.ctx.arc(f.x,f.y,f.R*.8,f.a-f.arc/2*(1.4-k*.4),f.a+f.arc/2*(1.4-k*.4));view.ctx.stroke();view.ctx.strokeStyle='rgba(245,184,61,.6)';view.ctx.lineWidth=4;view.ctx.beginPath();view.ctx.arc(f.x,f.y,f.R*.55,f.a-f.arc/2,f.a+f.arc/2);view.ctx.stroke();view.ctx.restore();if(f.arc>=6)drawEffectFrame('circslash',(1-k)*4,f.x,f.y,f.R/13,f.a);else drawEffectFrame('slashc',(1-k)*4,f.x+Math.cos(f.a)*f.R*.35,f.y+Math.sin(f.a)*f.R*.35,f.R/17,f.a)}
  else if(f.k==='ring'){view.ctx.save();const r=f.R*(1.15-k*.5);view.ctx.translate(f.x,f.y);view.ctx.scale(1,.6);if(f.fill){const gr=view.ctx.createRadialGradient(0,0,r*.2,0,0,r);gr.addColorStop(0,f.c+'00');gr.addColorStop(.8,f.c+'55');gr.addColorStop(1,f.c+'00');view.ctx.globalAlpha=k;view.ctx.fillStyle=gr;view.ctx.beginPath();view.ctx.arc(0,0,r,0,TAU);view.ctx.fill()}view.ctx.globalCompositeOperation='lighter';view.ctx.globalAlpha=k;view.ctx.strokeStyle=f.c;view.ctx.lineWidth=8*k+2;view.ctx.beginPath();view.ctx.arc(0,0,r,0,TAU);view.ctx.stroke();view.ctx.strokeStyle='#fff';view.ctx.globalAlpha=k*.7;view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.arc(0,0,r,0,TAU);view.ctx.stroke();view.ctx.restore()}
  else if(f.k==='beam'){drawWorldGlow(f.x2,f.y2,22,'150,255,120',k);view.ctx.save();view.ctx.globalCompositeOperation='lighter';view.ctx.globalAlpha=k;view.ctx.strokeStyle='#9be07a';view.ctx.lineWidth=7;view.ctx.shadowColor='#9be07a';view.ctx.shadowBlur=14;view.ctx.beginPath();view.ctx.moveTo(f.x,f.y);for(let s2=1;s2<=5;s2++){const u=s2/5;view.ctx.lineTo(f.x+(f.x2-f.x)*u+(s2<5?(randomUnit()-.5)*10:0),f.y+(f.y2-f.y)*u+(s2<5?(randomUnit()-.5)*10:0))}view.ctx.stroke();view.ctx.restore()}
  else if(f.k==='bolt'){for(const q of f.pts)drawWorldGlow(q[0],q[1],26,'120,200,255',k);view.ctx.save();view.ctx.globalCompositeOperation='lighter';view.ctx.globalAlpha=k;view.ctx.strokeStyle='#e6faff';view.ctx.lineWidth=3.5;view.ctx.shadowColor='#5ad1ff';view.ctx.shadowBlur=16;view.ctx.beginPath();f.pts.forEach((q,i)=>{if(!i){view.ctx.moveTo(q[0],q[1]);return}const pr=f.pts[i-1];for(let s=1;s<=4;s++){const u=s/4;view.ctx.lineTo(pr[0]+(q[0]-pr[0])*u+(s<4?(randomUnit()-.5)*14:0),pr[1]+(q[1]-pr[1])*u+(s<4?(randomUnit()-.5)*14:0))}});view.ctx.stroke();view.ctx.restore()}}
 for(const e of currentRun.enemies){if(e.dead||!(e.wu>0)||!inV(e.x,e.y,80))continue;const tot=e.elite?.62:.48,k=1-e.wu/tot,R2=e.r+currentRun.player.r+30;view.ctx.save();view.ctx.translate(e.x,e.y);view.ctx.rotate(e.wa);view.ctx.globalAlpha=.22+.25*k;view.ctx.fillStyle='#ff3a2a';view.ctx.beginPath();view.ctx.moveTo(0,0);view.ctx.arc(0,0,R2,-1.1,1.1);view.ctx.closePath();view.ctx.fill();view.ctx.globalAlpha=.75;view.ctx.fillStyle='#ff6a4a';view.ctx.beginPath();view.ctx.moveTo(0,0);view.ctx.arc(0,0,R2*k,-1.1,1.1);view.ctx.closePath();view.ctx.fill();view.ctx.restore();view.ctx.save();view.ctx.font="900 18px 'Fredoka',sans-serif";view.ctx.textAlign='center';view.ctx.lineWidth=4;view.ctx.strokeStyle='#000';view.ctx.fillStyle='#ffdd44';view.ctx.strokeText('!',e.x,e.y-(e.hgt||e.r*2.4)-10);view.ctx.fillText('!',e.x,e.y-(e.hgt||e.r*2.4)-10);view.ctx.restore()}
 if(currentRun.isExploration&&currentRun.player){view.ctx.textAlign='center';view.ctx.font="11px 'Fredoka',sans-serif";view.ctx.lineWidth=3;view.ctx.strokeStyle='#000';const LBS=new Set(currentRun.enemies.filter(e=>!e.dead&&!e.boss&&Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)<430).sort((a,b)=>Math.hypot(a.x-currentRun.player.x,a.y-currentRun.player.y)-Math.hypot(b.x-currentRun.player.x,b.y-currentRun.player.y)).slice(0,1));for(const e of currentRun.enemies){if(e.dead||e.boss||!inV(e.x,e.y,40)||Math.hypot(e.x-currentRun.player.x,e.y-currentRun.player.y)>430)continue;if(!LBS.has(e)&&!e.elite)continue;const shl=displayedEnemyLevel(e),dl=shl-currentRun.player.lvl,t=(e.elite?'★ ':'')+(ENEMY_NAMES[e.type]||'')+' · Nv '+shl,y=e.y-(e.hgt||e.r*2.4)-(e.elite?20:6);view.ctx.strokeText(t,e.x,y);view.ctx.fillStyle=dl>=3?'#ff5a4a':dl>=0?'#ffd23f':'#e8e0d0';view.ctx.fillText(t,e.x,y)}}
 if(currentRun.isExploration){const fog=(x,y,w,h,a,sd)=>{if(a<=0||!inV(x+w/2,y+h/2,Math.max(w,h)))return;view.ctx.globalAlpha=a*.9;view.ctx.fillStyle='#2c3040';view.ctx.fillRect(x,y,w,h);const F=70;let g=view.ctx.createLinearGradient(x-F,0,x,0);g.addColorStop(0,'rgba(44,48,64,0)');g.addColorStop(1,'#2c3040');view.ctx.fillStyle=g;view.ctx.fillRect(x-F,y,F,h);g=view.ctx.createLinearGradient(x+w,0,x+w+F,0);g.addColorStop(0,'#2c3040');g.addColorStop(1,'rgba(44,48,64,0)');view.ctx.fillStyle=g;view.ctx.fillRect(x+w,y,F,h);g=view.ctx.createLinearGradient(0,y-F,0,y);g.addColorStop(0,'rgba(44,48,64,0)');g.addColorStop(1,'#2c3040');view.ctx.fillStyle=g;view.ctx.fillRect(x,y-F,w,F);g=view.ctx.createLinearGradient(0,y+h,0,y+h+F);g.addColorStop(0,'#2c3040');g.addColorStop(1,'rgba(44,48,64,0)');view.ctx.fillStyle=g;view.ctx.fillRect(x,y+h,w,F);
   view.ctx.globalAlpha=a;for(let i=0;i<7;i++){const q=now/4000+i*1.7+sd,px=x+w*(.5+.38*Math.sin(q+i)),py=y+h*(.5+.35*Math.cos(q*1.3+i*2)),rr=Math.max(90,Math.min(w,h)*.45);const rg=view.ctx.createRadialGradient(px,py,0,px,py,rr);rg.addColorStop(0,'rgba(190,200,220,.22)');rg.addColorStop(1,'rgba(190,200,220,0)');view.ctx.fillStyle=rg;view.ctx.fillRect(px-rr,py-rr,rr*2,rr*2)}view.ctx.globalAlpha=1};
  for(const m of currentRun.levelMap.rooms){if(m.fogA==null)m.fogA=m.seen?0:1;if(m.seen&&m.fogA>0)m.fogA=Math.max(0,m.fogA-.035);fog(m.x-30,m.y-75,m.w+60,m.h+100,m.fogA,m.id)}
  for(const c of currentRun.levelMap.cors){if(c.fogA==null)c.fogA=c.seen?0:1;if(c.seen&&c.fogA>0)c.fogA=Math.max(0,c.fogA-.05);if(c.fogA>0){view.ctx.globalAlpha=c.fogA*.9;view.ctx.fillStyle='#2c3040';view.ctx.fillRect(c.x+(c.hz?40:0),c.y+(c.hz?0:40),c.w-(c.hz?80:0),c.h-(c.hz?0:80));view.ctx.globalAlpha=1}}}
 for(const q of currentRun.particles){view.ctx.globalAlpha=Math.max(0,q.t/q.m);view.ctx.fillStyle=q.c;view.ctx.fillRect(q.x-q.s/2,q.y-q.s/2,q.s,q.s)}view.ctx.globalAlpha=1;
 view.ctx.textAlign='center';view.ctx.lineWidth=3;view.ctx.strokeStyle='#000';
 for(const n of currentRun.damageNumbers){if(n.m==null)n.m=n.t;const age=n.m-n.t,pop=1+.7*Math.max(0,1-age/.14);view.ctx.globalAlpha=Math.min(1,n.t*2.5);view.ctx.save();view.ctx.translate(n.x+(n.dx||0)*age*60,n.y);view.ctx.scale(pop,pop);view.ctx.font=`${n.pd?'22px':n.c?'21px':'15px'} 'Fredoka',sans-serif`;view.ctx.lineWidth=n.pd?5:3;view.ctx.strokeStyle=n.pd?'#3a0006':'#000';view.ctx.strokeText(n.v,0,0);view.ctx.fillStyle=n.pd?'#ff4a4a':n.h?'#7dff8a':n.c?'#ffd23f':'#fff';view.ctx.fillText(n.v,0,0);view.ctx.restore()}view.ctx.globalAlpha=1;
 // screen space
 view.ctx.setTransform(view.pixelRatio,0,0,view.pixelRatio,0,0);
 if(currentRun.isExploration&&currentRun.player&&(session.screen==='play'||session.screen==='pause'||session.screen==='map')){let mx0=1e9,my0=1e9,mx1=-1e9,my1=-1e9;for(const m of currentRun.levelMap.rooms){mx0=Math.min(mx0,m.x);my0=Math.min(my0,m.y);mx1=Math.max(mx1,m.x+m.w);my1=Math.max(my1,m.y+m.h)}
  const big=session.screen==='map',MW=big?Math.min(view.width*.9,560):Math.min(150,view.width*.32),sc=MW/(mx1-mx0),MH=(my1-my0)*sc,ox=big?(view.width-MW)/2:view.width-MW-12,oy=big?Math.max(80,(view.height-MH)/2):Math.max(78,view.height*.11),tx=x=>ox+(x-mx0)*sc,ty=y=>oy+(y-my0)*sc;
  view.minimapBounds={x:ox-8,y:oy-8,w:MW+16,h:MH+16};
  if(big){view.ctx.fillStyle='rgba(0,0,0,.6)';view.ctx.fillRect(0,0,view.width,view.height)}
  view.ctx.fillStyle='rgba(20,14,10,.82)';view.ctx.strokeStyle='#8a6a3a';view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.roundRect(ox-8,oy-8,MW+16,MH+16,10);view.ctx.fill();view.ctx.stroke();
  for(const c of currentRun.levelMap.cors){if(!c.seen)continue;view.ctx.fillStyle=c.open?'#6b5a48':'#a83a3a';view.ctx.fillRect(tx(c.x),ty(c.y),c.w*sc,c.h*sc)}
  for(const m of currentRun.levelMap.rooms){view.ctx.fillStyle=m.seen?(m.id===currentRun.levelMap.cur&&isInsideRoom(m,currentRun.player.x,currentRun.player.y,0)?'#cdb48c':'#9a8a72'):'#2e2620';view.ctx.beginPath();view.ctx.roundRect(tx(m.x),ty(m.y),m.w*sc,m.h*sc,big?6:3);view.ctx.fill();if(!m.seen){view.ctx.fillStyle='#5a4a3a';view.ctx.font=`${big?22:11}px 'Fredoka',sans-serif`;view.ctx.textAlign='center';view.ctx.fillText('?',tx(m.x+m.w/2),ty(m.y+m.h/2)+(big?8:4))}
   const cx=tx(m.x+m.w/2),cy=ty(m.y+m.h/2),z=big?2:1;if(m.arena){view.ctx.fillStyle=m.done?'#7dff8a':'#e5484d';view.ctx.beginPath();view.ctx.arc(cx,cy,4*z,0,TAU);view.ctx.fill();view.ctx.strokeStyle='#000';view.ctx.lineWidth=1;view.ctx.stroke()}if(m.id===currentRun.levelMap.exit){view.ctx.fillStyle=currentRun.exitPortal?'#5ad1ff':currentRun.levelMap.guardDone?'#7dff8a':'#f5b83d';view.ctx.font=`${11*z}px sans-serif`;view.ctx.textAlign='center';view.ctx.fillText(currentRun.exitPortal?'◎':'☠',cx,cy+4*z)}}
  if(currentRun.levelMap.camps)for(const c of currentRun.levelMap.camps){const x=tx(c.x),y=ty(c.y),z=big?2.2:1.2;view.ctx.fillStyle=c.open?'#6a5a4a':'#f5b83d';view.ctx.strokeStyle='#000';view.ctx.lineWidth=1;view.ctx.fillRect(x-4*z,y-3*z,8*z,6*z);view.ctx.strokeRect(x-4*z,y-3*z,8*z,6*z);if(!c.open){view.ctx.fillStyle='#6b4423';view.ctx.fillRect(x-4*z,y-.5*z,8*z,1.2*z)}}
  if(currentRun.levelMap.open)drawMinimapObjectives(tx,ty,big);view.ctx.fillStyle='#fff';view.ctx.beginPath();view.ctx.arc(tx(currentRun.player.x),ty(currentRun.player.y),big?6:3.2,0,TAU);view.ctx.fill();view.ctx.strokeStyle='#000';view.ctx.lineWidth=1.5;view.ctx.stroke();
  if(big){view.ctx.fillStyle='#ffe9c2';view.ctx.font="16px 'Fredoka',sans-serif";view.ctx.textAlign='center';view.ctx.fillText(currentRun.levelMap.open?'Toque pra fechar · ■ baú  ◆ totem  + caçador  ☠ perigo  ⌂ saída':'Toque pra fechar · ■ baú  ● arena  ☠ guardião',view.width/2,oy+MH+34)}}
 if(!view.vignette){view.vignette=view.ctx.createRadialGradient(view.width/2,view.height/2,Math.min(view.width,view.height)*.3,view.width/2,view.height/2,Math.max(view.width,view.height)*.75);view.vignette.addColorStop(0,'rgba(0,0,0,0)');view.vignette.addColorStop(1,'rgba(0,0,0,.7)')}
 view.ctx.fillStyle=view.vignette;view.ctx.fillRect(0,0,view.width,view.height);
 if(currentRun.player&&currentRun.player.hurt>0){const vr=view.ctx.createRadialGradient(view.width/2,view.height/2,Math.min(view.width,view.height)*.32,view.width/2,view.height/2,Math.max(view.width,view.height)*.72);vr.addColorStop(0,'rgba(229,40,50,0)');vr.addColorStop(1,`rgba(229,40,50,${Math.min(.75,currentRun.player.hurt*2.4)})`);view.ctx.fillStyle=vr;view.ctx.fillRect(0,0,view.width,view.height)}
 if(currentRun.player&&currentRun.player.hp<currentRun.player.maxHp*.25&&session.screen==='play'){const vr=view.ctx.createRadialGradient(view.width/2,view.height/2,Math.min(view.width,view.height)*.35,view.width/2,view.height/2,Math.max(view.width,view.height)*.75);vr.addColorStop(0,'rgba(229,40,50,0)');vr.addColorStop(1,`rgba(229,40,50,${.25+Math.sin(now/180)*.15})`);view.ctx.fillStyle=vr;view.ctx.fillRect(0,0,view.width,view.height)}
 if(virtualJoystick.on&&session.screen==='play'){view.ctx.fillStyle='rgba(255,255,255,.1)';view.ctx.strokeStyle='rgba(255,255,255,.3)';view.ctx.lineWidth=2;view.ctx.beginPath();view.ctx.arc(virtualJoystick.ox,virtualJoystick.oy,50,0,TAU);view.ctx.fill();view.ctx.stroke();const dx=virtualJoystick.x-virtualJoystick.ox,dy=virtualJoystick.y-virtualJoystick.oy,d=Math.hypot(dx,dy),k=d>50?50/d:1;view.ctx.fillStyle='rgba(245,184,61,.75)';view.ctx.beginPath();view.ctx.arc(virtualJoystick.ox+dx*k,virtualJoystick.oy+dy*k,22,0,TAU);view.ctx.fill()}}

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

function portraits(t){try{drawDialogueStage(t)}catch(e){}try{animateCharacterSelect(t)}catch(e){}if(menuState.tab==='mapa'){try{drawTown(t)}catch(e){console.error(e)}}if(menuState.tab==='heroi'&&menuState.heroSubTab==='heroi'){const c=getElement('hero');{const cw=Math.min(1400,Math.round(c.clientWidth*2)),ch=Math.min(1400,Math.round(c.clientHeight*2));if(cw>0&&ch>0&&(c.width!==cw||c.height!==ch)){c.width=cw;c.height=ch}}const g=c.getContext('2d'),SC=Math.min(c.width,c.height)/520;let CX=c.width/2;{const rc=c.getBoundingClientRect(),rs=getElement('show').getBoundingClientRect();if(rc.width>0)CX=(rs.left+rs.width/2-rc.left)*(c.width/rc.width)}g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.setTransform(SC,0,0,SC,CX-240*SC,c.height-520*SC);const W2=480,H2=480;
  g.save();g.translate(240,250);for(let i=0;i<8;i++){g.rotate(TAU/8);const gr=g.createLinearGradient(0,0,0,-300);gr.addColorStop(0,'rgba(255,200,90,.12)');gr.addColorStop(1,'rgba(255,200,90,0)');g.fillStyle=gr;g.beginPath();g.moveTo(-18,0);g.lineTo(18,0);g.lineTo(60,-300);g.lineTo(-60,-300);g.fill()}g.restore();g.save();g.translate(240,250);g.rotate(t*.15);g.restore();
  const gr=g.createRadialGradient(240,462,10,240,462,200);gr.addColorStop(0,'rgba(245,184,61,.55)');gr.addColorStop(1,'rgba(245,184,61,0)');g.fillStyle=gr;g.fillRect(0,0,W2,H2);
  g.fillStyle='#0c0a2e';g.beginPath();g.ellipse(240,468,150,30,0,0,TAU);g.fill();g.fillStyle='#5b4bd6';g.beginPath();g.ellipse(240,462,140,24,0,0,TAU);g.fill();g.strokeStyle='rgba(245,184,61,.7)';g.lineWidth=3;g.beginPath();g.ellipse(240,462,140,24,0,0,TAU);g.stroke();
  for(let i=0;i<14;i++){const q=(t*.25+i*.17)%1,x=240+Math.sin(i*2.3+t*.6)*150,y=470-q*380;g.fillStyle=`rgba(255,220,130,${(1-q)*.7})`;g.fillRect(x,y,4,4)}
  if(!heroPreview.drag){heroPreview.turnTimer+=1/60;if(heroPreview.turnTimer>2.6){heroPreview.turnTimer=0;heroPreview.facing=[2,3,1,0][([2,3,1,0].indexOf(heroPreview.facing)+1)%4]}}
  g.setTransform(SC,0,0,SC,CX,c.height-58*SC+Math.sin(t*2)*3*SC);g.imageSmoothingEnabled=false;const old=view.ctx;view.ctx=g;if(!drawHero(session.heroClass,heroPreview.facing,false,heroPreview.drag?1+((t*9)|0)%8:0,7.2))heroDrawers[session.heroClass](1,false,t);view.ctx=old}
 for(const c of document.querySelectorAll('.cls canvas')){const fn=heroDrawers[c.parentNode.dataset.c],g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,96,96);g.setTransform(2.2,0,0,2.2,48,62);view.ctx=g;fn(1,false,t)}view.ctx=gameContext}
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

const simClock=createFixedStepController(1/60,0.05,(fixedDt)=>{
  if(session.screen==='play'){update(fixedDt);frameTimers.autosaveCountdown-=fixedDt;if(frameTimers.autosaveCountdown<=0&&session.screen==='play'){frameTimers.autosaveCountdown=2;getClassSave().loc='run';persistRun()}}
  else if(session.screen==='menu'&&session.heroClass&&session.save.chars&&session.save.chars.length&&!getElement('cc').classList.contains('on')){frameTimers.autosaveCountdown-=fixedDt;if(frameTimers.autosaveCountdown<=0){frameTimers.autosaveCountdown=3;const o=getClassSave();if(menuState.tab==='mapa'&&!hubLocation.room&&!hubLocation.zone){o.tpos=[townHero.x|0,townHero.y|0]}o.loc='town';persistSave()}}
});
function loop(ts){const dt=Math.min(.05,(ts-frameTimers.lastFrameTimestamp)/1000||0);frameTimers.lastFrameTimestamp=ts;
 try{simClock.step(dt);draw(ts);if(session.screen==='menu')portraits(ts/1000);frameTimers.hudRefreshCountdown-=dt;if(frameTimers.hudRefreshCountdown<=0){frameTimers.hudRefreshCountdown=.06;updateCombatHud()}}catch(err){console.error(err)}
 requestAnimationFrame(loop)}
requestAnimationFrame(loop);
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
