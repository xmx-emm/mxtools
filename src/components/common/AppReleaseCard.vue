<script setup lang="ts">
import {computed, onBeforeUnmount, ref} from 'vue';
import {useI18n} from 'vue-i18n';
import {parseReleaseNotes} from '@/utils/release_notes.ts';

const props = defineProps<{
  version: string;
  currentVersion?: string | null;
  date?: string | null;
  notes?: string | null;
}>();

const {t} = useI18n();
const lines = computed(() => parseReleaseNotes(props.notes));
const showUpgrade = computed(() => !!props.currentVersion && props.currentVersion !== props.version);
const digits = computed(() => props.version.replace(/^v/i, '').split(''));
const plain = (value: string) => `v${value.replace(/^v/i, '')}`;
/** Each click replays the entrance by remounting the copy. */
const replay = ref(0);
/** Twinkling stars around the version, as fractions of the stage half-width/height. */
const STARS = [[-0.92, -0.55, 1.6], [-0.7, 0.62, 1.2], [-0.48, -0.86, 1], [0.52, -0.8, 1.3],
  [0.78, 0.5, 1.1], [0.95, -0.3, 1.6], [-0.2, 0.92, 0.9], [0.3, 0.88, 1]];
/** Four-point sparkle with concave sides, drawn in a -10..10 box. */
const SPARKLE = 'M0-10C.9-3 3-.9 10 0 3 .9.9 3 0 10-.9 3-3 .9-10 0-3-.9-.9-3 0-10Z';

const hero = ref<HTMLElement | null>(null);
let frame = 0;
/** Feed the pointer position (-1..1 from the centre) to the parallax layers. */
function track(event: PointerEvent) {
  const el = hero.value;
  if (!el || frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const box = el.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 2 - 1;
    const y = ((event.clientY - box.top) / box.height) * 2 - 1;
    el.style.setProperty('--px', x.toFixed(3));
    el.style.setProperty('--py', y.toFixed(3));
    el.style.setProperty('--mx', `${event.clientX - box.left}px`);
    el.style.setProperty('--my', `${event.clientY - box.top}px`);
  });
}
function untrack() {
  cancelAnimationFrame(frame);
  frame = 0;
  for (const name of ['--px', '--py', '--mx', '--my']) hero.value?.style.removeProperty(name);
}
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<template>
  <div class="release-card">
    <div ref="hero" class="release-hero" @click="replay++" @pointermove="track" @pointerleave="untrack">
      <span class="release-spot" aria-hidden="true"/>
      <div class="release-stage" aria-hidden="true">
        <span class="release-glow"/>
        <svg class="release-orbits" viewBox="-200 -70 400 140">
          <g transform="rotate(-11.5)">
            <ellipse class="release-track" rx="170" ry="46"/>
            <ellipse class="release-comet release-comet--a" rx="170" ry="46" pathLength="100"/>
          </g>
          <g transform="rotate(15)">
            <ellipse class="release-track" rx="140" ry="34"/>
            <ellipse class="release-comet release-comet--b" rx="140" ry="34" pathLength="100"/>
          </g>
        </svg>
        <svg v-for="([x, y, size], i) in STARS" :key="i" class="release-star" viewBox="-10 -10 20 20"
          :style="{'--x': x, '--y': y, '--s': size, '--d': `${i * 0.74}s`}"><path :d="SPARKLE"/></svg>
      </div>
      <div :key="replay" class="release-copy">
        <p class="release-eyebrow">{{ t('updates.productName') }} · {{ t('updates.ready') }}</p>
        <p class="release-ver">
          <span class="visually-hidden">{{ t('updates.productName') }} {{ version }}</span>
          <span class="release-ver-v" aria-hidden="true">v</span>
          <span v-for="(char, i) in digits" :key="`${version}-${i}`" class="release-digit" aria-hidden="true"
            :style="{'--i': i, '--k': `${digits.length > 1 ? Math.round((i / (digits.length - 1)) * 100) : 100}%`}">{{ char }}</span>
        </p>
        <p v-if="showUpgrade" class="release-pill">
          {{ t('updates.current') }} <b>{{ plain(currentVersion!) }}</b>
          <span class="release-pill-arrow">→</span>
          {{ t('updates.latestTag') }} <b>{{ plain(version) }}</b>
        </p>
        <div class="release-chips">
          <span v-if="date" class="release-chip">{{ t('updates.released', {date}) }}</span>
          <span class="release-chip release-chip--ok">{{ t('updates.signed') }}</span>
        </div>
      </div>
    </div>
    <div v-if="$slots.default" class="release-actions"><slot/></div>
    <slot name="footer"/>
    <h3 class="release-notes-title">{{ t('updates.notesTitle') }}</h3>
    <div class="release-notes" tabindex="0" role="region" :aria-label="t('updates.notesTitle')">
      <div class="release-notes-head">
        <b>{{ plain(version) }}</b>
        <span v-if="date">{{ date }}</span>
        <em>{{ t('updates.newBadge') }}</em>
      </div>
      <ul v-if="lines.length">
        <li v-for="(line, index) in lines" :key="index">
          <span v-if="line.tag" :class="['release-tag', `release-tag--${line.tone}`]">{{ line.tag }}</span>
          <span class="release-text" :class="{'release-text--untagged': !line.tag}">{{ line.text }}</span>
        </li>
      </ul>
      <p v-else class="release-empty">{{ t('updates.noNotes') }}</p>
    </div>
  </div>
</template>

<style scoped>
.release-card {
  --release-ink: rgb(var(--v-theme-on-surface));
  --release-accent: rgb(var(--v-theme-primary));
  --release-raised: rgba(var(--v-theme-on-surface), 0.045);
  --release-edge: rgba(var(--v-theme-on-surface), 0.09);
  --release-ease: cubic-bezier(0.22, 1, 0.36, 1);
  display: grid; gap: 8px;
}
.release-hero {
  position: relative; display: grid; justify-items: center; align-content: start;
  height: 270px; padding-top: 26px; border-radius: 16px; overflow: hidden; isolation: isolate;
  background: var(--release-raised); cursor: pointer; user-select: none;
}
.release-copy { position: relative; z-index: 1; display: grid; justify-items: center; align-content: start; }
.release-copy > p, .release-chips { margin: 0; }

/* Stage: centred on the version digits. */
.release-stage { position: absolute; left: 50%; top: 118px; width: 0; height: 0; z-index: 0; pointer-events: none; }
.release-glow {
  position: absolute; left: -150px; top: -150px; width: 300px; height: 300px; border-radius: 50%;
  background: radial-gradient(circle, rgba(var(--v-theme-primary), 0.26) 0%, rgba(var(--v-theme-primary), 0.1) 32%, transparent 70%);
  animation: release-fade 0.8s var(--release-ease) 0.3s both, release-breathe 3.9s ease-in-out 1.1s infinite;
}
.release-orbits {
  position: absolute; left: -200px; top: -70px; width: 400px; height: 140px; overflow: visible;
  animation: release-fade 0.8s var(--release-ease) 0.3s both;
}
.release-track { fill: none; stroke: rgba(var(--v-theme-primary), 0.16); stroke-width: 1; }
.release-comet {
  fill: none; stroke: rgb(var(--v-theme-primary)); stroke-linecap: round;
  stroke-dasharray: 9 91; filter: drop-shadow(0 0 4px rgba(var(--v-theme-primary), 0.8));
}
.release-comet--a { stroke-width: 2.4; animation: release-comet 1.82s linear infinite; }
.release-comet--b { stroke-width: 2; opacity: 0.65; animation: release-comet 2.5s linear infinite reverse; }
.release-star {
  position: absolute; left: calc(var(--x) * 200px); top: calc(var(--y) * 70px);
  width: calc(var(--s) * 15px); height: calc(var(--s) * 15px); margin: calc(var(--s) * -7.5px);
  overflow: visible; fill: color-mix(in srgb, rgb(var(--v-theme-primary)) 55%, #fff);
  filter: drop-shadow(0 0 3px rgba(var(--v-theme-primary), 0.9));
  animation: release-twinkle 2.7s ease-in-out var(--d) infinite;
  /* Nearer (bigger) stars drift further with the pointer. */
  translate: calc(var(--px, 0) * var(--s) * -14px) calc(var(--py, 0) * var(--s) * -9px);
  transition: translate 0.6s var(--release-ease);
}

/* Pointer parallax: each layer drifts by its depth; the digits lean the other way. */
.release-glow, .release-orbits, .release-ver { transition: translate 0.6s var(--release-ease); }
.release-glow { translate: calc(var(--px, 0) * 10px) calc(var(--py, 0) * 8px); }
.release-orbits { translate: calc(var(--px, 0) * -8px) calc(var(--py, 0) * -5px); }
.release-ver { translate: calc(var(--px, 0) * 5px) calc(var(--py, 0) * 3px); }
.release-spot {
  position: absolute; inset: 0; z-index: 0; pointer-events: none; opacity: 0;
  background: radial-gradient(240px circle at var(--mx, 50%) var(--my, 50%), rgba(var(--v-theme-primary), 0.12), transparent 70%);
  transition: opacity 0.4s ease;
}
.release-hero:hover .release-spot { opacity: 1; }

/* Copy. */
.release-eyebrow {
  color: rgba(var(--v-theme-on-surface), 0.6); font-size: 12px; font-weight: 700; letter-spacing: 0.3em;
  text-transform: uppercase; animation: release-rise 0.45s var(--release-ease) 0.25s both;
}
.release-ver {
  display: flex; align-items: flex-start; height: 104px; margin-top: 12px !important; overflow: hidden;
  font-size: 76px; font-weight: 800; line-height: 104px; letter-spacing: -0.02em; font-variant-numeric: tabular-nums;
}
.release-ver-v {
  margin: 10px 4px 0 0; color: var(--release-accent); font-size: 34px; line-height: 64px;
  animation: release-fade 0.4s ease 0.3s both;
}
.release-digit {
  display: inline-block;
  color: color-mix(in srgb, var(--release-ink), rgb(var(--v-theme-primary)) var(--k));
  animation: release-roll 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) calc(0.35s + var(--i) * 0.09s) both;
}
.release-pill {
  display: inline-flex; align-items: center; gap: 4px; height: 30px; margin-top: 4px !important; padding: 0 16px;
  border-radius: 15px; background: rgba(var(--v-theme-on-surface), 0.06);
  color: rgba(var(--v-theme-on-surface), 0.6); font-size: 13px; white-space: nowrap;
  animation: release-rise 0.45s var(--release-ease) 1.05s both;
}
.release-pill b { color: var(--release-ink); font-weight: 700; font-variant-numeric: tabular-nums; }
.release-pill-arrow { margin: 0 8px; }
.release-chips {
  display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 12px !important; padding: 0 16px;
  animation: release-rise 0.45s var(--release-ease) 1.15s both;
}
.release-chip {
  display: inline-flex; align-items: center; height: 26px; padding: 0 11px; border-radius: 13px;
  background: rgba(var(--v-theme-on-surface), 0.06); color: rgba(var(--v-theme-on-surface), 0.6);
  font-size: 12px; font-weight: 500;
}
.release-chip--ok { background: rgba(var(--v-theme-primary), 0.14); color: var(--release-accent); }

/* What's new. */
.release-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.release-notes-title {
  margin: 6px 0 0; font-size: 15px; font-weight: 700;
  animation: release-rise 0.45s var(--release-ease) 1.3s both;
}
.release-notes {
  min-width: 0; padding: 12px 16px 14px; border-radius: 12px;
  background: var(--release-raised); box-shadow: inset 0 0 0 1px var(--release-edge);
  max-height: min(42vh, 320px); overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable;
  animation: release-rise 0.45s var(--release-ease) 1.3s both;
}
.release-notes-head { display: flex; align-items: center; gap: 10px; min-height: 20px; margin-bottom: 8px; }
.release-notes-head b { font-size: 14px; font-weight: 700; }
.release-notes-head span { color: rgba(var(--v-theme-on-surface), 0.6); font-size: 12px; }
.release-notes-head em {
  display: inline-flex; align-items: center; height: 20px; padding: 0 8px; border-radius: 10px;
  background: rgba(var(--v-theme-primary), 0.14); color: var(--release-accent); font-size: 11px; font-style: normal; font-weight: 700;
}
.release-notes ul { display: grid; gap: 6px; margin: 0; padding: 0; list-style: none; }
.release-notes li {
  position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: baseline;
  padding-left: 16px; font-size: 13px; line-height: 1.5; overflow-wrap: anywhere;
}
.release-notes li::before {
  content: ''; position: absolute; left: 3px; top: calc(0.75em - 2.5px);
  width: 5px; height: 5px; border-radius: 50%; background: var(--release-accent);
}
.release-text--untagged { grid-column: 1 / -1; }
.release-empty { margin: 0; color: rgba(var(--v-theme-on-surface), 0.6); font-size: 13px; }
.release-tag {
  display: inline-flex; align-items: center; height: 19px; margin-right: 8px; padding: 0 7px;
  border-radius: 6px; font-size: 11px; font-weight: 700; white-space: nowrap;
}
.release-tag--new { background: rgba(var(--v-theme-success), 0.14); color: rgb(var(--v-theme-success)); }
.release-tag--tune { background: rgba(59, 130, 246, 0.14); color: #2f6fd6; }
.v-theme--dark .release-tag--tune { background: rgba(96, 165, 250, 0.16); color: #8ab8ff; }
.release-tag--fix { background: rgba(var(--v-theme-warning), 0.16); color: rgb(var(--v-theme-warning)); }
.visually-hidden {
  position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap;
}

@keyframes release-fade { from { opacity: 0; } }
@keyframes release-rise { from { opacity: 0; transform: translateY(8px); } }
@keyframes release-roll { from { opacity: 0; transform: translateY(-80%); } }
@keyframes release-breathe { 50% { transform: scale(0.85); } }
@keyframes release-comet { to { stroke-dashoffset: -100; } }
@keyframes release-twinkle { 0%, 100% { opacity: 0.2; transform: scale(0.45) rotate(0deg); } 50% { opacity: 0.95; transform: scale(1) rotate(45deg); } }
@media (prefers-reduced-motion: reduce) {
  .release-card * { animation: none !important; translate: none !important; }
}
</style>
