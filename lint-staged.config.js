// Solo se revisan los archivos que entran al commit, para que el hook sea rápido.
export default {
  '*.{js,ts,tsx,vue}': ['eslint --fix', 'prettier --write'],
  '*.{json,md,yml,yaml,css}': ['prettier --write'],
};
