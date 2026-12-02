import {APEX_BINDING_BY_KEYBOARD_CODE, APEX_BINDING_BY_MOUSE_BUTTON} from '@/data/apex_binding_inputs.ts';
import type {
  ApexBinding,
  ApexGameSettingDefinition,
  ApexGameSettingsFile,
} from '@/types/apex_game_settings.ts';

const DECIMAL_SETTING_VALUE = /^-?\d+(?:\.\d+)?$/;
const UNSIGNED_INTEGER_SETTING_VALUE = /^\d+$/;
const APEX_DEFAULT_RETICLE_COLOR_VALUES = new Set([
  '2147483648 2147483648 2147483648',
  '2147483648-2147483648-2147483648',
]);

function fieldOwnsStorageKey(field: ApexGameSettingDefinition, key: string): boolean {
  return field.key === key
    || field.readKey === key
    || field.writeKeys?.includes(key) === true;
}

/** Translate a stored binary toggle into its game-menu checked state. */
export function isApexGameSettingToggleEnabled(
  field: ApexGameSettingDefinition,
  value: string,
): boolean {
  return field.invertToggle ? value === '0' : value === '1';
}

/** Translate a game-menu toggle selection into the value written to config. */
export function apexGameSettingToggleStorageValue(
  field: ApexGameSettingDefinition,
  enabled: boolean | null,
): string {
  if (field.invertToggle) return enabled ? '0' : '1';
  return enabled ? '1' : '0';
}

export function matchingApexGameSettingOptionValue(
  field: ApexGameSettingDefinition,
  value: string,
): string | null {
  const exact = field.options?.find(option => option.value === value);
  if (exact) return exact.value;
  if (field.key !== 'hud_setting_pingAlpha' || !DECIMAL_SETTING_VALUE.test(value)) {
    return null;
  }
  const valueNumber = Number(value);
  return field.options?.find(option => (
    DECIMAL_SETTING_VALUE.test(option.value)
    && Number(option.value) === valueNumber
  ))?.value ?? null;
}

/** Validate a known stored setting value without rejecting forward-compatible unknown keys. */
export function isValidApexGameSettingValue(
  fields: readonly ApexGameSettingDefinition[],
  file: ApexGameSettingsFile,
  key: string,
  value: string,
): boolean {
  const definitions = fields.filter(field => (
    field.file === file && fieldOwnsStorageKey(field, key)
  ));
  if (definitions.length === 0) return true;
  if (Array.from(value).some(character => {
    const code = character.charCodeAt(0);
    return character === '"' || code <= 0x1f || (code >= 0x7f && code <= 0x9f);
  })) return false;

  return definitions.some(field => {
    if (field.control === 'number') {
      if (!DECIMAL_SETTING_VALUE.test(value)) return false;
      const number = Number(value);
      return Number.isFinite(number)
        && (field.min === undefined || number >= field.min)
        && (field.max === undefined || number <= field.max);
    }
    if (field.control === 'rgb') {
      if (!value) return true;
      // The game writes its "default reticle" sentinel with either spaces or
      // hyphens (current Steam/EA builds use the hyphenated spelling).
      if (file === 'profile' && key === 'reticle_color'
        && APEX_DEFAULT_RETICLE_COLOR_VALUES.has(value)) return true;
      const channels = value.split(/\s+/);
      return channels.length === 3 && channels.every(channel => {
        if (!UNSIGNED_INTEGER_SETTING_VALUE.test(channel)) return false;
        const number = Number(channel);
        return Number.isInteger(number) && number >= 0 && number <= 255;
      });
    }
    if (field.control === 'packed-rgb') {
      if (!UNSIGNED_INTEGER_SETTING_VALUE.test(value)) return false;
      const packed = Number(value);
      return Number.isInteger(packed) && packed >= 0 && packed <= 0xFF_FF_FF;
    }
    if (field.options?.some(option => option.values?.[key] === value)) return true;
    return matchingApexGameSettingOptionValue(field, value) !== null;
  });
}

/** Return the existing binding that would collide with a proposed input. */
export function findApexBindingConflict(
  bindings: readonly ApexBinding[],
  targetId: string,
  input: string,
): ApexBinding | undefined {
  const normalized = input.toUpperCase();
  return bindings.find(binding => (
    binding.input
    && binding.id !== targetId
    && binding.input.toUpperCase() === normalized
  ));
}


export function apexBindingFromKeyboardCode(code: string): string | null {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3).toLowerCase();
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^F([1-9]|1[0-2])$/.test(code)) return code;
  return APEX_BINDING_BY_KEYBOARD_CODE[code] ?? null;
}

export function apexBindingFromMouseButton(button: number): string | null {
  return APEX_BINDING_BY_MOUSE_BUTTON[button] ?? null;
}

export function apexBindingFromWheelDelta(deltaY: number): string | null {
  if (deltaY === 0) return null;
  return deltaY < 0 ? 'MWHEELUP' : 'MWHEELDOWN';
}

/** Keep the editable catalog internally consistent before it reaches the UI. */
export function validateApexGameSettingsCatalog(
  fields: readonly ApexGameSettingDefinition[],
): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const keys = new Set<string>();
  for (const field of fields) {
    if (ids.has(field.id)) errors.push(`duplicate id: ${field.id}`);
    ids.add(field.id);
    const qualifiedKey = `${field.file}:${field.key}`;
    if (keys.has(qualifiedKey)) errors.push(`duplicate key: ${qualifiedKey}`);
    keys.add(qualifiedKey);
    if (!field.labelKey || !field.descriptionKey) {
      errors.push(`missing labels: ${field.id}`);
    }
    if (field.control === 'number') {
      if (field.min === undefined || field.max === undefined || field.step === undefined) {
        errors.push(`missing numeric range: ${field.id}`);
      } else if (field.min > field.max || field.step <= 0) {
        errors.push(`invalid numeric range: ${field.id}`);
      }
    }
    if ((field.control === 'toggle' || field.control === 'enum')
      && (!field.options || field.options.length === 0)) {
      errors.push(`missing options: ${field.id}`);
    }
    if (field.writeKeys && (field.writeKeys.length === 0 || !field.readKey)) {
      errors.push(`invalid virtual field: ${field.id}`);
    }
    if (field.readKey && field.writeKeys && !field.writeKeys.includes(field.readKey)) {
      errors.push(`virtual read key is not writable: ${field.id}`);
    }
    for (const option of field.options ?? []) {
      if (!option.values) continue;
      const optionKeys = Object.keys(option.values);
      if (!field.writeKeys
        || optionKeys.length !== field.writeKeys.length
        || optionKeys.some(key => !field.writeKeys?.includes(key))) {
        errors.push(`invalid linked option values: ${field.id}:${option.value}`);
      }
    }
  }
  return errors;
}
