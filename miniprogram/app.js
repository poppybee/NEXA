const fonts = require('./lib/fonts.js');

App({
  onLaunch() {
    // If a font fails to load, the serif fallback in app.wxss is used.
    fonts.forEach(f => wx.loadFontFace({
      family: 'Cormorant Garamond', source: f.source, desc: { weight: f.weight, style: 'normal' }, global: true, fail() {},
    }));
  },
});
