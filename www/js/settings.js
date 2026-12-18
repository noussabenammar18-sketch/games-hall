// إعدادات التحكم في السيارة
const KEY = 'hub_car_settings';

export const CAR_DEFAULTS = { scheme: 'buttons', size: 'm', swap: false, sensitivity: 2 };

export function getCarSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...CAR_DEFAULTS, ...raw };
  } catch (e) {
    return { ...CAR_DEFAULTS };
  }
}

export function saveCarSettings(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...CAR_DEFAULTS, ...s }));
  } catch (e) { /* ignore */ }
}
