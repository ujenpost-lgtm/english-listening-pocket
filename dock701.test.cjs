const assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('atelier70.css','utf8');
assert.match(css,/nav\.bottom\.a70-dock\{[^}]*grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
const label=css.match(/nav\.bottom\.a70-dock>button>span\.a70-nav-label\{([^}]*)\}/)[1];
assert.match(label,/font-size:clamp\(9px,2\.65vw,11px\)!important/);
assert.match(label,/max-width:100%!important/);
assert.match(label,/white-space:normal!important/);
assert.match(css,/padding-bottom:calc\(112px \+ env\(safe-area-inset-bottom,0px\)\)!important/);
console.log('Dock CSS regression constraints passed');
