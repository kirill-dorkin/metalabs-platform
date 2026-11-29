// Создано scripts/colors.mjs из web/app/colors.css. Руками не править: поменяйте colors.css и запустите скрипт.
export const Colors = {
  "light": {
    "brand": "#7152f7",
    "onBrand": "#ffffff",
    "brandText": "#5b3fd6",
    "brandSoft": "#efebff",
    "outer": "#d1cee6",
    "bg": "#f5f4fd",
    "surface": "#ffffff",
    "surface2": "#ebe9f8",
    "line": "#dddbf0",
    "line2": "#c9c5e1",
    "ink": "#1c163c",
    "soft": "#3d3766",
    "muted": "#5e5885",
    "onSoft": "#3c2b87",
    "good": "#00775a",
    "goodSoft": "#e5f9ef",
    "bad": "#b72c47",
    "badSoft": "#feeced",
    "code": "#141220",
    "chip": "#201e32"
  },
  "dark": {
    "brand": "#7152f7",
    "onBrand": "#ffffff",
    "brandText": "#b9a8ff",
    "brandSoft": "#2a2342",
    "outer": "#080711",
    "bg": "#0f0e1c",
    "surface": "#181626",
    "surface2": "#201e33",
    "line": "#2b2842",
    "line2": "#373352",
    "ink": "#edebf7",
    "soft": "#bebad6",
    "muted": "#938ebb",
    "onSoft": "#d7cefd",
    "good": "#5ed2a5",
    "goodSoft": "#1d3134",
    "bad": "#ff8995",
    "badSoft": "#3a2431",
    "code": "#141220",
    "chip": "#201e32"
  }
} as const;

export type Palette = (typeof Colors)['light'];
