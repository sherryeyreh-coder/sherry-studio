// The Pages repository is a static root. Rebuild its Three.js bundle in an
// isolated output directory, preserving the public layout and license.
const fs=require('node:fs'),path=require('node:path')
const dest=path.resolve(__dirname,'dist')
fs.mkdirSync(dest,{recursive:true})
for (const name of ['.nojekyll','index.html','app.js','analytics.js','catalog.js','style.css','assets']) {
 fs.cpSync(path.join(__dirname,name),path.join(dest,name),{recursive:true})
}
const license=fs.readFileSync(path.join(__dirname,'source/THREE-LICENSE.txt'),'utf8')
require('esbuild').buildSync({
 entryPoints:[path.join(__dirname,'source/scene.js')],bundle:true,minify:true,format:'iife',
 nodePaths:[path.resolve(require.resolve('three'),'../../..')],
 platform:'browser',target:['safari15','chrome100'],outfile:path.join(dest,'scene.js'),
 legalComments:'inline',banner:{js:'/*! Three.js\n'+license+'*/'}
})
console.log('Built dist/')
